import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Instagram,
  Megaphone,
  MessageCircle,
  PlayCircle,
  ShoppingBag,
  Ticket,
} from 'lucide-react';
import { formatRupiahId, type VerifiedVoucher } from '../config/checkout';
import { FOLLOWER_HIGHLIGHT, INSTAGRAM_URL, PRICING, VOUCHER } from '../data/ruangAds';

interface HeroSectionProps {
  voucherApplied: boolean;
  verifiedVoucher?: VerifiedVoucher | null;
  isTimerExpired: boolean;
  onGetAccess: () => void;
  onOpenWhatsApp: () => void;
}

export function HeroSection({
  voucherApplied,
  verifiedVoucher = null,
  isTimerExpired,
  onGetAccess,
}: HeroSectionProps) {
  const discountActive = voucherApplied && Boolean(verifiedVoucher) && !isTimerExpired;
  const activePriceLabel = discountActive
    ? formatRupiahId(Math.max(0, PRICING.normalPrice - (verifiedVoucher?.discountAmount ?? 0)))
    : PRICING.promoPriceLabel;
  const primaryCtaLabel = 'Mulai Belajar Sekarang';

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-[#0A0A0A] pt-10 pb-14 sm:pt-14 sm:pb-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-full max-w-[460px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,43,0.14)_0%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[480px] px-5 text-center sm:px-0">
        <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
          Meta Ads · WhatsApp · Bisnis Fashion
        </p>

        <h1 className="mt-4 text-balance text-[clamp(2.2rem,8.5vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#F5F5F5]">
          Pengen Bangun Bisnis Fashion{' '}
          <span className="text-orange-gradient">
            Lewat Facebook dan Instagram Ads?
          </span>
        </h1>

        <p className="mt-5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
          Pelajari cara membuat iklan, mendatangkan calon pembeli, mengelola penjualan melalui{' '}
          <strong className="font-bold text-white">WhatsApp</strong>, sampai mengevaluasi hasil iklan.
        </p>

        <p className="mt-3.5 text-sm font-semibold leading-relaxed text-[#E5E5E5]">
          Materi praktis yang bisa dipelajari pemula maupun seller yang ingin mengembangkan bisnis fashion.
        </p>

        {/* Full-width centered primary CTA button matching reference */}
        <div className="mt-7 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={onGetAccess}
            className="btn-orange-gradient group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[13px] px-6 py-4 text-[17px] font-extrabold text-[#0A0A0A] hover:-translate-y-0.5 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
          >
            <span>{primaryCtaLabel}</span>
            <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-2 py-1.5 text-sm font-bold text-[#9E9E9E] transition-colors hover:text-[#FF6B2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B]"
          >
            <Instagram className="h-4 w-4 text-[#FF6B2B]" />
            <span className="underline decoration-white/20 underline-offset-4 hover:decoration-[#FF6B2B]">
              Mau nanya sesuatu? DM gue!
            </span>
          </a>
        </div>

        {/* Clean centered proof summary */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/[0.08] pt-5 text-xs font-semibold text-[#9E9E9E]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B2B]" />
            Persiapan &amp; Materi Iklan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B2B]" />
            Meta Ads &amp; WhatsApp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B2B]" />
            Bonus Ongkir &amp; Konsultasi WA
          </span>
        </div>

        {/* Centered Dark Product Visual Card */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.1] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] p-5 text-left shadow-soft-dark">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FF6B2B]/30 bg-[#FF6B2B]/15 text-[#FF6B2B]">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#FF6B2B] uppercase">
                  Panduan Meta Ads Fashion
                </p>
                <p className="text-sm font-extrabold text-white">
                  Ruang Ads · Meta Ads &amp; WhatsApp
                </p>
              </div>
            </div>
            <span className="text-xs font-extrabold text-[#FF8A4C] tabular-nums">
              6 Materi
            </span>
          </div>

          {/* System preview diagram */}
          <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#0E0E0E] p-4">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#737373] uppercase">
              Alur Sistem Penjualan
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center rounded-lg border border-white/[0.08] bg-[#161616] px-2 py-2.5 text-center">
                <ShoppingBag className="h-4 w-4 text-[#FF6B2B]" />
                <span className="mt-1 text-[11px] font-bold text-[#F5F5F5]">Fashion</span>
              </div>
              <div className="flex flex-col items-center rounded-lg border border-[#FF6B2B]/40 bg-[#1F120A] px-2 py-2.5 text-center">
                <Megaphone className="h-4 w-4 text-[#FF6B2B]" />
                <span className="mt-1 text-[11px] font-bold text-[#FF8A4C]">Meta Ads</span>
              </div>
              <div className="flex flex-col items-center rounded-lg border border-white/[0.08] bg-[#161616] px-2 py-2.5 text-center">
                <MessageCircle className="h-4 w-4 text-[#FF6B2B]" />
                <span className="mt-1 text-[11px] font-bold text-[#F5F5F5]">WhatsApp</span>
              </div>
            </div>

            <div className="mt-3.5 flex items-end gap-2.5 border-t border-white/[0.07] pt-3">
              <div className="flex h-9 flex-1 items-end gap-1.5">
                <div className="h-3.5 flex-1 rounded-t-sm bg-white/10" />
                <div className="h-5 flex-1 rounded-t-sm bg-white/20" />
                <div className="h-6.5 flex-1 rounded-t-sm bg-[#FF6B2B]/45" />
                <div className="h-8 flex-1 rounded-t-sm bg-[#FF6B2B]/75" />
                <div className="h-9 flex-1 rounded-t-sm bg-[#FF6B2B]" />
              </div>
              <div className="pl-1 text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF8A4C]">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Evaluasi Profit
                </span>
                <p className="text-[10px] text-[#737373]">Penjualan · Iklan · Untung</p>
              </div>
            </div>
          </div>

          {/* Included tools */}
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0E0E0E] p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6B2B]/15 text-[#FF6B2B]">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Laporan Profit</p>
                <p className="text-[11px] text-[#9E9E9E]">Template &amp; evaluasi</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0E0E0E] p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6B2B]/15 text-[#FF6B2B]">
                <PlayCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Video &amp; Template</p>
                <p className="text-[11px] text-[#9E9E9E]">Campaign Meta Ads</p>
              </div>
            </div>
          </div>

          {/* Interactive offer bar — Rp1.950.000 -> Rp149.000, Order Hari Ini Rp99.000 + Voucher RAV50 */}
          <button
            type="button"
            onClick={onGetAccess}
            className="btn-orange-gradient group mt-3.5 block w-full cursor-pointer rounded-[14px] p-3.5 text-left text-[#0A0A0A] hover:-translate-y-0.5 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-tight text-[#0A0A0A]/70 line-through decoration-[#0A0A0A]/75 decoration-[1.5px] tabular-nums">
                  {PRICING.estimatedValueTotalLabel}
                </p>
                <p className="mt-0.5 text-[18px] font-extrabold leading-none tracking-[-0.02em] text-[#0A0A0A] tabular-nums sm:text-[20px]">
                  {PRICING.normalPriceLabel}
                </p>
              </div>

              <div aria-hidden="true" className="h-9 w-px shrink-0 bg-[#0A0A0A]/20" />

              <div className="text-right">
                <p className="text-[10px] font-extrabold tracking-[0.12em] text-[#0A0A0A]/80 uppercase">
                  Order Hari Ini
                </p>
                <p className="mt-0.5 text-[22px] font-extrabold leading-none tracking-[-0.03em] text-[#0A0A0A] tabular-nums sm:text-[24px]">
                  {discountActive ? activePriceLabel : PRICING.promoPriceLabel}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2.5 rounded-[10px] border border-dashed border-[#FF6B2B]/50 bg-[#0A0A0A] px-2.5 py-2 text-white shadow-sm sm:px-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FF6B2B]/20 text-[#FF8A4C]">
                  <Ticket className="h-3.5 w-3.5" />
                </span>
                <div className="flex min-w-0 items-baseline gap-1">
                  <span className="text-[10px] font-bold tracking-[0.04em] text-[#9E9E9E] uppercase">
                    Kode:
                  </span>
                  <span className="text-xs font-extrabold tracking-[0.08em] text-[#FF8A4C]">
                    {VOUCHER.code}
                  </span>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 border-l border-dashed border-white/15 pl-2.5 text-[11px] font-extrabold text-[#F5F5F5] sm:pl-3">
                Hemat {VOUCHER.discountLabel}
                <ArrowRight className="h-3.5 w-3.5 text-[#FF6B2B] transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        </div>

        {/* Section 2: Highlight — Lo Nggak Harus Punya Follower Banyak */}
        <div className="mt-8 rounded-2xl border border-[#FF6B2B]/35 bg-[#19100B] p-5 text-left shadow-soft-dark sm:p-6">
          <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#FF6B2B] uppercase">
            Peluang Mulai Iklan
          </p>
          <h2 className="mt-2.5 text-balance text-[clamp(1.35rem,5.2vw,1.7rem)] font-extrabold leading-[1.2] tracking-[-0.025em] text-[#F5F5F5]">
            {FOLLOWER_HIGHLIGHT.headline}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {FOLLOWER_HIGHLIGHT.points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm font-medium leading-[1.55] text-[#E5E5E5]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2B]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-white/[0.08] pt-3.5 text-sm font-semibold leading-[1.65] text-[#FF8A4C]">
            {FOLLOWER_HIGHLIGHT.closing}
          </p>
        </div>
      </div>
    </section>
  );
}
