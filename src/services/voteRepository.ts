import type {
  RealCountState,
  TimsesSession,
  TpsId,
  TpsUpdatePayload,
} from '../types/realCount';
import {
  createInitialRealCountState,
  sanitizeRealCountState,
} from '../utils/calculations';

const STORAGE_KEY = 'realcount_5tps_snapshot_v1';
const BROADCAST_CHANNEL_NAME = 'realcount_5tps_live_sync';

export type SyncTransportMode = 'server-sse' | 'local-storage';

export interface VoteRepository {
  loadInitial(): Promise<{ state: RealCountState; mode: SyncTransportMode }>;
  subscribe(
    onState: (state: RealCountState, mode: SyncTransportMode) => void
  ): () => void;
  loginTimses(tpsId: TpsId, pin: string): Promise<TimsesSession>;
  saveTpsUpdate(
    tpsId: TpsId,
    payload: TpsUpdatePayload,
    session: TimsesSession,
    optimisticNextState: RealCountState
  ): Promise<RealCountState>;
}

function readLocalCache(): RealCountState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialRealCountState();
    return sanitizeRealCountState(JSON.parse(raw));
  } catch {
    return createInitialRealCountState();
  }
}

function writeLocalCache(state: RealCountState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

function broadcastLocalState(state: RealCountState): void {
  writeLocalCache(state);
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage(state);
      channel.close();
    }
  } catch {
    // Fallback handled by storage event
  }
}

/**
 * Real-time repository adapter.
 *
 * Menggunakan server SSE (/api/votes/stream) sebagai sinkronisasi utama lintas perangkat
 * dan localStorage + BroadcastChannel sebagai cache & fallback otomatis.
 * Arsitektur antarmuka VoteRepository ini juga siap dihubungkan ke Firebase Realtime Database
 * atau Firestore hanya dengan mengganti implementasi metode di bawah.
 */
export const voteRepository: VoteRepository = {
  async loadInitial() {
    try {
      const res = await fetch('/api/votes', { cache: 'no-store' });
      if (res.ok) {
        const data = sanitizeRealCountState(await res.json());
        writeLocalCache(data);
        return { state: data, mode: 'server-sse' };
      }
    } catch {
      // Fall back to local cache when offline or static preview
    }
    return { state: readLocalCache(), mode: 'local-storage' };
  },

  subscribe(onState) {
    let eventSource: EventSource | null = null;
    let channel: BroadcastChannel | null = null;

    const handleLocalStorageEvent = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          onState(sanitizeRealCountState(JSON.parse(event.newValue)), 'local-storage');
        } catch {
          // Ignore malformed storage entries
        }
      }
    };

    window.addEventListener('storage', handleLocalStorageEvent);

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = (msg) => {
          onState(sanitizeRealCountState(msg.data), 'local-storage');
        };
      }
    } catch {
      channel = null;
    }

    try {
      if (typeof EventSource !== 'undefined') {
        eventSource = new EventSource('/api/votes/stream');
        eventSource.addEventListener('votes', (event) => {
          try {
            const parsed = sanitizeRealCountState(JSON.parse((event as MessageEvent).data));
            writeLocalCache(parsed);
            onState(parsed, 'server-sse');
          } catch {
            // Ignore malformed event frames
          }
        });
      }
    } catch {
      eventSource = null;
    }

    return () => {
      window.removeEventListener('storage', handleLocalStorageEvent);
      channel?.close();
      eventSource?.close();
    };
  },

  async loginTimses(tpsId, pin) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tpsId, pin }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      tpsId?: TpsId;
      token?: string;
      loggedInAt?: string;
    };

    if (!res.ok || !body.token || !body.tpsId) {
      throw new Error(body.error || 'Gagal masuk. Periksa kembali TPS dan kode PIN Anda.');
    }

    return {
      tpsId: body.tpsId,
      token: body.token,
      loggedInAt: body.loggedInAt || new Date().toISOString(),
    };
  },

  async saveTpsUpdate(tpsId, payload, session, optimisticNextState) {
    // Immediate local cache update for snappy same-browser tab sync
    broadcastLocalState(optimisticNextState);

    const res = await fetch(`/api/tps/${tpsId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(payload),
    });

    const body = (await res.json().catch(() => ({}))) as { error?: string } & Partial<RealCountState>;
    if (!res.ok) {
      throw new Error(body.error || 'Gagal menyimpan perubahan suara.');
    }

    const synced = sanitizeRealCountState(body);
    writeLocalCache(synced);
    return synced;
  },
};
