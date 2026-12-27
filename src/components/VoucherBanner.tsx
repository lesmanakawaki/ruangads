import { AlertCircle, Check, Loader2, Ticket } from 'lucide-react';
import { useState } from 'react';
import { VOUCHER } from '../data/ruangAds';
import type { VoucherTimerState } from '../hooks/useVoucherTimer';

interface VoucherBannerProps {
  timer: VoucherTimerState;
  voucherApplied: boolean;
  onApplyVoucher: () => Promise<{ ok: boolean; message: string }>;
  onReactivateVoucher: () => Promise<{ ok: boolean; message: string }>;
  onGoToPricing: () => void;
}

export function VoucherBanner({
  timer,
  voucherApplied,
  onApplyVoucher,
  onReactivateVoucher,
  onGoToPricing,
}: VoucherBannerProps) {
  const [copied, setCopied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(VOUCHER.code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = VOUCHER.code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyClick = async () => {
    if (applying) return;
    setBannerError(null);
    if (voucherApplied) {
      onGoToPricing();
      return;
    }
    setApplying(true);
    try {
      const result = await onApplyVoucher();
      if (result.ok) {
        onGoToPricing();
      } else {
        setBannerError(result.message);
      }
    } finally {
      setApplying(false);
    }
  };

  const handleReactivateClick = async () => {
    if (reactivating) return;
    setBannerError(null);
    setReactivating(true);
    try {
      const result = await onReactivateVoucher();
      if (!result.ok) {
        setBannerError(result.message);
      }
    } finally {
      setReactivating(false);
    }
  };

  return (
    <div className="sticky top-0 z-50 border-b border-[#FF6B2B]/20 bg-[#1B1009]/95 text-[#F5F5F5] backdrop-blur-md">
      <div className="mx-auto flex max-w-[480px] flex-wrap items-center justify-center gap-x-2 gap-y-1.5 px-3 py-2 text-[11px] sm:flex-nowrap sm:gap-2.5 sm:px-0 sm:py-2.5 sm:text-xs">
        {timer.isExpired ? (
          <div className="flex flex-wrap items-center justify-center gap-2 text-center">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white/90">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" />
              <span>Waktu voucher {VOUCHER.code} telah berakhir</span>
            </span>
            <button
              type="button"
              disabled={reactivating}
              onClick={handleReactivateClick}
              className="btn-orange-gradient inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap text-[#0A0A0A] disabled:opacity-75"
            >
              {reactivating && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Klik disini buat dapet kodenya lagi</span>
            </button>
          </div>
        ) : (
          <>
            <span className="shrink-0 font-semibold whitespace-nowrap text-[#E5E5E5]">
              Gue pasangin voucher ini buat lo
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                title="Salin kode voucher"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#FF6B2B]/35 bg-[#FF6B2B]/12 px-2 py-1 font-extrabold tracking-wider whitespace-nowrap text-[#FF8A4C] transition-colors hover:bg-[#FF6B2B]/22"
              >
                <Ticket className="h-3 w-3 shrink-0 text-[#FF6B2B]" />
                <span>{copied ? 'Tersalin' : VOUCHER.code}</span>
              </button>

              <span
                aria-label={`Sisa waktu promo ${timer.minutes} menit ${timer.seconds} detik`}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/[0.06] px-2 py-1 font-extrabold whitespace-nowrap text-white tabular-nums"
              >
                <span>{timer.minutes}</span>
                <span className="text-[9px] font-bold text-[#9E9E9E] uppercase">m</span>
                <span className="text-white/40">:</span>
                <span>{timer.seconds}</span>
                <span className="text-[9px] font-bold text-[#9E9E9E] uppercase">d</span>
              </span>

              <button
                type="button"
                disabled={applying}
                onClick={handleApplyClick}
                className="btn-orange-gradient inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap text-[#0A0A0A] disabled:opacity-75"
              >
                {applying ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Cek...</span>
                  </>
                ) : voucherApplied ? (
                  <>
                    <Check className="h-3 w-3" strokeWidth={3} />
                    <span>Terpasang</span>
                  </>
                ) : (
                  <span>Pasang</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {bannerError && !voucherApplied && (
        <div className="border-t border-[#FF6B2B]/20 bg-[#1B1009] px-4 py-1.5 text-center text-[11px] font-semibold text-[#FF8A4C]">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{bannerError}</span>
          </span>
        </div>
      )}
    </div>
  );
}
