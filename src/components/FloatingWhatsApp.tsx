import { useEffect, useState } from 'react';
import { ArrowRight, Instagram } from 'lucide-react';
import { formatRupiahId, type VerifiedVoucher } from '../config/checkout';
import { INSTAGRAM_URL, PRICING, VOUCHER } from '../data/ruangAds';
import type { VoucherTimerState } from '../hooks/useVoucherTimer';

interface FloatingWhatsAppProps {
  timer: VoucherTimerState;
  voucherApplied: boolean;
  verifiedVoucher?: VerifiedVoucher | null;
  onGetAccess: () => void;
  onOpenWhatsApp: () => void;
}

export function FloatingWhatsApp({
  timer,
  voucherApplied,
  verifiedVoucher = null,
  onGetAccess,
}: FloatingWhatsAppProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const discountActive = voucherApplied && Boolean(verifiedVoucher) && !timer.isExpired;
  const activeCode = verifiedVoucher?.code || VOUCHER.code;
  const priceLabel = discountActive
    ? formatRupiahId(Math.max(0, PRICING.normalPrice - (verifiedVoucher?.discountAmount ?? 0)))
    : PRICING.promoPriceLabel;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-3 sm:px-0">
      <div className="pointer-events-auto mx-auto max-w-[460px] overflow-hidden rounded-2xl border border-[#FF6B2B]/30 bg-[#1B1009]/95 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3.5 py-1.5 text-[11px] font-bold">
          <div className="flex items-center gap-1.5 text-[#E5E5E5] tabular-nums">
            <span className="whitespace-nowrap">
              <span className="hidden sm:inline">Kode </span>
              <strong className="font-extrabold text-[#FF8A4C]">{activeCode}</strong>
            </span>
            <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-extrabold text-white">
              {timer.formatted}
            </span>
            <span className="hidden font-extrabold text-[#FF8A4C] sm:inline">{priceLabel}</span>
          </div>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Mau nanya sesuatu? DM gue! ke Instagram @achmadyani1"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap font-bold text-[#9E9E9E] transition-colors hover:text-[#FF8A4C]"
          >
            <Instagram className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" />
            <span>Mau nanya sesuatu? DM gue!</span>
          </a>
        </div>

        <button
          type="button"
          onClick={onGetAccess}
          className="btn-orange-gradient group flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-[14px] font-extrabold text-[#0A0A0A] focus:outline-none sm:text-[15px]"
        >
          <span>DAPATKAN RUANG ADS SEKARANG!</span>
          <ArrowRight className="h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
