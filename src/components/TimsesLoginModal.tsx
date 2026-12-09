import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { TPS_IDS } from '../data/candidates';
import type { TpsId } from '../types/realCount';

interface TimsesLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (tpsId: TpsId, pin: string) => Promise<void>;
}

export function TimsesLoginModal({
  isOpen,
  onClose,
  onSubmit,
}: TimsesLoginModalProps) {
  const [selectedTps, setSelectedTps] = useState<TpsId>(1);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPin('');
    setShowPin(false);
    const timer = window.setTimeout(() => {
      pinInputRef.current?.focus();
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = pin.trim();
    if (!trimmed) {
      setError('Masukkan kode PIN TPS terlebih dahulu.');
      pinInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(selectedTps, trimmed);
      setPin('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Kode PIN tidak sesuai. Silakan coba lagi.'
      );
      pinInputRef.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09152B]/65 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-timses-title"
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        {/* Top bar accent */}
        <div className="h-1.5 w-full bg-[#C8102E]" />

        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="login-timses-title"
                className="text-xl font-bold text-[#0F2140] tracking-tight"
              >
                Login Panel Timses
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pilih TPS tugas Anda dan masukkan kode PIN khusus untuk mulai menginput suara.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog login Timses"
              className="min-w-[40px] min-h-[40px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-[#0F2140] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-6 space-y-5" noValidate>
            {/* TPS selector */}
            <fieldset>
              <legend className="text-sm font-semibold text-[#0F2140] mb-2">
                Pilih Lokasi TPS
              </legend>
              <div className="grid grid-cols-5 gap-2">
                {TPS_IDS.map((tpsId) => {
                  const isActive = selectedTps === tpsId;
                  return (
                    <button
                      key={tpsId}
                      type="button"
                      onClick={() => {
                        setSelectedTps(tpsId);
                        setError(null);
                      }}
                      aria-pressed={isActive}
                      className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[#0F2140] text-white border-[#0F2140]'
                          : 'bg-white text-[#0F2140] border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                      }`}
                    >
                      TPS {tpsId}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* PIN input */}
            <div>
              <label
                htmlFor="timses-pin-input"
                className="block text-sm font-semibold text-[#0F2140] mb-1.5"
              >
                Kode PIN TPS {selectedTps}
              </label>
              <div className="relative">
                <input
                  ref={pinInputRef}
                  id="timses-pin-input"
                  name="pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masukkan 4 digit PIN"
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-lg border border-slate-300 bg-white text-[#0F2140] font-mono text-base tracking-widest focus:outline-none focus:border-[#0F2140] focus:ring-2 focus:ring-[#0F2140]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-[#0F2140] cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FEF2F3] border border-[#C8102E]/30 text-sm font-medium text-[#A50D26]"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#C8102E] hover:bg-[#A50D26] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Memverifikasi...' : `Masuk TPS ${selectedTps}`}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
