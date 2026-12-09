import { useEffect, useRef, useState } from 'react';
import type { AggregatedStats } from '../types/realCount';
import { buildVictorySummary } from '../utils/victorySummary';
import { VictoryCongratulationBody } from './VictoryCongratulationBody';

interface VictoryCongratulationSectionProps {
  stats: AggregatedStats;
  onDownloadOverallPdf: () => void;
  onOpenFullscreenCeremony: () => void;
}

export function VictoryCongratulationSection({
  stats,
  onDownloadOverallPdf,
  onOpenFullscreenCeremony,
}: VictoryCongratulationSectionProps) {
  const summary = buildVictorySummary(stats);
  const [burstKey, setBurstKey] = useState(0);
  const triggeredOnceRef = useRef(false);

  // Trigger a celebratory confetti burst once when all 5 TPS become finalized
  useEffect(() => {
    if (summary && !triggeredOnceRef.current) {
      triggeredOnceRef.current = true;
      setBurstKey((prev) => prev + 1);
    } else if (!summary) {
      triggeredOnceRef.current = false;
    }
  }, [summary]);

  if (!summary) {
    return null;
  }

  return (
    <section
      id="ucapan-selamat"
      aria-label="Ucapan Selamat Kepala Desa Waru Terpilih"
      data-testid="victory-congratulation-section"
    >
      <VictoryCongratulationBody
        summary={summary}
        burstKey={burstKey}
        onReplayConfetti={() => setBurstKey((prev) => prev + 1)}
        onDownloadOverallPdf={onDownloadOverallPdf}
        onOpenFullscreenCeremony={onOpenFullscreenCeremony}
      />
    </section>
  );
}
