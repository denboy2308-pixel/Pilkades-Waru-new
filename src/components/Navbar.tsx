import { Lock, LogIn } from 'lucide-react';
import type { TimsesSession } from '../types/realCount';

interface NavbarProps {
  session: TimsesSession | null;
  activeView: 'public' | 'timses';
  onOpenLogin: () => void;
  onGoPublic: () => void;
  onGoTimses: () => void;
}

export function Navbar({
  session,
  activeView,
  onOpenLogin,
  onGoPublic,
  onGoTimses,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="h-1 w-full bg-gradient-to-r from-[#C8102E] via-[#C8102E] to-[#0F2140]" />
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single-line formal wordmark */}
        <a
          href="#ringkasan"
          onClick={(e) => {
            if (activeView !== 'public') {
              e.preventDefault();
              onGoPublic();
            }
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 text-[#0F2140] font-display font-extrabold text-[15px] sm:text-lg tracking-tight whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
        >
          <span
            aria-hidden="true"
            className="w-2 sm:w-2.5 h-5 sm:h-6 rounded-xs bg-[#C8102E] inline-block shrink-0"
          />
          <span className="truncate">Real Count Bolone Mas Iwan</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        {activeView === 'public' ? (
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#ringkasan"
              className="hover:text-[#0F2140] transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan
            </a>
            <a
              href="#kandidat"
              className="hover:text-[#0F2140] transition-colors whitespace-nowrap shrink-0"
            >
              Kandidat
            </a>
            <a
              href="#grafik"
              className="hover:text-[#0F2140] transition-colors whitespace-nowrap shrink-0"
            >
              Grafik Suara
            </a>
            <a
              href="#rekap-tps"
              className="hover:text-[#0F2140] transition-colors whitespace-nowrap shrink-0"
            >
              Rekap TPS
            </a>
          </nav>
        ) : (
          <div className="hidden md:flex items-center text-sm font-semibold text-slate-600">
            <span>Mode Input Timses · TPS {session?.tpsId}</span>
          </div>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {session ? (
            activeView === 'public' ? (
              <button
                type="button"
                onClick={onGoTimses}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0F2140] text-white text-xs sm:text-sm font-semibold hover:bg-[#18325E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Panel TPS {session.tpsId}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoPublic}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-[#0F2140] text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2140]"
              >
                <span>Dashboard Publik</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] rounded-lg bg-[#0F2140] text-white text-xs sm:text-sm font-semibold hover:bg-[#18325E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Login Timses</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
