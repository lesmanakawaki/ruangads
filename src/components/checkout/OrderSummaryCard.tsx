import { type FormEvent } from 'react';
import { ArrowDown, Check, Loader2, ReceiptText, Ticket, X } from 'lucide-react';
import {
  CHECKOUT_PRODUCT,
  UPSELL_CONFIG,
  formatRupiahId,
  type CouponSource,
} from '../../config/checkout';

import { VOUCHER } from '../../data/ruangAds';

interface OrderSummaryCardProps {
  couponInput: string;
  onCouponInputChange: (val: string) => void;
  appliedCoupon: { code: string; discountAmount: number; source?: CouponSource } | null;
  couponError: string | null;
  couponSuccess: string | null;
  couponLoading: boolean;
  onApplyCoupon: () => void;
  onQuickApplyDefaultCoupon?: () => void;
  onRemoveCoupon: () => void;
  upsellSelected: boolean;
  additionalFee?: number;
  promoConfigured: boolean;
  promoSource?: CouponSource;
  couponLockedReason?: string | null;
}

export function OrderSummaryCard({
  couponInput,
  onCouponInputChange,
  appliedCoupon,
  couponError,
  couponSuccess,
  couponLoading,
  onApplyCoupon,
  onQuickApplyDefaultCoupon,
  onRemoveCoupon,
  upsellSelected,
  additionalFee = 0,
  promoConfigured,
  promoSource,
  couponLockedReason = null,
}: OrderSummaryCardProps) {
  const normalPrice = CHECKOUT_PRODUCT.normalPrice;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const upsellPrice = UPSELL_CONFIG.enabled && upsellSelected ? UPSELL_CONFIG.price : 0;
  const promoPrice = Math.max(0, normalPrice - discountAmount);
  const grandTotal = promoPrice + upsellPrice + additionalFee;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onApplyCoupon();
  };

  return (
    <aside className="rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-[#191512]/[0.08] pb-3.5">
        <div>
          <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#6E6760] uppercase">
            RINCIAN PESANAN
          </p>
          <h2 className="mt-0.5 text-base font-extrabold text-[#191512]">Ringkasan Pesanan</h2>
        </div>
        <ReceiptText className="h-4.5 w-4.5 text-[#6E6760]" />
      </div>

      <div className="mt-4">
        {/* Price breakdown */}
        <dl className="space-y-2.5 text-sm">
          <div className="flex items-start justify-between gap-3">
            <dt className="font-semibold text-[#191512]">
              {CHECKOUT_PRODUCT.name}
              <span className="mt-0.5 block text-xs font-normal text-[#6E6760]">
                PDF Panduan, Video Tutorial, Template Campaign &amp; Profit, Bonus Ongkir, Konsultasi WA
              </span>
            </dt>
            <dd className="shrink-0 text-right tabular-nums">
              {CHECKOUT_PRODUCT.compareAtPrice > 0 && (
                <span className="block text-xs font-medium text-[#9C948C] line-through">
                  {formatRupiahId(CHECKOUT_PRODUCT.compareAtPrice)}
                </span>
              )}
              <span className="font-semibold text-[#191512]">
                {formatRupiahId(normalPrice)}
              </span>
            </dd>
          </div>

          {discountAmount > 0 && (
            <>
              <div className="flex items-center justify-between gap-3 text-[#15803D]">
                <dt className="inline-flex items-center gap-1.5 font-semibold">
                  <Ticket className="h-4 w-4 text-[#D94E14]" />
                  Diskon Kupon ({appliedCoupon?.code})
                </dt>
                <dd className="font-bold tabular-nums">-{formatRupiahId(discountAmount)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 text-[#6E6760]">
                <dt>Harga Promo</dt>
                <dd className="font-semibold text-[#191512] tabular-nums">
                  {formatRupiahId(promoPrice)}
                </dd>
              </div>
            </>
          )}

          {upsellPrice > 0 && (
            <div className="flex items-center justify-between gap-3">
              <dt className="font-medium text-[#191512]">{UPSELL_CONFIG.title}</dt>
              <dd className="font-bold text-[#191512] tabular-nums">
                +{formatRupiahId(upsellPrice)}
              </dd>
            </div>
          )}

          {additionalFee > 0 && (
            <div className="flex items-center justify-between gap-3 text-[#6E6760]">
              <dt>Biaya Tambahan</dt>
              <dd className="font-semibold text-[#191512] tabular-nums">
                {formatRupiahId(additionalFee)}
              </dd>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#191512]/[0.08] pt-3">
            <dt className="text-[15px] font-extrabold text-[#191512]">Total Pembayaran</dt>
            <dd className="text-[22px] font-extrabold text-[#191512] tabular-nums">
              {formatRupiahId(grandTotal)}
            </dd>
          </div>
        </dl>

        {/* Coupon box — RAV50 (-Rp50.000) */}
        {(Boolean(VOUCHER.code) || promoConfigured || Boolean(appliedCoupon)) && (
          <div className="mt-4 rounded-[10px] border border-[#191512]/[0.1] bg-[#FAF8F5] p-3.5">
            <label
              htmlFor="checkout-coupon-input"
              className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.12em] text-[#6E6760] uppercase"
            >
              <Ticket className="h-3.5 w-3.5 text-[#D94E14]" />
              Kode Promo / Kupon
            </label>

            {couponLockedReason ? (
              <div className="mt-2.5 rounded-[10px] border border-[#191512]/10 bg-white p-3 text-xs leading-relaxed text-[#6E6760]">
                <p className="font-semibold text-[#191512]">{couponLockedReason}</p>
              </div>
            ) : appliedCoupon ? (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-[#15803D]/25 bg-[#F0FDF4] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#DCFCE7] text-[#15803D]">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold tracking-wider text-[#191512]">
                      {appliedCoupon.code}
                    </p>
                    <p className="text-[11px] text-[#166534]">
                      Hemat {formatRupiahId(appliedCoupon.discountAmount)}
                      {appliedCoupon.source === 'scalev_live' ? ' · Terverifikasi aktif' : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  aria-label="Hapus kode promo"
                  className="cursor-pointer rounded-md p-1 text-[#6E6760] transition-colors hover:bg-black/5 hover:text-[#191512]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="mt-2.5 space-y-2.5">
                {onQuickApplyDefaultCoupon && VOUCHER.code && (
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={onQuickApplyDefaultCoupon}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#FF6B2B]/35 bg-[#FFF2EB] px-4 py-2.5 text-xs font-extrabold text-[#D94E14] transition-colors hover:bg-[#FFE6D9] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {couponLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Ticket className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {couponLoading
                        ? 'Memasang kode promo...'
                        : `Pasang kode ${VOUCHER.code} (-${VOUCHER.discountLabel})`}
                    </span>
                  </button>
                )}

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <input
                    id="checkout-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
                    placeholder={`Masukkan kode (${VOUCHER.code})`}
                    className="min-w-0 flex-1 rounded-[10px] border border-[#191512]/20 bg-white px-3.5 py-2.5 text-sm font-bold tracking-wider text-[#191512] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-[#9C948C] focus:border-[#FF6B2B] focus:outline-none focus:ring-2 focus:ring-[#FF6B2B]/15"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#FF6B2B]/35 bg-[#FFF2EB] px-4 py-2.5 text-xs font-extrabold text-[#D94E14] transition-colors hover:bg-[#FFE6D9] disabled:opacity-60"
                  >
                    {couponLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Gunakan</span>
                  </button>
                </form>
              </div>
            )}

            {!couponLockedReason && couponError && (
              <p className="mt-2 text-xs font-semibold text-red-600">{couponError}</p>
            )}
            {!couponLockedReason && couponSuccess && appliedCoupon && (
              <p className="mt-2 text-xs font-semibold text-[#15803D]">{couponSuccess}</p>
            )}
            {!couponLockedReason && !promoConfigured && !appliedCoupon && !couponError && (
              <p className="mt-2 text-[11px] leading-relaxed text-[#6E6760]">
                {promoSource === 'unconfigured'
                  ? 'Sistem pembayaran belum diaktifkan pada server, sehingga verifikasi kode promo belum aktif.'
                  : 'Kode promo akan divalidasi langsung berdasarkan promo yang sedang aktif.'}
              </p>
            )}
          </div>
        )}

        <a
          href="#data-pembeli"
          onClick={(e) => {
            const target = document.getElementById('data-pembeli');
            if (target) {
              e.preventDefault();
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition-colors lg:hidden ${
            appliedCoupon
              ? 'btn-orange-gradient text-[#17120E]'
              : 'border border-[#FF6B2B]/35 bg-[#FFF2EB] text-[#D94E14] hover:bg-[#FFE6D9]'
          }`}
        >
          <span>Isi Form Pesanan</span>
          <ArrowDown className="h-4 w-4" />
        </a>
      </div>
    </aside>
  );
}
