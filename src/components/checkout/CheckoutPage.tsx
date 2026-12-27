import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Instagram,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  CHECKOUT_PRODUCT,
  PUBLIC_SCALEV_CHECKOUT_URL,
  UPSELL_CONFIG,
  formatRupiahId,
  type CouponSource,
  type VerifiedVoucher,
} from '../../config/checkout';
import { INSTAGRAM_URL, VOUCHER } from '../../data/ruangAds';
import type { VoucherTimerState } from '../../hooks/useVoucherTimer';
import { trackInitiateCheckout, trackViewContent } from '../../utils/metaPixel';
import { CheckoutHeader } from './CheckoutHeader';
import { CheckoutProductCard } from './CheckoutProductCard';
import { BuyerForm, validateBuyerForm, type BuyerFormErrors, type BuyerFormValues } from './BuyerForm';
import { PaymentMethodSelector, type PaymentMethodId } from './PaymentMethodSelector';
import { OrderSummaryCard } from './OrderSummaryCard';
import { UpsellOrderBump } from './UpsellOrderBump';
import { CheckoutFaq } from './CheckoutFaq';

interface ServerCheckoutConfig {
  mode: 'scalev_api' | 'scalev_hosted' | 'unconfigured';
  normalPrice: number;
  webhookConfigured: boolean;
  promo: {
    configured: boolean;
    source?: CouponSource;
    active: boolean;
    discountAmount: number;
    endsAt: string | null;
  };
  paymentMethods: PaymentMethodId[];
  missingEnvVars: string[];
}

interface CheckoutPageProps {
  onNavigate: (path: string) => void;
  landingTimer: VoucherTimerState;
  landingVoucherApplied: boolean;
  landingVoucher: VerifiedVoucher | null;
  onSyncLandingVoucher: (next: VerifiedVoucher | null) => void;
  onReactivateVoucher: () => Promise<{ ok: boolean; message: string; source?: CouponSource }>;
}

const BUYER_DRAFT_KEY = 'ruang_ads_checkout_draft_v1';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rads-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatCountdown(endsAtIso: string | null, nowMs: number): {
  expired: boolean;
  label: string;
} | null {
  if (!endsAtIso) return null;
  const target = Date.parse(endsAtIso);
  if (Number.isNaN(target)) return null;
  const diffSec = Math.floor((target - nowMs) / 1000);
  if (diffSec <= 0) return { expired: true, label: '00:00:00' };

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return {
    expired: false,
    label: days > 0 ? `${days} hari ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`,
  };
}

