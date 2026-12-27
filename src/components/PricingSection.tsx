import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  Gift,
  Instagram,
  Loader2,
  Lock,
  MessageCircle,
  PlayCircle,
  Ticket,
  Truck,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatRupiahId, type VerifiedVoucher } from '../config/checkout';
import {
  BONUS_SHIPPING_PROFIT,
  INSTAGRAM_URL,
  PRICING,
  VALUE_STACK_ITEMS,
  VOUCHER,
  WHATSAPP_CONSULTATION_HIGHLIGHT,
  type ValueStackItem,
} from '../data/ruangAds';
import type { VoucherTimerState } from '../hooks/useVoucherTimer';
import { Reveal } from './Reveal';

const iconMap: Record<ValueStackItem['type'], typeof FileText> = {
  pdf: FileText,
  calculator: Calculator,
  video: PlayCircle,
  guide: BookOpen,
  workbook: ClipboardCheck,
  whatsapp: MessageCircle,
  bonus: Truck,
};

interface PricingSectionProps {
  timer: VoucherTimerState;
  voucherApplied: boolean;
  verifiedVoucher: VerifiedVoucher | null;
  onApplyVoucher: (code: string) => Promise<{ ok: boolean; message: string }>;
  onRemoveVoucher: () => void;
  onGoToCheckout: () => void;
  onOpenWhatsApp: () => void;
}

