import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { VoucherBanner } from './components/VoucherBanner';
import { HeroSection } from './components/HeroSection';
import { ProblemsSection } from './components/ProblemsSection';
import { SolutionFlowSection } from './components/SolutionFlowSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ModulesSection } from './components/ModulesSection';
import { PricingSection } from './components/PricingSection';
import { FaqSection } from './components/FaqSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { WhatsAppModal } from './components/WhatsAppModal';
import { CheckoutPage } from './components/checkout/CheckoutPage';
import { PaymentStatusPage } from './components/checkout/PaymentStatusPage';
import {
  CHECKOUT_PRODUCT,
  CHECKOUT_ROUTE,
  CHECKOUT_STATUS_ROUTE,
  type CouponSource,
  type VerifiedVoucher,
} from './config/checkout';
import { initMetaPixel, trackViewContent } from './utils/metaPixel';
import { VOUCHER } from './data/ruangAds';
import { useVoucherTimer } from './hooks/useVoucherTimer';

const VOUCHER_VERIFIED_KEY = 'ruang_ads_voucher_verified_session_v2';
const VOUCHER_DISMISSED_KEY = 'ruang_ads_voucher_dismissed_session_v1';

function readSessionVoucher(): VerifiedVoucher | null {
  try {
    window.localStorage.removeItem('ruang_ads_voucher_applied_v1');
    window.localStorage.removeItem('ruang_ads_voucher_applied_v2');
    window.sessionStorage.removeItem('ruang_ads_voucher_applied_session_v1');
    window.sessionStorage.removeItem('ruang_ads_voucher_verified_session_v1');
    const raw = window.sessionStorage.getItem(VOUCHER_VERIFIED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VerifiedVoucher>;
    if (
      typeof parsed.code === 'string' &&
      parsed.code.trim().length > 0 &&
      typeof parsed.discountAmount === 'number' &&
      Number.isFinite(parsed.discountAmount) &&
      parsed.discountAmount > 0 &&
      typeof parsed.totalAmount === 'number' &&
      Number.isFinite(parsed.totalAmount) &&
      (parsed.source === 'scalev_live' || parsed.source === 'env_config')
    ) {
      return {
        code: parsed.code.trim().toUpperCase(),
        discountAmount: parsed.discountAmount,
        totalAmount: parsed.totalAmount,
        source: parsed.source,
        message: typeof parsed.message === 'string' ? parsed.message : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const timer = useVoucherTimer();
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waInitialMessage, setWaInitialMessage] = useState<string | undefined>(undefined);
  const [appliedVoucher, setAppliedVoucher] = useState<VerifiedVoucher | null>(readSessionVoucher);
  const [routeTransitioning, setRouteTransitioning] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);
  const autoApplyAttemptedRef = useRef(false);
  const previousPathnameRef = useRef<string | null>(null);

  const voucherApplied = Boolean(appliedVoucher) && !timer.isExpired;

  // Initialize Meta Pixel once for the whole SPA, regardless of the entry route.
  useEffect(() => {
    initMetaPixel();
  }, []);

  // Send landing-page ViewContent once each time the SPA enters the homepage.
  useEffect(() => {
    const enteredHomepage = pathname === '/' && previousPathnameRef.current !== '/';
    previousPathnameRef.current = pathname;
    if (!enteredHomepage) return;

    trackViewContent({
      contentName: CHECKOUT_PRODUCT.name,
      value: voucherApplied && appliedVoucher
        ? Math.max(0, CHECKOUT_PRODUCT.normalPrice - appliedVoucher.discountAmount)
        : CHECKOUT_PRODUCT.normalPrice,
    });
  }, [pathname, voucherApplied, appliedVoucher]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const raf = window.requestAnimationFrame(() => {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pathname]);

  const navigateTo = useCallback((path: string) => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    setRouteTransitioning(true);
    transitionTimerRef.current = window.setTimeout(() => {
      if (window.location.pathname + window.location.search !== path) {
        window.history.pushState({}, '', path);
      }
      const nextPath = path.split('?')[0] || '/';
      setPathname(nextPath);
      setRouteTransitioning(false);
      transitionTimerRef.current = null;
    }, 150);
  }, []);

  useEffect(() => {
    try {
      if (appliedVoucher && !timer.isExpired) {
        window.sessionStorage.setItem(VOUCHER_VERIFIED_KEY, JSON.stringify(appliedVoucher));
      } else {
        window.sessionStorage.removeItem(VOUCHER_VERIFIED_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [appliedVoucher, timer.isExpired]);

  // Clear voucher state automatically if timer expires (kept defensive)
  useEffect(() => {
    if (timer.isExpired && appliedVoucher) {
      setAppliedVoucher(null);
    }
  }, [timer.isExpired, appliedVoucher]);

  const handleApplyVoucher = useCallback(
    async (
      rawCode: string,
      options?: { bypassExpiryCheck?: boolean },
    ): Promise<{ ok: boolean; message: string; source?: CouponSource }> => {
      if (timer.isExpired && !options?.bypassExpiryCheck) {
        setAppliedVoucher(null);
        return {
          ok: false,
          message: `Batas waktu 15 menit untuk voucher ${VOUCHER.code} telah berakhir.`,
        };
      }
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return {
          ok: false,
          message: `Masukkan kode voucher ${VOUCHER.code} terlebih dahulu.`,
        };
      }

      try {
        const response = await fetch('/api/checkout/validate-coupon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: normalized }),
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
          setAppliedVoucher(null);
          return {
            ok: false,
            source: data?.source,
            message:
              data?.message ||
              `Kode ${normalized} tidak valid atau belum aktif.`,
          };
        }

        const verified: VerifiedVoucher = {
          code: data.code.trim().toUpperCase(),
          discountAmount: Number(data.discountAmount) || 0,
          totalAmount: Number(data.totalAmount) || 0,
          source: data.source,
          message: data.message,
        };
        setAppliedVoucher(verified);
        try {
          window.sessionStorage.removeItem(VOUCHER_DISMISSED_KEY);
        } catch {
          // ignore
        }
        return {
          ok: true,
          source: verified.source,
          message:
            data.message || `Voucher ${verified.code} berhasil dipasang.`,
        };
      } catch {
        setAppliedVoucher(null);
        return {
          ok: false,
          message: 'Gagal terhubung ke server untuk memverifikasi kode promo.',
        };
      }
    },
    [timer.isExpired],
  );

  // Auto-apply default voucher only when a voucher campaign code is configured
  useEffect(() => {
    if (!VOUCHER.code || autoApplyAttemptedRef.current || timer.isExpired || appliedVoucher) return;
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(VOUCHER_DISMISSED_KEY) === '1';
    } catch {
      dismissed = false;
    }
    if (dismissed) return;
    autoApplyAttemptedRef.current = true;
    void handleApplyVoucher(VOUCHER.code);
  }, [timer.isExpired, appliedVoucher, handleApplyVoucher]);

  const handleRemoveVoucher = useCallback(() => {
    setAppliedVoucher(null);
    try {
      window.sessionStorage.setItem(VOUCHER_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const handleSyncLandingVoucher = useCallback((next: VerifiedVoucher | null) => {
    setAppliedVoucher(next);
    try {
      if (next) {
        window.sessionStorage.removeItem(VOUCHER_DISMISSED_KEY);
      } else {
        window.sessionStorage.setItem(VOUCHER_DISMISSED_KEY, '1');
      }
    } catch {
      // ignore
    }
  }, []);

  const handleReactivateVoucher = useCallback(async () => {
    if (!VOUCHER.code) {
      return { ok: false, message: 'Saat ini berlaku harga khusus Rp149.000 tanpa kode voucher.' };
    }
    try {
      window.sessionStorage.removeItem(VOUCHER_DISMISSED_KEY);
    } catch {
      // ignore
    }
    autoApplyAttemptedRef.current = true;
    timer.reactivate();
    return handleApplyVoucher(VOUCHER.code, { bypassExpiryCheck: true });
  }, [timer, handleApplyVoucher]);

  const handleGoToPricing = useCallback(() => {
    const el = document.getElementById('penawaran');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleGoToCheckout = useCallback(() => {
  const suffix = voucherApplied && appliedVoucher?.code
    ? `?discount_code=${encodeURIComponent(appliedVoucher.code)}`
    : '';
  window.location.assign(`https://ruang-ads.myscalev.com/checkout-form${suffix}`);
}, [voucherApplied, appliedVoucher]);

  const handleGetAccess = useCallback(() => {
    handleGoToPricing();
  }, [handleGoToPricing]);

  const handleOpenWhatsApp = useCallback((customMessage?: string) => {
    setWaInitialMessage(customMessage);
    setWaModalOpen(true);
  }, []);

  // Dedicated Payment Status Page (/checkout/status)
  if (pathname.startsWith(CHECKOUT_STATUS_ROUTE)) {
    return <PaymentStatusPage onNavigate={navigateTo} />;
  }

  // Dedicated Checkout Page (/checkout)
  if (pathname === CHECKOUT_ROUTE || pathname.startsWith(`${CHECKOUT_ROUTE}/`)) {
    return (
      <CheckoutPage
        onNavigate={navigateTo}
        landingTimer={timer}
        landingVoucherApplied={voucherApplied}
        landingVoucher={appliedVoucher}
        onSyncLandingVoucher={handleSyncLandingVoucher}
        onReactivateVoucher={handleReactivateVoucher}
      />
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#0A0A0A] text-[#F5F5F5] transition-opacity duration-150 ${
        routeTransitioning ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <VoucherBanner
        timer={timer}
        voucherApplied={voucherApplied}
        onApplyVoucher={() => handleApplyVoucher(VOUCHER.code)}
        onReactivateVoucher={handleReactivateVoucher}
        onGoToPricing={handleGoToPricing}
      />

      <main>
        <HeroSection
          voucherApplied={voucherApplied}
          verifiedVoucher={appliedVoucher}
          isTimerExpired={timer.isExpired}
          onGetAccess={handleGetAccess}
          onOpenWhatsApp={() => handleOpenWhatsApp()}
        />
        <ProblemsSection />
        <SolutionFlowSection />
        <ModulesSection />
        <PortfolioSection />
        <PricingSection
          timer={timer}
          voucherApplied={voucherApplied}
          verifiedVoucher={appliedVoucher}
          onApplyVoucher={handleApplyVoucher}
          onRemoveVoucher={handleRemoveVoucher}
          onGoToCheckout={handleGoToCheckout}
          onOpenWhatsApp={() => handleOpenWhatsApp()}
        />
        <FaqSection />
        <FinalCtaSection
          timer={timer}
          voucherApplied={voucherApplied}
          verifiedVoucher={appliedVoucher}
          onGetAccess={handleGoToCheckout}
          onOpenWhatsApp={() => handleOpenWhatsApp()}
        />
      </main>

      <Footer />

      <FloatingWhatsApp
        timer={timer}
        voucherApplied={voucherApplied}
        verifiedVoucher={appliedVoucher}
        onGetAccess={handleGoToCheckout}
        onOpenWhatsApp={() => handleOpenWhatsApp()}
      />

      <WhatsAppModal
        open={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        initialMessage={waInitialMessage}
      />
    </div>
  );
}
