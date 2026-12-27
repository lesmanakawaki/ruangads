import { ArrowRight, CheckCircle2, Clock, Instagram, Ticket } from 'lucide-react';
import { formatRupiahId, type VerifiedVoucher } from '../config/checkout';
import { INSTAGRAM_URL, PRICING, VOUCHER } from '../data/ruangAds';
import type { VoucherTimerState } from '../hooks/useVoucherTimer';
import { Reveal } from './Reveal';

interface FinalCtaSectionProps {
  timer: VoucherTimerState;
  voucherApplied: boolean;
  verifiedVoucher?: VerifiedVoucher | null;
  onGetAccess: () => void;
  onOpenWhatsApp: () => void;
}

export function FinalCtaSection({
  timer,
  voucherApplied,
  verifiedVoucher = null,
  onGetAccess,
}: FinalCtaSectionProps) {
  const discountActive = voucherApplied && Boolean(verifiedVoucher) && !timer.isExpired;
  const activeCode = verifiedVoucher?.code || VOUCHER.code;
  const activePriceLabel = discountActive
    ? formatRupiahId(Math.max(0, PRICING.normalPrice - (verifiedVoucher?.discountAmount ?? 0)))
    : PRICING.promoPriceLabel;

  return (
    <section className="relative border-t border-white/[0.08] bg-[#0A0A0A] py-14 sm:py-16">
      <div className="mx-auto max-w-[480px] px-5 text-center sm:px-0">
        <Reveal>
          <div className="rounded-2xl border border-[#FF6B2B]/30 bg-gradient-to-b from-[#19100B] to-[#141414] p-6 sm:p-8">
            <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
              Saatnya Mulai Belajar
            </p>
            <h2 className="mt-3 text-balance text-[clamp(1.7rem,6vw,2.25rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#F5F5F5]">
              Saatnya Belajar Mendatangkan Pembeli{' '}
              <span className="text-orange-gradient">
                untuk Bisnis Fashion Lo.
              </span>
            </h2>
            <p className="mt-3.5 text-sm leading-[1.7] text-[#9E9E9E] sm:text-[15px]">
              Satu paket lengkap: panduan PDF, video tutorial, template campaign &amp; laporan keuntungan bisnis, bonus strategi profit ongkir, plus konsultasi gratis via WhatsApp.
            </p>

            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-[#0E0E0E] px-4 py-2.5 text-xs font-semibold text-[#E5E5E5]">
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="h-3.5 w-3.5 text-[#FF6B2B]" />
                Kode: <strong className="font-extrabold text-[#FF8A4C]">{activeCode}</strong>
              </span>

              <span className="inline-flex items-center gap-1.5 font-extrabold text-white tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#FF6B2B]" />
                {timer.formatted}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[#FF8A4C]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B2B]" />
                <strong className="font-extrabold text-white tabular-nums">
                  {activePriceLabel}
                </strong>
              </span>
            </div>

            <div className="mt-6 flex flex-col items-center gap-3.5">
              <button
                type="button"
                onClick={onGetAccess}
                className="btn-orange-gradient group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[13px] px-6 py-4 text-[16px] font-extrabold text-[#0A0A0A] hover:-translate-y-0.5 sm:text-[17px]"
              >
                <span>DAPATKAN RUANG ADS SEKARANG!</span>
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center gap-2 py-1.5 text-sm font-bold text-[#9E9E9E] transition-colors hover:text-[#FF6B2B]"
              >
                <Instagram className="h-4 w-4 text-[#FF6B2B]" />
                <span className="underline decoration-white/20 underline-offset-4 hover:decoration-[#FF6B2B]">
                  Mau nanya sesuatu? DM gue!
                </span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
