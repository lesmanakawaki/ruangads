import {
  BookOpen,
  Calculator,
  Check,
  CheckSquare,
  PlayCircle,
} from 'lucide-react';
import { CHECKOUT_PRODUCT, formatRupiahId } from '../../config/checkout';

interface CheckoutProductCardProps {
  discountActive: boolean;
  discountAmount: number;
}

export function CheckoutProductCard({
  discountActive,
  discountAmount,
}: CheckoutProductCardProps) {
  const effectivePrice = Math.max(
    0,
    CHECKOUT_PRODUCT.normalPrice - (discountActive ? discountAmount : 0),
  );
  const savingsAmount = discountActive ? discountAmount : CHECKOUT_PRODUCT.savings;

  return (
    <section className="rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6">
      <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#6E6760] uppercase">
        YANG LU AMBIL
      </p>

      {/* Title & Price Row */}
      <div className="mt-2.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold tracking-[0.12em] whitespace-nowrap text-[#D94E14] uppercase">
            DIGITAL PRODUCT
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.02em] whitespace-nowrap text-[#191512] sm:text-[22px]">
            {CHECKOUT_PRODUCT.name}
          </h2>
        </div>

        <div className="shrink-0 text-right">
          {discountActive ? (
            <>
              <p className="inline-flex items-center justify-end gap-1.5 text-xs font-semibold text-[#6E6760] tabular-nums sm:text-sm">
                {CHECKOUT_PRODUCT.compareAtPrice > 0 && (
                  <>
                    <span className="line-through">{formatRupiahId(CHECKOUT_PRODUCT.compareAtPrice)}</span>
                    <span aria-hidden="true" className="text-[#9C948C]">→</span>
                  </>
                )}
                <span className="line-through">{formatRupiahId(CHECKOUT_PRODUCT.normalPrice)}</span>
              </p>
              <p className="mt-0.5 text-xl font-extrabold leading-none text-[#191512] tabular-nums sm:text-2xl">
                {formatRupiahId(effectivePrice)}
              </p>
              <p className="mt-1 text-xs font-bold text-[#D94E14] tabular-nums">
                Potongan voucher {formatRupiahId(savingsAmount)}
              </p>
            </>
          ) : (
            <>
              {CHECKOUT_PRODUCT.compareAtPrice > 0 && (
                <p className="text-xs font-semibold text-[#6E6760] line-through tabular-nums sm:text-sm">
                  {formatRupiahId(CHECKOUT_PRODUCT.compareAtPrice)}
                </p>
              )}
              <p className="mt-0.5 text-xl font-extrabold leading-none text-[#191512] tabular-nums sm:text-2xl">
                {formatRupiahId(CHECKOUT_PRODUCT.normalPrice)}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#D94E14] tabular-nums">
                Jadi {formatRupiahId(CHECKOUT_PRODUCT.promoPrice)} pakai kode RAV50
              </p>
            </>
          )}
        </div>
      </div>

      {/* Visual Digital Product Canvas (preserved assets & feature blocks) */}
      <div className="mt-4 overflow-hidden rounded-xl border border-[#191512]/10 bg-[#FAF8F5] p-3.5 sm:p-4">
        <div className="grid items-stretch gap-3 sm:grid-cols-12 sm:gap-3.5">
          {/* Primary Espresso/Orange Product Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#FF6B2B]/25 bg-gradient-to-br from-[#1E120A] via-[#2A190E] to-[#140C07] p-4 text-white sm:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-[0.14em] text-[#FF8A4C] uppercase">
                  DIGITAL PRODUCT
                </span>
                <BookOpen className="h-4 w-4 shrink-0 text-[#FF8A4C]" />
              </div>

              <p className="mt-4 text-xs font-medium leading-snug text-white/80">
                Panduan Seller Fashion
              </p>
              <p className="mt-1 text-xl font-extrabold leading-none tracking-tight text-white sm:text-[22px]">
                {CHECKOUT_PRODUCT.name}
              </p>
            </div>

            <div className="mt-5 border-t border-white/15 pt-2.5">
              <p className="text-[11px] font-medium leading-snug text-white/75">
                6 Materi · Meta Ads to WhatsApp
              </p>
            </div>
          </div>

          {/* 3 Stacked Feature Mini-Cards */}
          <div className="flex flex-col justify-between gap-2 sm:col-span-6">
            <div className="flex items-center gap-3 rounded-xl border border-[#191512]/10 bg-white p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF2EB] text-[#D94E14]">
                <Calculator className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold leading-tight text-[#191512]">
                  Laporan Keuntungan
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6760]">Template Bisnis</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#191512]/10 bg-white p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF2EB] text-[#D94E14]">
                <PlayCircle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold leading-tight text-[#191512]">
                  Video Tutorial
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6760]">Meta Ads Praktis</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#191512]/10 bg-white p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF2EB] text-[#D94E14]">
                <CheckSquare className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold leading-tight text-[#191512]">
                  Template &amp; Bonus
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6760]">Campaign &amp; Ongkir</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="mt-4 text-sm leading-[1.65] text-[#6E6760]">
        {CHECKOUT_PRODUCT.description}
      </p>

      {/* Isi Paket List */}
      <div className="mt-5 border-t border-[#191512]/[0.08] pt-4">
        <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#191512] uppercase">
          Isi Paket Ruang Ads
        </p>
        <ul className="mt-2.5 divide-y divide-[#191512]/[0.08]">
          {CHECKOUT_PRODUCT.items.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 py-2.5 text-[13.5px] font-medium text-[#191512] first:pt-1.5 last:pb-0"
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                strokeWidth={2.5}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
