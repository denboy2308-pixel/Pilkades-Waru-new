import { useCallback, useEffect, useRef, useState } from 'react';
import type { AggregatedStats } from '../types/realCount';
import { buildVictorySummary } from '../utils/victorySummary';
import { VictoryCongratulationBody } from './VictoryCongratulationBody';

interface VictoryCelebrationModalProps {
  isOpen: boolean;
  stats: AggregatedStats;
  onClose: () => void;
  onDownloadOverallPdf: () => void;
}

export function VictoryCelebrationModal({
  isOpen,
  stats,
  onClose,
  onDownloadOverallPdf,
}: VictoryCelebrationModalProps) {
  const summary = buildVictorySummary(stats);
  const [burstKey, setBurstKey] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const enteredNativeFsByModalRef = useRef(false);

  // Sync native browser Fullscreen state
  useEffect(() => {
    const handleFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    handleFsChange();
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, []);

  // Automatically enter native browser fullscreen & launch confetti when opening the 16:9 ceremony
  useEffect(() => {
    if (!isOpen || !summary) return;
    setBurstKey((prev) => prev + 1);

    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        enteredNativeFsByModalRef.current = true;
        void document.documentElement.requestFullscreen().catch(() => {
          enteredNativeFsByModalRef.current = false;
        });
      } else {
        enteredNativeFsByModalRef.current = false;
      }
    } catch {
      enteredNativeFsByModalRef.current = false;
    }
  }, [isOpen, summary?.winner.candidate.id]);

  const handleClose = useCallback(() => {
    try {
      if (
        enteredNativeFsByModalRef.current &&
        document.fullscreenElement &&
        document.exitFullscreen
      ) {
        enteredNativeFsByModalRef.current = false;
        void document.exitFullscreen().catch(() => {
          // Safe fallback
        });
      }
    } catch {
      // Safe fallback
    }
    onClose();
  }, [onClose]);

  const handleToggleNativeFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        enteredNativeFsByModalRef.current = false;
        void document.exitFullscreen?.().catch(() => {});
      } else if (document.documentElement.requestFullscreen) {
        enteredNativeFsByModalRef.current = true;
        void document.documentElement.requestFullscreen().catch(() => {
          enteredNativeFsByModalRef.current = false;
        });
      }
    } catch {
      // Safe fallback in restricted iframe
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, handleClose]);

  if (!isOpen || !summary) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Layar Penuh 16:9 Ucapan Selamat Kepala Desa Waru Terpilih"
      data-testid="victory-celebration-modal"
      className="fixed inset-0 z-50 bg-[#030814]/96 backdrop-blur-md p-2.5 sm:p-4 lg:p-5 flex items-center justify-center overflow-y-auto lg:overflow-hidden"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      {/* True 16:9 viewport-fitted stage on desktop; responsive scroll on small portrait mobile */}
      <div className="w-full max-w-[1600px] lg:w-[min(96vw,calc(94vh*16/9))] max-lg:my-auto">
        <VictoryCongratulationBody
          summary={summary}
          burstKey={burstKey}
          onReplayConfetti={() => setBurstKey((prev) => prev + 1)}
          onDownloadOverallPdf={onDownloadOverallPdf}
          onCloseModal={handleClose}
          isNativeFullscreen={isNativeFullscreen}
          onToggleNativeFullscreen={handleToggleNativeFullscreen}
          isModal
        />
      </div>
    </div>
  );
}
