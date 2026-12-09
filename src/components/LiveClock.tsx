import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatClockDateId, formatClockTimeId } from '../utils/calculations';

export function LiveClock() {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      data-testid="live-broadcast-clock"
      className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white/[0.07] border border-white/[0.14] backdrop-blur-md"
    >
      <Clock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      <div className="leading-tight">
        <p
          data-testid="live-clock-time"
          className="text-lg sm:text-xl font-mono font-bold tabular-nums tracking-tight text-white"
        >
          {formatClockTimeId(now)}
        </p>
        <p className="text-[11px] text-slate-300 whitespace-nowrap">
          {formatClockDateId(now)}
        </p>
      </div>
    </div>
  );
}