function isSafeRedirectUrl(value: string): boolean {
  try {
    const u = new URL(value, window.location.origin);
    return (
      u.protocol === 'https:' ||
      (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1'))
    );
  } catch {
    return false;
  }
}

export function CheckoutPage({
  onNavigate,
  landingTimer,
  landingVoucherApplied,
  landingVoucher,
  onSyncLandingVoucher,
  onReactivateVoucher,
}: CheckoutPageProps) {
  const [serverConfig, setServerConfig] = useState<ServerCheckoutConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const voucherAllowed = Boolean(VOUCHER.code) && landingVoucherApplied && !landingTimer.isExpired;
  const couponLockedReason =
    Boolean(VOUCHER.code) && landingTimer.isExpired
      ? 'Waktu voucher 15 menit di halaman utama sudah habis, sehingga voucher tidak dapat dipasang lagi.'
      : null;

  // Buyer form preserved across validation errors & retry flow (sessionStorage)
  const [buyerValues, setBuyerValues] = useState<BuyerFormValues>(() => {
    try {
      const saved = window.sessionStorage.getItem(BUYER_DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<BuyerFormValues>;
        return {
          name: typeof parsed.name === 'string' ? parsed.name : '',
          phone: typeof parsed.phone === 'string' ? parsed.phone : '',
          email: typeof parsed.email === 'string' ? parsed.email : '',
        };
      }
    } catch {
      // ignore storage errors
    }
    return { name: '', phone: '', email: '' };
  });
  const [buyerErrors, setBuyerErrors] = useState<BuyerFormErrors>({});

  // Coupon state — initialized only from already Scalev-verified session voucher, never faked locally
  const [couponInput, setCouponInput] = useState(() =>
    voucherAllowed && landingVoucher ? landingVoucher.code : '',
  );
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    source?: CouponSource;
  } | null>(() =>
    voucherAllowed && landingVoucher
      ? {
          code: landingVoucher.code,
          discountAmount: landingVoucher.discountAmount,
          source: landingVoucher.source,
        }
      : null,
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(() =>
    voucherAllowed && landingVoucher?.message ? landingVoucher.message : null,
  );
  const [couponLoading, setCouponLoading] = useState(false);
  const [reactivatingVoucher, setReactivatingVoucher] = useState(false);

  // Payment & order state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('qris');
  const [upsellSelected, setUpsellSelected] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    missingEnvVars?: string[];
  } | null>(null);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const submittingLockRef = useRef(false);
  const autoCheckedCodeRef = useRef<string | null>(null);

  // Always start from the very top when entering checkout page
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const raf = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Persist buyer draft safely in sessionStorage (cleared on browser tab close)
  useEffect(() => {
    try {
      window.sessionStorage.setItem(BUYER_DRAFT_KEY, JSON.stringify(buyerValues));
    } catch {
      // ignore
    }
  }, [buyerValues]);

  // Meta Pixel ViewContent + server checkout config load
  useEffect(() => {
    trackViewContent({
      contentName: CHECKOUT_PRODUCT.name,
      value:
        voucherAllowed && landingVoucher
          ? Math.max(0, CHECKOUT_PRODUCT.normalPrice - landingVoucher.discountAmount)
          : CHECKOUT_PRODUCT.normalPrice,
    });

    let active = true;
    fetch('/api/checkout/config')
      .then(async (res) => {
        if (!res.ok) throw new Error('Gagal memuat konfigurasi checkout.');
        return (await res.json()) as ServerCheckoutConfig;
      })
      .then((cfg) => {
        if (active) setServerConfig(cfg);
      })
      .catch(() => {
        if (active) {
          setConfigError(
            'Tidak dapat terhubung ke endpoint checkout server. Pastikan server API aktif.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Honest promo countdown ONLY when a real endsAt timestamp is configured on the server
  useEffect(() => {
    if (!serverConfig?.promo?.endsAt) return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [serverConfig?.promo?.endsAt]);

  // Sync coupon immediately if parent auto-applies voucher or clear if expired/removed
  useEffect(() => {
    if (!voucherAllowed && appliedCoupon) {
      setAppliedCoupon(null);
      setCouponSuccess(null);
      setCouponError(null);
      idempotencyKeyRef.current = createIdempotencyKey();
      return;
    }
    if (voucherAllowed && landingVoucher && !appliedCoupon) {
      setAppliedCoupon({
        code: landingVoucher.code,
        discountAmount: landingVoucher.discountAmount,
        source: landingVoucher.source,
      });
      setCouponInput(landingVoucher.code);
      if (landingVoucher.message) {
        setCouponSuccess(landingVoucher.message);
      }
      setCouponError(null);
    }
  }, [voucherAllowed, landingVoucher, appliedCoupon]);

  const validateCouponAgainstServer = useCallback(
    async (rawCode: string, methodOverride?: PaymentMethodId) => {
      if (landingTimer.isExpired) {
        setAppliedCoupon(null);
        setCouponSuccess(null);
        setCouponError(
          'Waktu voucher 15 menit di halaman utama sudah habis. Voucher tidak dapat dipasang.',
        );
        onSyncLandingVoucher(null);
        return;
      }

      const trimmed = rawCode.trim().toUpperCase();
      if (!trimmed) {
        setCouponError('Masukkan kode promo terlebih dahulu.');
        setCouponSuccess(null);
        return;
      }

      const methodToCheck = methodOverride ?? paymentMethod;

      setCouponLoading(true);
      setCouponError(null);
      setCouponSuccess(null);
      try {
        const response = await fetch('/api/checkout/validate-coupon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: trimmed, paymentMethod: methodToCheck }),
        });
        const data = (await response.json().catch(() => null)) as {
          valid?: boolean;
          code?: string | null;
          discountAmount?: number;
          totalAmount?: number;
          source?: CouponSource;
          message?: string;
        } | null;

        if (
          !response.ok ||
          !data?.valid ||
          !data.code ||
          (data.source !== 'scalev_live' && data.source !== 'env_config')
        ) {
          setAppliedCoupon(null);
          setCouponError(
            data?.message || 'Kode promo tidak valid atau sudah kedaluwarsa.',
          );
          return;
        }

        const nextCoupon: VerifiedVoucher = {
          code: data.code,
          discountAmount: data.discountAmount || 0,
          totalAmount:
            typeof data.totalAmount === 'number'
              ? data.totalAmount
              : Math.max(0, CHECKOUT_PRODUCT.normalPrice - (data.discountAmount || 0)),
          source: data.source,
          message: data.message,
        };

        setCouponInput(nextCoupon.code);
        setAppliedCoupon({
          code: nextCoupon.code,
          discountAmount: nextCoupon.discountAmount,
          source: nextCoupon.source,
        });
        onSyncLandingVoucher(nextCoupon);
        setCouponSuccess(
          data.message || `Kode ${data.code} berhasil digunakan.`,
        );
        idempotencyKeyRef.current = createIdempotencyKey();
      } catch {
        setAppliedCoupon(null);
        setCouponError(
          'Gagal memverifikasi kode promo ke server. Periksa koneksi lalu coba lagi.',
        );
      } finally {
        setCouponLoading(false);
      }
    },
    [landingTimer.isExpired, paymentMethod, onSyncLandingVoucher],
  );

  // Re-validate coupon strictly via live server/Scalev endpoint (zero local fallback)
  useEffect(() => {
    if (!voucherAllowed) {
      setAppliedCoupon(null);
      autoCheckedCodeRef.current = null;
      return;
    }

    if (!serverConfig || appliedCoupon) return;

    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = (
      params.get('discount_code') ||
      params.get('voucher') ||
      landingVoucher?.code ||
      VOUCHER.code
    )
      .trim()
      .toUpperCase();

    if (codeFromUrl && autoCheckedCodeRef.current !== codeFromUrl) {
      autoCheckedCodeRef.current = codeFromUrl;
      setCouponInput(codeFromUrl);
      void validateCouponAgainstServer(codeFromUrl);
    }
  }, [voucherAllowed, serverConfig, appliedCoupon, landingVoucher, validateCouponAgainstServer]);

  const handleFieldChange = (field: keyof BuyerFormValues, value: string) => {
    setBuyerValues((prev) => ({ ...prev, [field]: value }));
    setBuyerErrors((prev) => ({ ...prev, [field]: undefined }));
    setSubmitError(null);
    // Reset idempotency key when buyer details change before a new submission
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const handleSelectPaymentMethod = (nextMethod: PaymentMethodId) => {
    setPaymentMethod(nextMethod);
    idempotencyKeyRef.current = createIdempotencyKey();
    const codeToRecheck = appliedCoupon?.code || autoCheckedCodeRef.current;
    if (voucherAllowed && codeToRecheck) {
      void validateCouponAgainstServer(codeToRecheck, nextMethod);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(null);
    setCouponError(null);
    autoCheckedCodeRef.current = null;
    onSyncLandingVoucher(null);
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const activeCoupon = voucherAllowed ? appliedCoupon : null;
  const discountAmount = activeCoupon ? activeCoupon.discountAmount : 0;
  const upsellPrice = UPSELL_CONFIG.enabled && upsellSelected ? UPSELL_CONFIG.price : 0;
  const grandTotal = Math.max(0, CHECKOUT_PRODUCT.normalPrice - discountAmount) + upsellPrice;

  const promoCountdown = formatCountdown(serverConfig?.promo?.endsAt ?? null, nowMs);

  const handleCheckoutSubmit = async () => {
    if (submittingLockRef.current || submitting || couponLoading) return;

    const errors = validateBuyerForm(buyerValues);
    setBuyerErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstErrorField = errors.name
        ? 'buyer-name'
        : errors.phone
          ? 'buyer-phone'
          : 'buyer-email';
      document.getElementById(firstErrorField)?.focus();
      return;
    }

    submittingLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    trackInitiateCheckout({
      contentName: CHECKOUT_PRODUCT.name,
      value: grandTotal,
      discountCode: activeCoupon?.code ?? null,
    });

    try {
      // Optional direct client-side hosted Scalev URL fallback if explicitly set
      if (
        serverConfig?.mode === 'unconfigured' &&
        PUBLIC_SCALEV_CHECKOUT_URL &&
        isSafeRedirectUrl(PUBLIC_SCALEV_CHECKOUT_URL)
      ) {
        const redirect = new URL(PUBLIC_SCALEV_CHECKOUT_URL);
        if (activeCoupon?.code) {
          redirect.searchParams.set('discount_code', activeCoupon.code);
        }
        redirect.searchParams.set('name', buyerValues.name.trim());
        redirect.searchParams.set('phone', buyerValues.phone.trim());
        redirect.searchParams.set('email', buyerValues.email.trim());
        redirect.searchParams.set('payment_method', paymentMethod);
        window.location.assign(redirect.toString());
        return;
      }

      const response = await fetch('/api/scalev/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: buyerValues.name.trim(),
          customerPhone: buyerValues.phone.trim(),
          customerEmail: buyerValues.email.trim(),
          paymentMethod,
          discountCode: activeCoupon?.code || undefined,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        orderId?: string;
        redirectUrl?: string;
        message?: string;
        missingEnvVars?: string[];
      } | null;

      if (!response.ok || !data?.ok || !data.redirectUrl) {
        setSubmitError({
          message:
            data?.message ||
            'Pesanan belum dapat diproses saat ini. Periksa kembali data lo lalu coba lagi.',
          missingEnvVars: data?.missingEnvVars,
        });
        return;
      }

      if (!isSafeRedirectUrl(data.redirectUrl)) {
        setSubmitError({
          message: 'Tautan pembayaran tidak valid (bukan HTTPS).',
        });
        return;
      }

      // Redirect strictly to official Scalev invoice / payment page
      window.location.assign(data.redirectUrl);
    } catch {
      setSubmitError({
        message: 'Terjadi gangguan jaringan saat menghubungi server pembayaran. Silakan coba lagi.',
      });
    } finally {
      submittingLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleReactivateClick = async () => {
    if (reactivatingVoucher) return;
    setReactivatingVoucher(true);
    setCouponError(null);
    setSubmitError(null);
    try {
      const result = await onReactivateVoucher();
      if (result.ok) {
        autoCheckedCodeRef.current = VOUCHER.code;
        idempotencyKeyRef.current = createIdempotencyKey();
      } else {
        setCouponError(result.message);
      }
    } finally {
      setReactivatingVoucher(false);
    }
  };

  return (
    <div className="checkout-page-enter min-h-screen bg-[#F7F5F2] text-[#191512]">
      {/* Countdown bar only shown when a voucher/server promo countdown is actually active */}
      {(Boolean(VOUCHER.code) || (promoCountdown && !promoCountdown.expired)) && (
        <div className="border-b border-white/10 bg-[#1E120A] px-4 py-2 text-white">
          <div className="mx-auto flex max-w-[528px] flex-wrap items-center justify-center gap-2.5 text-center text-xs font-semibold sm:px-0">
            {Boolean(VOUCHER.code) && landingTimer.isExpired ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-white/90 tabular-nums">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#FF8A4C]" />
                  <span>Waktu voucher 15 menit telah berakhir</span>
                </span>
                <button
                  type="button"
                  disabled={reactivatingVoucher}
                  onClick={handleReactivateClick}
                  className="btn-orange-gradient inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap text-[#17120E] disabled:opacity-75"
                >
                  {reactivatingVoucher && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>Klik disini buat dapet kodenya lagi</span>
                </button>
              </div>
            ) : promoCountdown && !promoCountdown.expired ? (
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#FF8A4C]" />
                <span>Batas harga promo</span>
                <strong className="font-extrabold tracking-wide text-[#FF8A4C]">
                  {promoCountdown.label}
                </strong>
              </span>
            ) : (
              <>
                <span className="text-[13px] font-semibold text-white/90">
                  {activeCoupon ? (
                    <>
                      Kode <strong className="font-extrabold text-[#FF8A4C]">{activeCoupon.code}</strong> aktif · Sisa waktu voucher
                    </>
                  ) : (
                    'Sisa waktu voucher halaman utama'
                  )}
                </span>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <div className="min-w-[42px] rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-center">
                    <div className="text-[13px] font-extrabold leading-none text-white">
                      {landingTimer.minutes}
                    </div>
                    <div className="mt-0.5 text-[8px] font-bold tracking-[0.12em] text-white/60 uppercase">
                      MENIT
                    </div>
                  </div>
                  <div className="min-w-[42px] rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-center">
                    <div className="text-[13px] font-extrabold leading-none text-white">
                      {landingTimer.seconds}
                    </div>
                    <div className="mt-0.5 text-[8px] font-bold tracking-[0.12em] text-white/60 uppercase">
                      DETIK
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <CheckoutHeader onGoHome={() => onNavigate('/')} />

      {/* Single centered 528px column across desktop and mobile */}
      <main className="mx-auto max-w-[528px] px-4 pt-6 pb-24 sm:px-0 sm:pt-8">
        {/* Step Progress Indicator */}
        <ol
          aria-label="Tahap checkout"
          className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold"
        >
          <li className="inline-flex shrink-0 items-center gap-1.5 text-[#191512]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#191512] text-[11px] font-extrabold text-white tabular-nums">
              1
            </span>
            <span>Data Pembeli</span>
          </li>
          <li className="inline-flex shrink-0 items-center gap-1.5 text-[#6E6760]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#191512]/15 bg-white text-[11px] font-bold text-[#6E6760] tabular-nums">
              2
            </span>
            <span>Metode Pembayaran</span>
          </li>
          <li className="inline-flex shrink-0 items-center gap-1.5 text-[#6E6760]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#191512]/15 bg-white text-[11px] font-bold text-[#6E6760] tabular-nums">
              3
            </span>
            <span>Selesaikan Pembayaran</span>
          </li>
        </ol>

        {/* Title & Back Link */}
        <div className="mb-5">
          <h1 className="text-[26px] font-extrabold leading-[1.16] tracking-[-0.025em] text-[#191512] sm:text-[30px]">
            Selesaikan Pesanan {CHECKOUT_PRODUCT.name}
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-bold text-[#D94E14] transition-colors hover:text-[#FF6B2B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Lihat kembali detail halaman utama</span>
          </button>
        </div>

        {/* Scalev unconfigured server banner (honest state, no fake payment) */}
        {configError && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p>{configError}</p>
          </div>
        )}

        <div className="space-y-4 sm:space-y-5">
          <CheckoutProductCard
            discountActive={Boolean(activeCoupon)}
            discountAmount={discountAmount}
          />

          <OrderSummaryCard
            couponInput={couponInput}
            onCouponInputChange={(val) => {
              setCouponInput(val);
              setCouponError(null);
            }}
            appliedCoupon={activeCoupon}
            couponError={couponError}
            couponSuccess={couponSuccess}
            couponLoading={couponLoading}
            onApplyCoupon={() => validateCouponAgainstServer(couponInput)}
            onQuickApplyDefaultCoupon={() => {
              setCouponInput(VOUCHER.code);
              void validateCouponAgainstServer(VOUCHER.code);
            }}
            onRemoveCoupon={handleRemoveCoupon}
            upsellSelected={upsellSelected}
            promoConfigured={Boolean(serverConfig?.promo?.configured)}
            promoSource={serverConfig?.promo?.source}
            couponLockedReason={couponLockedReason}
          />

          <BuyerForm
            values={buyerValues}
            errors={buyerErrors}
            onChange={handleFieldChange}
          />

          <UpsellOrderBump
            config={UPSELL_CONFIG}
            selected={upsellSelected}
            onToggle={(next) => {
              setUpsellSelected(next);
              idempotencyKeyRef.current = createIdempotencyKey();
            }}
          />

          <PaymentMethodSelector selected={paymentMethod} onSelect={handleSelectPaymentMethod} />

          {/* Error Banner when Scalev API is unconfigured or rejects request */}
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">Belum dapat melanjutkan ke pembayaran</p>
                  <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                    {submitError.message}
                  </p>
                  {submitError.missingEnvVars && submitError.missingEnvVars.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-red-200/80 bg-white/80 p-3 text-xs">
                      <p className="font-bold text-[#191512]">
                        Variabel environment server yang perlu diisi:
                      </p>
                      <ul className="mt-1 list-inside list-disc space-y-0.5 font-mono text-[11px] text-[#D94E14]">
                        {submitError.missingEnvVars.map((envVar) => (
                          <li key={envVar}>{envVar}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Main Payment Action Button Card */}
          <div className="rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6">
            <div className="mb-3.5 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#6E6760]">Total yang dibayar</span>
              <span className="text-[22px] font-extrabold text-[#191512] tabular-nums">
                {formatRupiahId(grandTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting || couponLoading}
              onClick={handleCheckoutSubmit}
              className="btn-orange-gradient group flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-4 text-center text-[15px] font-extrabold text-[#17120E] hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Memproses Pesanan...</span>
                </>
              ) : couponLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Memverifikasi Promo...</span>
                </>
              ) : (
                <>
                  <span>BAYAR &amp; AMBIL PRODUK RUANG ADS</span>
                  <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </>
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[#6E6760]">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
              Pesanan dibuat aman &amp; terenkripsi · Akses dikirim ke email setelah terverifikasi.
            </p>

            {/* Transparent configuration notice when server is still in unconfigured state */}
            {serverConfig?.mode === 'unconfigured' && !PUBLIC_SCALEV_CHECKOUT_URL && (
              <div className="mt-4 rounded-[10px] border border-[#191512]/10 bg-[#FAF8F5] p-3.5 text-xs leading-relaxed text-[#6E6760]">
                <strong className="text-[#191512]">Status Sistem Pembayaran:</strong> Endpoint backend siap menerima kredensial gateway pembayaran resmi. Saat ini kredensial belum dipasang pada environment server, jadi sistem tidak menampilkan QRIS atau rekening palsu.
              </div>
            )}
          </div>

          <CheckoutFaq />

          {/* Trust assurance footer strip */}
          <div className="rounded-xl border border-[#191512]/[0.1] bg-white px-4 py-3.5">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#6E6760]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <p>
                <strong className="text-[#191512]">Pembayaran Aman &amp; Terverifikasi:</strong>{' '}
                Produk digital dikirim ke email pembeli setelah sistem mengonfirmasi pembayaran berhasil.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#191512]/10 bg-white px-4 py-5 text-center text-xs text-[#6E6760]">
        © 2026 Ruang Ads · Pembayaran resmi &amp; terenkripsi · Hasil setiap bisnis dapat berbeda.
      </footer>

      {/* Floating Instagram DM Support */}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Butuh bantuan? DM Instagram @achmadyani1"
        className="fixed right-5 bottom-5 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-[#191512] px-4 text-xs font-bold text-white shadow-[0_12px_26px_-8px_rgba(25,21,18,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F2823] sm:text-sm"
      >
        <Instagram className="h-4 w-4 shrink-0 text-[#FF8A4C]" />
        <span className="whitespace-nowrap">Butuh bantuan? DM aja!</span>
      </a>
    </div>
  );
}