export function PricingSection({
  timer,
  voucherApplied,
  verifiedVoucher,
  onApplyVoucher,
  onRemoveVoucher,
  onGoToCheckout,
}: PricingSectionProps) {
  const [codeInput, setCodeInput] = useState(VOUCHER.code);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const effectiveDiscountActive = voucherApplied && Boolean(verifiedVoucher) && !timer.isExpired;
  const activeCode = verifiedVoucher?.code || VOUCHER.code;
  const activeDiscountAmount = effectiveDiscountActive ? (verifiedVoucher?.discountAmount ?? 0) : 0;
  const activeDiscountLabel = formatRupiahId(activeDiscountAmount);
  const activeFinalPriceLabel = formatRupiahId(
    Math.max(0, PRICING.normalPrice - activeDiscountAmount),
  );

  const handleSubmitCode = async (event: FormEvent) => {
    event.preventDefault();
    if (loading || timer.isExpired) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await onApplyVoucher(codeInput);
      setFeedback(res);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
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

  return (
    <section
      id="penawaran"
      className="relative overflow-hidden border-t border-white/[0.08] bg-[#0A0A0A] py-14 sm:py-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-1/2 h-[360px] w-full max-w-[460px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,107,43,0.1)_0%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[480px] px-5 sm:px-0">
        {/* Heading: Fasilitas, Konsultasi & Bonus */}
        <Reveal className="text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Fasilitas, Konsultasi &amp; Bonus
          </p>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Bukan Cuma Materi—{' '}
            <span className="text-orange-gradient">Ini Dukungan yang Lo Dapatkan</span>
          </h2>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Selain panduan dan template praktik, dua hal ini bikin Ruang Ads beda dari sekadar e-book biasa.
          </p>
        </Reveal>

        <div className="mt-9 space-y-6">
          {/* Section 6: Konsultasi Gratis via WhatsApp Highlight */}
          <Reveal delayMs={40}>
            <div className="rounded-2xl border border-[#FF6B2B]/40 border-t-[3px] border-t-[#FF6B2B] bg-[#19100B] p-5 shadow-soft-dark sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF6B2B] text-[#0A0A0A]">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FF8A4C] uppercase">
                    {WHATSAPP_CONSULTATION_HIGHLIGHT.eyebrow}
                  </p>
                  <h3 className="mt-1.5 text-balance text-lg font-extrabold leading-snug text-white">
                    {WHATSAPP_CONSULTATION_HIGHLIGHT.headline}
                  </h3>
                </div>
              </div>

              <p className="mt-3.5 text-sm leading-[1.7] text-[#E5E5E5]">
                {WHATSAPP_CONSULTATION_HIGHLIGHT.description}
              </p>
              <p className="mt-2.5 text-sm font-semibold leading-[1.65] text-[#FF8A4C]">
                {WHATSAPP_CONSULTATION_HIGHLIGHT.closing}
              </p>
            </div>
          </Reveal>

          {/* Section 7: Bonus Khusus Highlight — Optimasi Profit Ongkir */}
          <Reveal delayMs={50}>
            <div className="overflow-hidden rounded-2xl border border-[#FF6B2B]/45 border-t-[3px] border-t-[#FF6B2B] bg-gradient-to-b from-[#1F120A] to-[#141414] p-5 shadow-soft-dark sm:p-6">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B2B]/15 px-3 py-1 text-[11px] font-extrabold tracking-[0.14em] text-[#FF8A4C] uppercase">
                <Gift className="h-3.5 w-3.5 text-[#FF6B2B]" />
                <span>{BONUS_SHIPPING_PROFIT.badge}</span>
              </div>

              <h3 className="mt-3.5 text-balance text-[clamp(1.35rem,5.2vw,1.7rem)] font-extrabold leading-[1.2] tracking-[-0.025em] text-[#F5F5F5]">
                {BONUS_SHIPPING_PROFIT.headline}
              </h3>

              <div className="mt-4 rounded-xl border border-[#FF6B2B]/35 bg-[#0E0E0E]/90 px-4 py-3.5 text-center">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#9E9E9E] uppercase">
                  Potensi Keuntungan Tambahan dari Ongkir
                </p>
                <p className="text-orange-gradient mt-1 text-[clamp(1.75rem,7vw,2.35rem)] font-extrabold leading-tight tracking-[-0.03em] tabular-nums">
                  {BONUS_SHIPPING_PROFIT.highlightAmount}
                </p>
              </div>

              <p className="mt-4 text-sm leading-[1.7] text-[#E5E5E5]">
                {BONUS_SHIPPING_PROFIT.description}
              </p>
              <p className="mt-2.5 text-sm font-semibold leading-[1.65] text-[#FF8A4C]">
                {BONUS_SHIPPING_PROFIT.potentialNote}
              </p>
              <p className="mt-3 border-t border-white/[0.08] pt-3 text-xs leading-relaxed text-[#9E9E9E]">
                Catatan: {BONUS_SHIPPING_PROFIT.disclaimer}
              </p>
            </div>
          </Reveal>

          {/* Section 8 & 9: Combined Facilities + Value Stack (Rp580.000) -> Rp149.000 -> Timer RAV50 -> Rp99.000 */}
          <Reveal delayMs={60}>
            <div className="overflow-hidden rounded-2xl border border-white/[0.12] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] p-5 shadow-pricing sm:p-7">
              <div className="text-center">
                <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#FF6B2B] uppercase">
                  Daftar Fasilitas &amp; Estimasi Nilai
                </p>
                <h3 className="mt-2 text-balance text-[clamp(1.3rem,5vw,1.65rem)] font-extrabold leading-[1.2] tracking-[-0.025em] text-[#F5F5F5]">
                  LIHAT APA SAJA YANG BAKAL LO DAPATKAN DI RUANG ADS!
                </h3>
              </div>

              {/* Single 6-row Facilities + Value Stack (full-width description on mobile) */}
              <ul className="mt-6 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0E0E0E] px-4">
                {VALUE_STACK_ITEMS.map((item) => {
                  const Icon = iconMap[item.type];
                  const isBonus = item.type === 'bonus';
                  return (
                    <li
                      key={item.title}
                      className="flex items-start gap-3 py-3.5"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#181818] text-[#FF6B2B]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`text-sm font-bold leading-snug ${
                              isBonus ? 'text-[#FF8A4C]' : 'text-[#F5F5F5]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <span className="shrink-0 text-right text-xs font-extrabold text-[#E5E5E5] tabular-nums sm:text-[13px]">
                            {item.estimatedValueLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#9E9E9E]">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Total Estimasi Nilai (NOT crossed-out normal price) */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#191919] px-4 py-3">
                <span className="text-xs font-extrabold tracking-[0.08em] text-[#CCCCCC] uppercase">
                  Total Estimasi Nilai
                </span>
                <span className="text-base font-extrabold text-white tabular-nums">
                  {PRICING.estimatedValueTotalLabel}
                </span>
              </div>

              <p className="mt-2 text-center text-[11px] leading-relaxed text-[#9E9E9E]">
                Rp580.000 adalah estimasi nilai materi dan fasilitas dalam paket—bukan harga normal yang pernah berlaku.
              </p>

              {/* 1. Harga Khusus Ruang Ads Rp149.000 — langsung di bawah Estimasi Nilai */}
              <div className="mt-5 rounded-xl border border-white/[0.12] bg-[#191919] px-4 py-5 text-center">
                <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#FF8A4C] uppercase">
                  Harga Khusus Ruang Ads
                </p>
                <p
                  className={`mt-2 text-[clamp(2.15rem,8.5vw,2.85rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                    effectiveDiscountActive
                      ? 'text-[#9E9E9E] line-through decoration-[#FF6B2B]/80 decoration-2'
                      : 'text-white'
                  }`}
                >
                  {PRICING.normalPriceLabel}
                </p>
                <p className="mt-3 text-sm leading-[1.65] text-[#E5E5E5]">
                  Nggak perlu bayar seharga estimasi fasilitasnya. Cukup{' '}
                  <strong className="font-bold text-white">sekali bayar {PRICING.normalPriceLabel}</strong>, lo langsung dapat semua materi, video tutorial, template campaign, bonus strategi ongkir, sampai akses konsultasi WA gratis.
                </p>
                <p className="mt-2 text-xs font-semibold text-[#9E9E9E]">
                  Jauh lebih hemat dibanding boncos nyoba iklan sendirian tanpa arah.
                </p>
                {effectiveDiscountActive && (
                  <p className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF6B2B]/15 px-3 py-1.5 text-[11px] font-extrabold whitespace-nowrap text-[#FF8A4C]">
                    <Ticket className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" />
                    <span>Potong {activeDiscountLabel} lagi di bawah ↓</span>
                  </p>
                )}
              </div>

              {/* 2. Timer Voucher RAV50 (15 menit auto-reset) */}
              <div className="mt-4 rounded-xl border border-[#FF6B2B]/25 bg-[#1B1009] p-4 text-center">
                <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold tracking-[0.14em] text-[#FF8A4C] uppercase">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" />
                  <span>Lebih hemat pakai voucher {VOUCHER.code}</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CCCCCC]">
                  Mumpung promo masih aktif, lo bisa klaim potongan tambahan{' '}
                  <strong className="font-extrabold text-white">{VOUCHER.discountLabel}</strong>{' '}
                  sebelum timer ini berakhir.
                </p>

                <div className="mt-3 flex items-center justify-center gap-2.5">
                  <div className="min-w-[66px] rounded-xl border border-white/10 bg-[#141414] px-3 py-2">
                    <span className="block text-2xl font-extrabold leading-none text-[#FF6B2B] tabular-nums">
                      {timer.minutes}
                    </span>
                    <span className="mt-1 block text-[10px] font-bold tracking-wider text-[#9E9E9E] uppercase">
                      Menit
                    </span>
                  </div>
                  <span className="text-xl font-extrabold text-[#FF6B2B]">:</span>
                  <div className="min-w-[66px] rounded-xl border border-white/10 bg-[#141414] px-3 py-2">
                    <span className="block text-2xl font-extrabold leading-none text-[#FF6B2B] tabular-nums">
                      {timer.seconds}
                    </span>
                    <span className="mt-1 block text-[10px] font-bold tracking-wider text-[#9E9E9E] uppercase">
                      Detik
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Harga Rp99.000 Ketika Menerapkan Voucher */}
              <div
                className={`mt-4 rounded-xl border px-4 py-5 text-center ${
                  effectiveDiscountActive
                    ? 'border-[#FF6B2B]/45 bg-gradient-to-b from-[#23140B] to-[#1B1009]'
                    : 'border-dashed border-[#FF6B2B]/35 bg-[#1B1009]/80'
                }`}
              >
                {effectiveDiscountActive ? (
                  <>
                    <p className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-[0.14em] text-[#FF8A4C] uppercase tabular-nums">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" strokeWidth={3} />
                      <span>Voucher {activeCode} aktif · Hemat {activeDiscountLabel}</span>
                    </p>
                    <p className="mt-2.5 text-xs font-semibold text-[#9E9E9E]">
                      Dari harga khusus{' '}
                      <span className="line-through tabular-nums">{PRICING.normalPriceLabel}</span>, cukup bayar:
                    </p>
                    <p className="text-orange-gradient mt-1 text-[clamp(2.85rem,11.5vw,3.85rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                      {activeFinalPriceLabel}
                    </p>
                    <p className="mt-3 text-sm font-semibold leading-[1.65] text-[#F5F5F5]">
                      Gila, nggak sampai seratus ribu! Lebih murah dari sekali salah setting iklan atau ongkos jajan seminggu—tapi ilmunya bisa lo pakai terus buat bangun sistem jualan fashion sendiri.
                    </p>
                    <p className="mt-2.5 text-xs font-semibold text-[#FF8A4C]">
                      Sekali bayar · Tanpa biaya bulanan · Gratis konsultasi WA
                    </p>
                  </>
                ) : (
                  <>
                    <p className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-[0.14em] text-[#FF8A4C] uppercase">
                      <Ticket className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" />
                      <span>Harga Pakai Voucher {VOUCHER.code}</span>
                    </p>
                    <p className="mt-2.5 text-xs font-semibold text-[#9E9E9E]">
                      Potong {VOUCHER.discountLabel} dari{' '}
                      <span className="line-through tabular-nums">{PRICING.normalPriceLabel}</span> jadi:
                    </p>
                    <p className="text-orange-gradient mt-1 text-[clamp(2.6rem,10.5vw,3.5rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                      {PRICING.promoPriceLabel}
                    </p>
                    <p className="mt-3 text-sm leading-[1.65] text-[#E5E5E5]">
                      Masih belum kepasang? Klik{' '}
                      <strong className="font-extrabold text-white">Pasang Voucher</strong> di bawah supaya lo nggak perlu bayar {PRICING.normalPriceLabel} dan langsung dapat harga {PRICING.promoPriceLabel}.
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#9E9E9E]">
                      Sekali bayar · Tanpa biaya bulanan · Langsung siap praktik
                    </p>
                  </>
                )}
              </div>

              {/* Interactive Voucher Box */}
              <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#0E0E0E] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="pricing-voucher-input"
                    className="text-[11px] font-extrabold tracking-wider text-[#E5E5E5] uppercase"
                  >
                    Kode Voucher Potongan
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#181818] px-2.5 py-1 text-[11px] font-bold text-[#FF8A4C] transition-colors hover:border-[#FF6B2B]/50 hover:text-white"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#FF6B2B]" />
                        {VOUCHER.code} Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#FF6B2B]" />
                        Salin {VOUCHER.code}
                      </>
                    )}
                  </button>
                </div>

                {effectiveDiscountActive ? (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#FF6B2B]/35 bg-[#19100B] px-3.5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FF6B2B] text-[#0A0A0A]">
                        <Check className="h-4 w-4" strokeWidth={3} />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold tracking-wide text-white">
                          {activeCode} terpasang
                        </p>
                        <p className="text-xs text-[#CCCCCC]">
                          Potongan -{activeDiscountLabel} aktif pada pesanan lo
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveVoucher();
                        setFeedback(null);
                      }}
                      aria-label="Hapus kode voucher"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9E9E9E] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitCode} className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="pricing-voucher-input"
                      type="text"
                      value={codeInput}
                      disabled={loading}
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        setFeedback(null);
                      }}
                      placeholder={`Masukkan kode (${VOUCHER.code})`}
                      className="flex-1 rounded-xl border border-white/15 bg-[#161616] px-3.5 py-2.5 text-sm font-bold tracking-wider text-white uppercase placeholder:font-medium placeholder:tracking-normal placeholder:normal-case placeholder:text-[#737373] focus:border-[#FF6B2B] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-[#0A0A0A] transition-colors hover:bg-[#FF6B2B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{loading ? 'Memeriksa...' : 'Pasang Voucher'}</span>
                    </button>
                  </form>
                )}

                {feedback && !effectiveDiscountActive && (
                  <p
                    className={`mt-2.5 text-xs font-semibold ${
                      feedback.ok ? 'text-[#FF8A4C]' : 'text-red-400'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </div>

              {/* Direct Checkout CTA */}
              <button
                type="button"
                onClick={onGoToCheckout}
                className="btn-orange-gradient group mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[13px] px-6 py-4 text-center text-[16px] font-extrabold text-[#0A0A0A] hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414] sm:text-[17px]"
              >
                <span>DAPATKAN RUANG ADS SEKARANG!</span>
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              {!effectiveDiscountActive && (
                <p className="mt-2.5 text-center text-xs font-semibold text-[#FF8A4C]">
                  Tip: Klik <span className="font-extrabold">Pasang Voucher</span> di atas supaya harga turun jadi {PRICING.promoPriceLabel}.
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4 text-xs text-[#9E9E9E]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Lock className="h-3.5 w-3.5 text-[#FF6B2B]" />
                  QRIS &amp; Virtual Account resmi
                </span>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#FF8A4C] hover:text-white"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#FF6B2B]" />
                  <span>Mau nanya sesuatu? DM gue!</span>
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
