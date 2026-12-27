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

          {/* Section 8 & 9: Combined Facilities + Value Stack (Rp1.950.000) -> Rp149.000 -> Timer RAV50 -> Rp99.000 */}
          <Reveal delayMs={60}>
            <div className="overflow-hidden rounded-2xl border border-white/[0.12] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] p-5 shadow-pricing sm:p-7">
              <div className="text-center">
                <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#FF6B2B] uppercase">
                  Daftar Fasilitas &amp; Estimasi Nilai
                </p>
                <h3 className="mt-2 text-balance text-[clamp(1.3rem,5vw,1.65rem)] font-extrabold leading-[1.2] tracking-[-0.025em] text-[#F5F5F5]">
                  TOTAL NILAI MATERI DAN BONUS HAMPIR Rp2 JUTA!
                </h3>
              </div>

              {/* Single 6-row Facilities + Value Stack (full-width description on mobile) */}
              <ul className="mt-6 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0E0E0E] px-4">
                {VALUE_STACK_ITEMS.map((item) => {
                  const Icon = iconMap[item.type];
                  const isHighlighted = item.type === 'bonus' || item.type === 'whatsapp';
                  return (
                    <li
                      key={item.title}
                      className={`flex items-start gap-3 py-3.5 ${
                        isHighlighted ? '-mx-4 bg-[#19100B]/70 px-4' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[#FF6B2B] ${
                          isHighlighted
                            ? 'border-[#FF6B2B]/45 bg-[#FF6B2B]/15'
                            : 'border-white/10 bg-[#181818]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`text-sm font-bold leading-snug ${
                              isHighlighted ? 'text-[#FF8A4C]' : 'text-[#F5F5F5]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <span
                            className={`shrink-0 text-right text-xs font-extrabold tabular-nums sm:text-[13px] ${
                              isHighlighted ? 'text-[#FF8A4C]' : 'text-[#E5E5E5]'
                            }`}
                          >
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
                  TOTAL ESTIMASI NILAI
                </span>
                <span className="text-base font-extrabold text-white tabular-nums">
                  {PRICING.estimatedValueTotalLabel}
                </span>
              </div>

              <p className="mt-2 text-center text-[11px] leading-relaxed text-[#9E9E9E]">
                {PRICING.estimatedValueTotalLabel} adalah Estimasi Nilai seluruh materi, konsultasi, dan bonus dalam paket—bukan harga normal yang pernah berlaku terpisah.
              </p>

              <p className="mt-3.5 text-center text-sm leading-relaxed text-[#CCCCCC]">
                Gue nggak akan minta lo bayar {PRICING.estimatedValueTotalLabel}.{' '}
                <span className="block sm:inline">
                  Bahkan 10%-nya, <strong className="font-bold text-white">Rp195.000</strong>, juga nggak.
                </span>
              </p>

              {/* 1. HARGA AKSES RUANG ADS: Rp149.000 */}
              <div className="mt-4 rounded-xl border border-white/[0.1] bg-[#0E0E0E] px-4 py-5 text-center">
                <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#9E9E9E] uppercase">
                  HARGA AKSES RUANG ADS
                </p>
                <p
                  className={`mt-2 text-[clamp(2.5rem,10vw,3.4rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                    effectiveDiscountActive
                      ? 'text-[#9E9E9E] line-through decoration-[#CCCCCC]/80 decoration-2'
                      : 'text-orange-gradient'
                  }`}
                >
                  {PRICING.normalPriceLabel}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#CCCCCC]">
                  Sekali bayar, akses <strong className="font-bold text-white">SELAMANYA</strong> · termasuk materi, bonus ongkir &amp; konsultasi WA gratis
                </p>
              </div>

              {/* 2. Tapi... Potongan Voucher RAV50 -> Rp99.000 */}
              <div
                className={`mt-4 rounded-xl border px-4 py-6 text-center ${
                  effectiveDiscountActive
                    ? 'border-[#FF6B2B]/40 bg-gradient-to-b from-[#23140B] to-[#141414]'
                    : 'border-white/[0.1] bg-[#0E0E0E]'
                }`}
              >
                <p className="text-sm font-bold text-[#CCCCCC]">Tapi...</p>
                <p className="mt-1.5 text-xs font-medium text-[#9E9E9E]">
                  Khusus buat lo yang masuk lewat halaman ini
                </p>

                <p className="mt-2.5 text-lg font-extrabold leading-snug text-white">
                  Lo potong{' '}
                  <span className="text-[#FF6B2B] tabular-nums">
                    {effectiveDiscountActive ? activeDiscountLabel : VOUCHER.discountLabel}
                  </span>{' '}
                  dari harga akses
                </p>

                <p className="mt-4 text-xs font-medium text-[#9E9E9E]">Pakai kode voucher:</p>
                <p
                  className={`mt-1.5 pl-[0.26em] text-[clamp(1.65rem,6.5vw,2.1rem)] font-extrabold tracking-[0.26em] uppercase ${
                    timer.isExpired
                      ? 'text-[#9E9E9E] line-through decoration-[#CCCCCC]/75 decoration-2'
                      : 'text-white'
                  }`}
                >
                  {activeCode}
                </p>

                <p className="mt-4 text-xs font-medium text-[#9E9E9E]">harga jadi cuma</p>
                <p
                  className={`mt-1.5 text-[clamp(2.6rem,11vw,3.6rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                    timer.isExpired
                      ? 'text-[#FF8A4C]/75 line-through decoration-white/80 decoration-2'
                      : 'text-orange-gradient'
                  }`}
                >
                  {effectiveDiscountActive ? activeFinalPriceLabel : PRICING.promoPriceLabel}
                </p>

                {timer.isExpired ? (
                  <p className="mt-4 text-xs font-bold leading-relaxed text-[#E5E5E5]">
                    Masa berlaku kode ini buat lo udah lewat.
                    <span className="block">Harga balik ke {PRICING.normalPriceLabel}.</span>
                  </p>
                ) : (
                  <>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9E9E9E]">
                        <Clock className="h-3.5 w-3.5 text-[#FF6B2B]" />
                        Berlaku selama:
                      </span>
                      <span className="rounded-lg border border-white/10 bg-[#141414] px-2.5 py-1 text-sm font-extrabold text-[#FF6B2B] tabular-nums">
                        {timer.minutes}:{timer.seconds}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#CCCCCC]">
                      Kalau masa berlaku lewat, harga balik ke{' '}
                      <strong className="font-bold text-white tabular-nums">
                        {PRICING.normalPriceLabel}
                      </strong>
                      .
                    </p>

                    {effectiveDiscountActive ? (
                      <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#FF8A4C]">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6B2B]" strokeWidth={3} />
                        <span>Voucher {activeCode} aktif · Tanpa biaya bulanan</span>
                      </p>
                    ) : (
                      <p className="mt-2 text-xs font-semibold text-[#FF8A4C]">
                        Klik <strong className="font-extrabold">Pasang Voucher</strong> di bawah untuk langsung pakai harga {PRICING.promoPriceLabel}.
                      </p>
                    )}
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
