import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type { CandidateId, RealCountState, TpsId, TpsRecord } from './src/types/realCount.ts';
import {
  clampVoteCount,
  createInitialRealCountState,
  sanitizeRealCountState,
} from './src/utils/calculations.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Strictly confined data storage path inside project directory
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'realcount.json');
if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid storage path configuration');
}

// Signing key for TPS-scoped session tokens
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const VALID_TPS_IDS: readonly TpsId[] = [1, 2, 3, 4, 5];
const VALID_CANDIDATE_IDS: readonly CandidateId[] = [1, 2, 3, 4, 5];

function getExpectedPin(tpsId: TpsId): string {
  const envKey = `TPS_${tpsId}_PIN`;
  const fromEnv = process.env[envKey];
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }
  // Default PINs specified in blueprint: TPS 1 -> 1111, TPS 2 -> 2222, ..., TPS 5 -> 5555
  return String(tpsId).repeat(4);
}

function verifyPinConstantTime(expected: string, candidate: string): boolean {
  const expectedHash = crypto.createHash('sha256').update(expected, 'utf8').digest();
  const candidateHash = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  return crypto.timingSafeEqual(expectedHash, candidateHash);
}

function signSessionToken(tpsId: TpsId): string {
  const payload = Buffer.from(
    JSON.stringify({ tpsId, exp: Date.now() + TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { tpsId: TpsId } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      tpsId?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now() ||
      typeof parsed.tpsId !== 'number' ||
      !VALID_TPS_IDS.includes(parsed.tpsId as TpsId)
    ) {
      return null;
    }
    return { tpsId: parsed.tpsId as TpsId };
  } catch {
    return null;
  }
}

// Sliding window login rate limiter per IP
const loginAttempts = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 25;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (loginAttempts.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX_ATTEMPTS) {
    loginAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  loginAttempts.set(ip, recent);
  return false;
}

// Persistent state store
function loadStateFromDisk(): RealCountState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return sanitizeRealCountState(JSON.parse(raw));
    }
  } catch (err) {
    console.warn('Could not read saved Real Count file, starting fresh:', err);
  }
  return createInitialRealCountState();
}

function saveStateToDisk(state: RealCountState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = path.resolve(DATA_DIR, `realcount.${process.pid}.tmp`);
    if (!tmpFile.startsWith(DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to persist Real Count state:', err);
  }
}

let realCountState: RealCountState = loadStateFromDisk();

// Real-time Server-Sent Events subscribers
const sseClients = new Set<Response>();

function broadcastState(): void {
  const payload = `event: votes\ndata: ${JSON.stringify(realCountState)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function parseTpsId(raw: unknown): TpsId | null {
  const n = Number(raw);
  if (Number.isInteger(n) && VALID_TPS_IDS.includes(n as TpsId)) {
    return n as TpsId;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Public real-time state snapshot
  app.get('/api/votes', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(realCountState);
  });

  // Public real-time Server-Sent Events stream
  app.get('/api/votes/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: votes\ndata: ${JSON.stringify(realCountState)}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Timses TPS-scoped PIN login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit.',
      });
      return;
    }

    const tpsId = parseTpsId(req.body?.tpsId);
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (!tpsId) {
      res.status(400).json({ error: 'Pilihan TPS tidak valid (TPS 1 - TPS 5).' });
      return;
    }
    if (!pin || pin.length > 16) {
      res.status(400).json({ error: 'Masukkan kode PIN TPS yang valid.' });
      return;
    }

    const expectedPin = getExpectedPin(tpsId);
    if (!verifyPinConstantTime(expectedPin, pin)) {
      res.status(401).json({ error: `Kode PIN untuk TPS ${tpsId} tidak sesuai.` });
      return;
    }

    const token = signSessionToken(tpsId);
    res.json({
      tpsId,
      token,
      loggedInAt: new Date().toISOString(),
    });
  });

  // Protected TPS vote update endpoint (strictly scoped to token's TPS)
  app.put('/api/tps/:tpsId', (req: Request, res: Response) => {
    const tpsId = parseTpsId(req.params.tpsId);
    if (!tpsId) {
      res.status(400).json({ error: 'Nomor TPS tidak valid.' });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = verifySessionToken(token);

    if (!session) {
      res.status(401).json({ error: 'Sesi Timses tidak valid atau telah berakhir. Silakan login ulang.' });
      return;
    }

    if (session.tpsId !== tpsId) {
      res.status(403).json({
        error: `Akses ditolak. Akun Anda hanya berwenang mengubah data TPS ${session.tpsId}.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (!body || typeof body !== 'object' || !body.votes || typeof body.votes !== 'object') {
      res.status(400).json({ error: 'Format data suara tidak valid.' });
      return;
    }

    const currentRecord: TpsRecord = realCountState.tps[tpsId];
    const nextIsFinalized = Boolean(body.isFinalized);

    // Build validated vote map
    const nextVotes = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<CandidateId, number>;
    for (const cid of VALID_CANDIDATE_IDS) {
      const rawVal = (body.votes as Record<string, unknown>)[String(cid)];
      if (typeof rawVal !== 'number' || !Number.isFinite(rawVal) || rawVal < 0) {
        res.status(400).json({ error: `Jumlah suara kandidat No. ${cid} harus berupa angka 0 atau lebih.` });
        return;
      }
      nextVotes[cid] = clampVoteCount(rawVal);
    }

    if (
      typeof body.invalidVotes !== 'number' ||
      !Number.isFinite(body.invalidVotes) ||
      body.invalidVotes < 0
    ) {
      res.status(400).json({ error: 'Jumlah suara tidak sah harus berupa angka 0 atau lebih.' });
      return;
    }
    const nextInvalidVotes = clampVoteCount(body.invalidVotes);

    // Block modifying counts while TPS is finalized (must unlock first)
    if (currentRecord.isFinalized && nextIsFinalized) {
      const votesChanged =
        nextInvalidVotes !== currentRecord.invalidVotes ||
        VALID_CANDIDATE_IDS.some((cid) => nextVotes[cid] !== currentRecord.votes[cid]);
      if (votesChanged) {
        res.status(409).json({
          error: `TPS ${tpsId} sudah ditandai selesai dan terkunci. Buka kunci terlebih dahulu untuk mengubah data.`,
        });
        return;
      }
    }

    const timestamp = new Date().toISOString();
    realCountState = {
      tps: {
        ...realCountState.tps,
        [tpsId]: {
          ...currentRecord,
          votes: nextVotes,
          invalidVotes: nextInvalidVotes,
          isFinalized: nextIsFinalized,
          updatedAt: timestamp,
        },
      },
      lastUpdated: timestamp,
    };

    saveStateToDisk(realCountState);
    broadcastState();
    res.json(realCountState);
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Real Count server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Real Count server:', err);
  process.exit(1);
});
