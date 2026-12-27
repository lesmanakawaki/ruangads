import { META_PIXEL_ID } from '../config/checkout';

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
  }
}

const PURCHASED_ORDERS_KEY = 'ruang_ads_pixel_purchased_ids_v1';

let initialized = false;

export function initMetaPixel(): void {
  if (typeof window === 'undefined' || initialized || !META_PIXEL_ID) return;
  if (!/^\d{5,20}$/.test(META_PIXEL_ID)) return;

  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        fbq.queue?.push(args);
      }
    } as NonNullable<Window['fbq']>;

    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  window.fbq('init', META_PIXEL_ID);
  window.fbq('track', 'PageView');
  initialized = true;
}

export function trackViewContent(params: { contentName: string; value: number }): void {
  if (typeof window === 'undefined' || !META_PIXEL_ID) return;
  initMetaPixel();
  window.fbq?.('track', 'ViewContent', {
    content_name: params.contentName,
    content_type: 'product',
    currency: 'IDR',
    value: params.value,
  });
}

export function trackInitiateCheckout(params: {
  contentName: string;
  value: number;
  discountCode?: string | null;
}): void {
  if (typeof window === 'undefined' || !META_PIXEL_ID) return;
  initMetaPixel();
  window.fbq?.('track', 'InitiateCheckout', {
    content_name: params.contentName,
    content_type: 'product',
    currency: 'IDR',
    value: params.value,
    ...(params.discountCode ? { discount_code: params.discountCode } : {}),
  });
}

function getRecordedPurchaseIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PURCHASED_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecordedPurchaseId(orderId: string): void {
  try {
    const current = getRecordedPurchaseIds();
    if (current.includes(orderId)) return;
    const next = [...current.slice(-49), orderId];
    window.localStorage.setItem(PURCHASED_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Mencatat event Purchase HANYA setelah status pembayaran terverifikasi 'paid' oleh server/Scalev,
 * dilengkapi deduplikasi berbasis orderId dan Meta eventID agar tidak tercatat ganda.
 */
export function trackVerifiedPurchase(params: {
  orderId: string;
  value: number;
  contentName: string;
  isVerifiedPaid: boolean;
}): boolean {
  if (!params.isVerifiedPaid || !params.orderId) return false;
  if (typeof window === 'undefined' || !META_PIXEL_ID) return false;

  const alreadySent = getRecordedPurchaseIds().includes(params.orderId);
  if (alreadySent) return false;

  initMetaPixel();
  window.fbq?.(
    'track',
    'Purchase',
    {
      content_name: params.contentName,
      content_type: 'product',
      currency: 'IDR',
      value: params.value,
      order_id: params.orderId,
    },
    { eventID: params.orderId },
  );

  saveRecordedPurchaseId(params.orderId);
  return true;
}
