import { readRuntimeEnv, setRuntimeEnv } from './runtimeEnv.ts';
import {
  sendOrderWhatsAppNotification,
  type WhatsAppSendResult,
} from './whatsapp.ts';

export { setRuntimeEnv };

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled';
export type PaymentMethodKey = 'qris' | 'bank_transfer';

export interface ScalevOrderRecord {
  orderId: string;
  scalevOrderUuid?: string;
  publicOrderUrl?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethodKey;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  normalPrice: number;
  discountAmount: number;
  discountCode: string | null;
  totalAmount: number;
  digitalDeliveryConfirmed: boolean;
  whatsappNotification?: WhatsAppSendResult;
  createdAt: string;
  updatedAt: string;
  mode: 'scalev_api' | 'scalev_hosted';
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentMethod: PaymentMethodKey;
  discountCode?: string;
  idempotencyKey?: string;
}

const PRODUCT_NORMAL_PRICE = 149000;

// In-memory store for webhook-verified status updates and double-submit protection.
// Replace with a persistent database (e.g., PostgreSQL / Firestore) before scaling to multiple instances.
const orderStore = new Map<string, ScalevOrderRecord>();
const idempotencyMap = new Map<string, { orderId: string; expiresAt: number }>();
const sentWhatsAppOrderIds = new Set<string>();

function readEnv(name: string): string {
  return readRuntimeEnv(name);
}

export function normalizeScalevApiBaseUrl(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned) return 'https://api.scalev.com/v3';
  const withScheme = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : /^api\.scalev\.com(\/|$)/i.test(cleaned)
      ? `https://${cleaned}`
      : cleaned;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'https://api.scalev.com/v3';
    }
    const host = parsed.hostname.toLowerCase();
    // Scalev API v3 endpoints (/v3/discount-codes, /v3/orders, /v3/stores/{id}/public/...)
    // must always target /v3; older configs sometimes omit /v3 or specify /v2.
    if (host === 'api.scalev.com' || host.endsWith('.scalev.com')) {
      return `${parsed.origin}/v3`;
    }
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return 'https://api.scalev.com/v3';
  }
}

export function getScalevConfig() {
  const apiBaseUrl = normalizeScalevApiBaseUrl(readEnv('SCALEV_API_BASE_URL'));
  const apiKey = readEnv('SCALEV_API_KEY');
  const storefrontApiKey = readEnv('SCALEV_STOREFRONT_API_KEY');
  const storeUniqueId = readEnv('SCALEV_STORE_UNIQUE_ID');
  const variantUniqueId = readEnv('SCALEV_PRODUCT_VARIANT_UNIQUE_ID');
  const hostedCheckoutUrl = readEnv('SCALEV_CHECKOUT_URL');
  const webhookSecret = readEnv('SCALEV_WEBHOOK_SECRET');
  const qrisMethod = readEnv('SCALEV_PAYMENT_METHOD_QRIS') || 'qris';
  const bankTransferMethod =
    readEnv('SCALEV_PAYMENT_METHOD_BANK_TRANSFER') || 'bank_transfer';
  const productName = readEnv('SCALEV_PRODUCT_NAME');

  const promoCode = readEnv('SCALEV_PROMO_CODE').toUpperCase();
  const rawDiscount = Number(readEnv('SCALEV_PROMO_DISCOUNT_AMOUNT') || '0');
  const promoDiscountAmount =
    Number.isFinite(rawDiscount) && rawDiscount > 0 && rawDiscount < PRODUCT_NORMAL_PRICE
      ? Math.floor(rawDiscount)
      : 0;
  const promoEndsAtRaw = readEnv('SCALEV_PROMO_ENDS_AT');
  const promoEndsAt =
    promoEndsAtRaw && !Number.isNaN(Date.parse(promoEndsAtRaw)) ? promoEndsAtRaw : null;

  const hasApiIntegration = Boolean(apiKey && storeUniqueId && variantUniqueId);
  const hasHostedCheckout = Boolean(isSafeExternalUrl(hostedCheckoutUrl));

  return {
    apiBaseUrl,
    apiKey,
    storefrontApiKey,
    storeUniqueId,
    variantUniqueId,
    hostedCheckoutUrl,
    webhookSecret,
    qrisMethod,
    bankTransferMethod,
    productName,
    promoCode,
    promoDiscountAmount,
    promoEndsAt,
    hasApiIntegration,
    hasHostedCheckout,
  };
}

export function isSafeExternalUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getPublicCheckoutConfig() {
  const cfg = getScalevConfig();
  const promoActive =
    Boolean(cfg.promoCode && cfg.promoDiscountAmount > 0) &&
    (!cfg.promoEndsAt || Date.parse(cfg.promoEndsAt) > Date.now());

  const missingEnvVars: string[] = [];
  if (!cfg.hasApiIntegration && !cfg.hasHostedCheckout) {
    missingEnvVars.push(
      'SCALEV_API_KEY',
      'SCALEV_STORE_UNIQUE_ID',
      'SCALEV_PRODUCT_VARIANT_UNIQUE_ID',
    );
  }

  const promoSource = cfg.storeUniqueId
    ? ('scalev_live' as const)
    : cfg.promoCode && cfg.promoDiscountAmount > 0
      ? ('env_config' as const)
      : ('unconfigured' as const);

  return {
    mode: cfg.hasApiIntegration
      ? ('scalev_api' as const)
      : cfg.hasHostedCheckout
        ? ('scalev_hosted' as const)
        : ('unconfigured' as const),
    normalPrice: PRODUCT_NORMAL_PRICE,
    webhookConfigured: Boolean(cfg.webhookSecret),
    promo: {
      configured: promoSource !== 'unconfigured',
      source: promoSource,
      active: promoActive,
      discountAmount: promoActive ? cfg.promoDiscountAmount : 0,
      endsAt: cfg.promoEndsAt,
    },
    paymentMethods: ['qris', 'bank_transfer'] as PaymentMethodKey[],
    missingEnvVars,
  };
}

export function normalizeIndonesianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    if (digits.length < 10 || digits.length > 15) return null;
    return digits;
  }
  if (digits.startsWith('0')) {
    const converted = '62' + digits.slice(1);
    if (converted.length < 10 || converted.length > 15) return null;
    return converted;
  }
  if (digits.startsWith('8')) {
    const converted = '62' + digits;
    if (converted.length < 10 || converted.length > 15) return null;
    return converted;
  }
  return null;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string | null;
  discountAmount: number;
  totalAmount: number;
  source: 'scalev_live' | 'env_config' | 'unconfigured';
  message: string;
}

export function validateCouponCode(rawCode: string): CouponValidationResult {
  const cfg = getScalevConfig();
  const normalized = rawCode.trim().toUpperCase();

  if (!normalized) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: cfg.storeUniqueId ? 'scalev_live' : 'unconfigured',
      message: 'Masukkan kode promo terlebih dahulu.',
    };
  }

  if (!cfg.promoCode || cfg.promoDiscountAmount <= 0) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: 'unconfigured',
      message:
        'Layanan verifikasi promo belum diaktifkan pada server.',
    };
  }

  if (cfg.promoEndsAt && Date.parse(cfg.promoEndsAt) <= Date.now()) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: 'env_config',
      message: 'Periode kode promo sudah berakhir.',
    };
  }

  if (normalized !== cfg.promoCode) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: 'env_config',
      message: 'Kode promo tidak valid atau tidak ditemukan.',
    };
  }

  return {
    valid: true,
    code: cfg.promoCode,
    discountAmount: cfg.promoDiscountAmount,
    totalAmount: Math.max(0, PRODUCT_NORMAL_PRICE - cfg.promoDiscountAmount),
    source: 'env_config',
    message: `Kode ${cfg.promoCode} berhasil diterapkan.`,
  };
}

export interface ScalevDiscountCodeEntry {
  code?: string;
  is_enabled?: boolean;
  applied_to?: string;
  amount_type?: string;
  amount?: number | string | null;
  percentage?: number | string | null;
  is_max_amount?: boolean | null;
  max_amount?: number | string | null;
  is_usage_limit?: boolean | null;
  usage_limit?: number | string | null;
  current_usage?: number | string | null;
  is_expiry?: boolean | null;
  expiry_time?: string | null;
  is_limited_to_payment_methods?: boolean | null;
  payment_methods?: string[] | null;
  is_minimum_revenue?: boolean | null;
  minimum_revenue?: number | string | null;
}

export function extractScalevDiscountList(body: unknown): ScalevDiscountCodeEntry[] {
  if (Array.isArray(body)) return body as ScalevDiscountCodeEntry[];
  if (!body || typeof body !== 'object') return [];
  const obj = body as {
    data?: unknown;
    results?: unknown;
    items?: unknown;
  };
  if (Array.isArray(obj.data)) return obj.data as ScalevDiscountCodeEntry[];
  if (obj.data && typeof obj.data === 'object') {
    const nested = obj.data as { results?: unknown; items?: unknown };
    if (Array.isArray(nested.results)) return nested.results as ScalevDiscountCodeEntry[];
    if (Array.isArray(nested.items)) return nested.items as ScalevDiscountCodeEntry[];
  }
  if (Array.isArray(obj.results)) return obj.results as ScalevDiscountCodeEntry[];
  if (Array.isArray(obj.items)) return obj.items as ScalevDiscountCodeEntry[];
  return [];
}

function collectErrorStrings(value: unknown, out: string[], depth = 0): void {
  if (depth > 3 || out.length >= 6 || value == null) return;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectErrorStrings(item, out, depth + 1);
    }
    return;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message.trim()) {
      out.push(record.message.trim());
    }
    for (const [k, v] of Object.entries(record)) {
      if (k === 'message' || k === 'code' || k === 'status' || k === 'status_code' || k === 'success') {
        continue;
      }
      if (typeof v === 'string' && v.trim()) {
        out.push(`${k}: ${v.trim()}`);
      } else if (Array.isArray(v)) {
        const inner: string[] = [];
        collectErrorStrings(v, inner, depth + 1);
        if (inner.length > 0) {
          out.push(`${k}: ${inner.join(', ')}`);
        }
      } else if (v && typeof v === 'object') {
        collectErrorStrings(v, out, depth + 1);
      }
    }
  }
}

export function extractScalevErrorMessage(body: unknown, httpStatus: number): string {
  const fallback =
    'Pesanan belum dapat diproses saat ini. Silakan periksa kembali data lo lalu coba lagi.';

  if (typeof body === 'string') {
    const clean = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean) return clean.slice(0, 260);
    return httpStatus ? `${fallback} (HTTP ${httpStatus})` : fallback;
  }

  if (!body || typeof body !== 'object') {
    return httpStatus >= 400 ? `${fallback} (HTTP ${httpStatus})` : fallback;
  }

  const root = body as Record<string, unknown>;
  const data =
    root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;

  const directCandidates = [
    root.message,
    root.detail,
    typeof root.error === 'string' ? root.error : null,
    data?.message,
    data?.detail,
    typeof data?.error === 'string' ? data.error : null,
  ];

  const errorParts: string[] = [];
  if (root.errors != null) collectErrorStrings(root.errors, errorParts);
  if (root.error && typeof root.error === 'object') collectErrorStrings(root.error, errorParts);
  if (data?.errors != null) collectErrorStrings(data.errors, errorParts);
  if (root.non_field_errors != null) collectErrorStrings(root.non_field_errors, errorParts);

  const uniqueParts = Array.from(new Set(errorParts)).slice(0, 4);
  if (uniqueParts.length > 0) {
    const detailText = uniqueParts.join(' | ').slice(0, 280);
    const headline = directCandidates.find(
      (c): c is string => typeof c === 'string' && c.trim().length > 0,
    );
    if (headline && !detailText.toLowerCase().includes(headline.trim().toLowerCase())) {
      return `${headline.trim()} (${detailText})`.slice(0, 320);
    }
    return detailText;
  }

  const headline = directCandidates.find(
    (c): c is string => typeof c === 'string' && c.trim().length > 0,
  );
  if (headline) return headline.trim().slice(0, 280);

  if (typeof root.error_code === 'string' && root.error_code.trim()) {
    return `${fallback} (${root.error_code.trim()}${httpStatus ? ` · HTTP ${httpStatus}` : ''})`;
  }

  if (typeof root.status === 'string' && root.status.trim() && root.status.toLowerCase() !== 'error') {
    return `${fallback} (${root.status.trim()}${httpStatus ? ` · HTTP ${httpStatus}` : ''})`;
  }

  return httpStatus >= 400 ? `${fallback} (HTTP ${httpStatus})` : fallback;
}

export function evaluateDiscountCodeEntry(
  match: ScalevDiscountCodeEntry,
  normalizedCode: string,
  options: {
    basePrice?: number;
    paymentMethod?: PaymentMethodKey;
    qrisMethod?: string;
    bankTransferMethod?: string;
    nowMs?: number;
  } = {},
): CouponValidationResult {
  const basePrice = options.basePrice ?? PRODUCT_NORMAL_PRICE;
  const nowMs = options.nowMs ?? Date.now();
  const qrisMethod = (options.qrisMethod || 'qris').toLowerCase();
  const bankTransferMethod = (options.bankTransferMethod || 'bank_transfer').toLowerCase();

  if (match.is_enabled === false) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: basePrice,
      source: 'scalev_live',
      message: `Kode ${normalizedCode} sedang dinonaktifkan.`,
    };
  }

  if (match.is_expiry && match.expiry_time) {
    const expMs = Date.parse(match.expiry_time);
    if (!Number.isNaN(expMs) && expMs <= nowMs) {
      return {
        valid: false,
        code: null,
        discountAmount: 0,
        totalAmount: basePrice,
        source: 'scalev_live',
        message: `Kode ${normalizedCode} sudah kedaluwarsa.`,
      };
    }
  }

  if (
    match.is_usage_limit &&
    Number(match.usage_limit || 0) > 0 &&
    Number(match.current_usage || 0) >= Number(match.usage_limit || 0)
  ) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: basePrice,
      source: 'scalev_live',
      message: `Kuota pemakaian kode ${normalizedCode} sudah habis.`,
    };
  }

  if (
    match.is_minimum_revenue &&
    Number(match.minimum_revenue || 0) > basePrice
  ) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: basePrice,
      source: 'scalev_live',
      message: `Kode ${normalizedCode} memerlukan minimum transaksi Rp${Math.floor(
        Number(match.minimum_revenue),
      ).toLocaleString('id-ID')}.`,
    };
  }

  if (
    match.is_limited_to_payment_methods &&
    Array.isArray(match.payment_methods) &&
    match.payment_methods.length > 0 &&
    options.paymentMethod
  ) {
    const allowedMethods = match.payment_methods.map((m) => m.trim().toLowerCase());
    const isEligibleForMethod =
      options.paymentMethod === 'qris'
        ? allowedMethods.includes(qrisMethod) || allowedMethods.includes('qris')
        : allowedMethods.includes(bankTransferMethod) ||
          allowedMethods.includes('bank_transfer') ||
          allowedMethods.includes('payment_link') ||
          allowedMethods.some((m) => m.startsWith('va_'));

    if (!isEligibleForMethod) {
      return {
        valid: false,
        code: null,
        discountAmount: 0,
        totalAmount: basePrice,
        source: 'scalev_live',
        message: `Kode ${normalizedCode} tidak berlaku untuk metode pembayaran ${
          options.paymentMethod === 'qris' ? 'QRIS' : 'Transfer Bank'
        }.`,
      };
    }
  }

  let resolvedDiscount = 0;
  if (match.amount_type === 'percentage' && Number(match.percentage) > 0) {
    resolvedDiscount = Math.floor((basePrice * Number(match.percentage)) / 100);
    if (match.is_max_amount && Number(match.max_amount) > 0) {
      resolvedDiscount = Math.min(resolvedDiscount, Math.floor(Number(match.max_amount)));
    }
  } else {
    resolvedDiscount = Math.floor(Number(match.amount) || 0);
  }
  resolvedDiscount = Math.max(0, Math.min(basePrice, resolvedDiscount));
  const resolvedTotal = Math.max(0, basePrice - resolvedDiscount);

  return {
    valid: true,
    code: normalizedCode,
    discountAmount: resolvedDiscount,
    totalAmount: resolvedTotal,
    source: 'scalev_live',
    message: `Kode ${normalizedCode} terverifikasi aktif.`,
  };
}

/**
 * Validasi kode diskon langsung ke endpoint resmi Scalev API v3:
 * 1. GET  /v3/discount-codes?search={CODE} (business API key)
 * 2. POST /v3/stores/{store_unique_id}/public/discount-codes/check (storefront key / fallback)
 *    serta hitung ulang total lewat POST /v3/stores/{store_unique_id}/public/checkout/summary bila tersedia.
 * 3. Fallback ke konfigurasi promo server (env_config) hanya bila store belum dikonfigurasi.
 */
export async function validateCouponWithScalev(
  rawCode: string,
  paymentMethod?: PaymentMethodKey,
): Promise<CouponValidationResult> {
  const cfg = getScalevConfig();
  const normalized = rawCode.trim().toUpperCase();

  if (!normalized) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: cfg.storeUniqueId ? 'scalev_live' : 'unconfigured',
      message: 'Masukkan kode promo terlebih dahulu.',
    };
  }

  if (cfg.promoEndsAt && Date.parse(cfg.promoEndsAt) <= Date.now()) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      totalAmount: PRODUCT_NORMAL_PRICE,
      source: cfg.storeUniqueId ? 'scalev_live' : 'env_config',
      message: 'Periode kode promo sudah berakhir.',
    };
  }

  const isStorefrontKey = cfg.apiKey.startsWith('sfpk_');
  let primaryErrorResult: CouponValidationResult | null = null;
  let primaryCheckedSuccessfully = false;

  // 1. Primary validation against official Scalev API v3 GET /discount-codes?search={CODE}
  //    (skipped for sfpk_ storefront publishable keys, which target /public/discount-codes/check)
  if (cfg.apiKey && !isStorefrontKey) {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${cfg.apiKey}`,
        Accept: 'application/json',
      };

      const listRes = await fetch(
        `${cfg.apiBaseUrl}/discount-codes?search=${encodeURIComponent(normalized)}`,
        {
          method: 'GET',
          headers,
          signal: AbortSignal.timeout(10000),
        },
      );

      const listBody = (await listRes.json().catch(() => null)) as {
        data?: unknown;
        results?: unknown;
        items?: unknown;
        message?: string;
        error?: string;
      } | null;

      if (listRes.ok) {
        primaryCheckedSuccessfully = true;
        const items = extractScalevDiscountList(listBody);
        const match = items.find(
          (entry) => (entry.code || '').trim().toUpperCase() === normalized,
        );

        if (match) {
          return evaluateDiscountCodeEntry(match, normalized, {
            basePrice: PRODUCT_NORMAL_PRICE,
            paymentMethod,
            qrisMethod: cfg.qrisMethod,
            bankTransferMethod: cfg.bankTransferMethod,
          });
        }

        // Keep explicit not-found error; if storeUniqueId is set we still verify via public check below
        primaryErrorResult = {
          valid: false,
          code: null,
          discountAmount: 0,
          totalAmount: PRODUCT_NORMAL_PRICE,
          source: 'scalev_live',
          message: `Kode ${normalized} tidak ditemukan atau tidak aktif.`,
        };
      } else {
        // Record error and allow fallback to the official public storefront check endpoint
        // when the key lacks business discount-code scope or the route returns 401/403/404/405.
        primaryErrorResult = {
          valid: false,
          code: null,
          discountAmount: 0,
          totalAmount: PRODUCT_NORMAL_PRICE,
          source: 'scalev_live',
          message:
            listBody?.message ||
            listBody?.error ||
            `Gagal memverifikasi kode ${normalized} (HTTP ${listRes.status}).`,
        };
      }
    } catch {
      primaryErrorResult = {
        valid: false,
        code: null,
        discountAmount: 0,
        totalAmount: PRODUCT_NORMAL_PRICE,
        source: 'scalev_live',
        message:
          'Tidak dapat terhubung ke server untuk memverifikasi kode promo saat ini.',
      };
    }
  }

  // 2. Official Scalev v3 public storefront endpoint:
  //    POST /v3/stores/{store_unique_id}/public/discount-codes/check
  if (cfg.storeUniqueId) {
    const scalevPaymentMethod =
      paymentMethod === 'bank_transfer'
        ? cfg.bankTransferMethod
        : paymentMethod === 'qris'
          ? cfg.qrisMethod
          : undefined;

    const contextPayload: Record<string, unknown> = {
      code: normalized,
      net_product_price: PRODUCT_NORMAL_PRICE,
      gross_revenue: PRODUCT_NORMAL_PRICE,
      ...(scalevPaymentMethod ? { payment_method: scalevPaymentMethod } : {}),
      ...(cfg.variantUniqueId
        ? {
            items: [
              {
                variant_unique_id: cfg.variantUniqueId,
                quantity: 1,
              },
            ],
          }
        : {}),
    };

    try {
      // Never send a private business secret key in storefront headers.
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(isStorefrontKey ? { 'X-Scalev-Storefront-Api-Key': cfg.apiKey } : {}),
      };

      const checkRes = await fetch(
        `${cfg.apiBaseUrl}/stores/${encodeURIComponent(cfg.storeUniqueId)}/public/discount-codes/check`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(contextPayload),
          signal: AbortSignal.timeout(10000),
        },
      );

      const checkBody = (await checkRes.json().catch(() => null)) as {
        is_eligible?: boolean;
        message?: string;
        reason?: string;
        error?: string;
        discount_amount?: number;
        amount?: number;
        product_discount?: number;
        data?: {
          is_eligible?: boolean;
          discount_amount?: number;
          amount?: number;
          product_discount?: number;
          message?: string;
          reason?: string;
        };
      } | null;

      if (!checkRes.ok) {
        // If primary business endpoint already returned a definitive not-found, prefer its clearer message.
        if (primaryCheckedSuccessfully && primaryErrorResult) {
          return primaryErrorResult;
        }
        return {
          valid: false,
          code: null,
          discountAmount: 0,
          totalAmount: PRODUCT_NORMAL_PRICE,
          source: 'scalev_live',
          message:
            checkBody?.message ||
            checkBody?.data?.message ||
            checkBody?.error ||
            primaryErrorResult?.message ||
            `Gagal memeriksa kode ${normalized} (HTTP ${checkRes.status}).`,
        };
      }

      const payload = checkBody?.data ?? checkBody;
      const isEligible = Boolean(payload?.is_eligible);

      if (!isEligible) {
        return {
          valid: false,
          code: null,
          discountAmount: 0,
          totalAmount: PRODUCT_NORMAL_PRICE,
          source: 'scalev_live',
          message:
            payload?.reason ||
            payload?.message ||
            `Kode ${normalized} tidak aktif atau sudah kedaluwarsa.`,
        };
      }

      let resolvedDiscount =
        Number(
          payload?.discount_amount ??
            payload?.product_discount ??
            payload?.amount ??
            0,
        ) || 0;
      let resolvedTotal = Math.max(0, PRODUCT_NORMAL_PRICE - resolvedDiscount);

      // Recompute official checkout summary from Scalev if variant ID is configured
      if (cfg.variantUniqueId) {
        try {
          const summaryRes = await fetch(
            `${cfg.apiBaseUrl}/stores/${encodeURIComponent(cfg.storeUniqueId)}/public/checkout/summary`,
            {
              method: 'POST',
              headers,
              body: JSON.stringify({
                discount_code: normalized,
                items: [
                  {
                    variant_unique_id: cfg.variantUniqueId,
                    quantity: 1,
                  },
                ],
                ...(scalevPaymentMethod ? { payment_method: scalevPaymentMethod } : {}),
              }),
              signal: AbortSignal.timeout(10000),
            },
          );
          if (summaryRes.ok) {
            const summaryBody = (await summaryRes.json().catch(() => null)) as {
              data?: {
                discount_amount?: number;
                total_discount?: number;
                grand_total?: number;
                total?: number;
                gross_revenue?: number;
              };
            } | null;
            const summary = summaryBody?.data;
            if (summary) {
              const sDiscount = Number(summary.discount_amount ?? summary.total_discount ?? 0);
              const sTotal = Number(summary.grand_total ?? summary.total ?? 0);
              if (Number.isFinite(sDiscount) && sDiscount > 0) {
                resolvedDiscount = Math.floor(sDiscount);
              }
              if (Number.isFinite(sTotal) && sTotal >= 0) {
                resolvedTotal = Math.floor(sTotal);
              } else {
                resolvedTotal = Math.max(0, PRODUCT_NORMAL_PRICE - resolvedDiscount);
              }
            }
          }
        } catch {
          // Keep verified discount amount from discount-codes/check if summary call fails transiently
        }
      }

      if (resolvedDiscount <= 0 && cfg.promoDiscountAmount > 0 && normalized === cfg.promoCode) {
        resolvedDiscount = cfg.promoDiscountAmount;
        resolvedTotal = Math.max(0, PRODUCT_NORMAL_PRICE - resolvedDiscount);
      }

      return {
        valid: true,
        code: normalized,
        discountAmount: resolvedDiscount,
        totalAmount: resolvedTotal,
        source: 'scalev_live',
        message: `Kode ${normalized} terverifikasi aktif.`,
      };
    } catch {
      if (primaryErrorResult) return primaryErrorResult;
      return {
        valid: false,
        code: null,
        discountAmount: 0,
        totalAmount: PRODUCT_NORMAL_PRICE,
        source: 'scalev_live',
        message:
          'Tidak dapat terhubung ke server untuk memverifikasi kode promo saat ini.',
      };
    }
  }

  if (primaryErrorResult) {
    return primaryErrorResult;
  }

  // Fallback only when Scalev store ID and API key aren't configured yet
  return validateCouponCode(normalized);
}

function mapScalevStatus(rawStatus?: string | null): OrderStatus {
  const s = (rawStatus || '').trim().toLowerCase();
  if (['paid', 'settled', 'completed', 'success'].includes(s)) return 'paid';
  if (['expired'].includes(s)) return 'expired';
  if (['cancelled', 'canceled', 'void'].includes(s)) return 'cancelled';
  if (['failed', 'error', 'rejected'].includes(s)) return 'failed';
  return 'pending';
}

function cleanupExpiredIdempotency() {
  const now = Date.now();
  for (const [key, entry] of idempotencyMap.entries()) {
    if (entry.expiresAt <= now) {
      idempotencyMap.delete(key);
    }
  }
}

interface StorefrontCheckoutMeta {
  storefrontKey: string;
  numericStoreId: number | null;
  numericVariantId: number;
  expiresAt: number;
}

const storefrontMetaCache = new Map<string, StorefrontCheckoutMeta>();

export function clearStorefrontMetaCache(): void {
  storefrontMetaCache.clear();
}

function extractArrayData(body: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(body)) {
    return body.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }
  if (!body || typeof body !== 'object') return [];
  const root = body as Record<string, unknown>;
  if (Array.isArray(root.data)) {
    return root.data.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }
  if (root.data && typeof root.data === 'object') {
    const nested = root.data as Record<string, unknown>;
    if (Array.isArray(nested.results)) {
      return nested.results.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    }
    if (Array.isArray(nested.items)) {
      return nested.items.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    }
  }
  if (Array.isArray(root.results)) {
    return root.results.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }
  return [];
}

async function resolveStorefrontCheckoutMeta(
  cfg: ReturnType<typeof getScalevConfig>,
): Promise<
  | { ok: true; storefrontKey: string; numericVariantId: number }
  | { ok: false; code: string; message: string }
> {
  const cacheKey = `${cfg.apiBaseUrl}|${cfg.storeUniqueId}|${cfg.variantUniqueId}`;
  const cached = storefrontMetaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ok: true,
      storefrontKey: cached.storefrontKey,
      numericVariantId: cached.numericVariantId,
    };
  }

  const isBusinessKey = Boolean(cfg.apiKey && !cfg.apiKey.startsWith('sfpk_'));
  const authHeaders: Record<string, string> = {
    Authorization: `Bearer ${cfg.apiKey}`,
    Accept: 'application/json',
  };

  let numericStoreId: number | null = null;
  let storefrontKey = cfg.storefrontApiKey || (cfg.apiKey.startsWith('sfpk_') ? cfg.apiKey : '');
  let numericVariantId: number | null = null;
  const diagParts: string[] = [];

  // 1. Resolve numeric store ID from GET /v3/stores/simplified (business key required)
  if (isBusinessKey) {
    try {
      const storeRes = await fetch(`${cfg.apiBaseUrl}/stores/simplified?page_size=100`, {
        method: 'GET',
        headers: authHeaders,
        signal: AbortSignal.timeout(10000),
      });
      if (storeRes.ok) {
        const storeBody = await storeRes.json().catch(() => null);
        const stores = extractArrayData(storeBody);
        const target = stores.find(
          (s) => String(s.unique_id || '') === cfg.storeUniqueId || String(s.id || '') === cfg.storeUniqueId,
        );
        const parsedId = Number(target?.id);
        if (Number.isInteger(parsedId) && parsedId > 0) {
          numericStoreId = parsedId;
          diagParts.push(`store=ok(${parsedId})`);
        } else {
          diagParts.push(`store=miss(count:${stores.length})`);
        }
      } else {
        diagParts.push(`store=http${storeRes.status}`);
      }
    } catch {
      diagParts.push('store=err');
    }
  }

  const storePathId = numericStoreId ? String(numericStoreId) : encodeURIComponent(cfg.storeUniqueId);

  // 2. Resolve active sfpk_ storefront key if not explicitly configured in env
  if (!storefrontKey && isBusinessKey) {
    try {
      const keyRes = await fetch(`${cfg.apiBaseUrl}/stores/${storePathId}/public-api-keys`, {
        method: 'GET',
        headers: authHeaders,
        signal: AbortSignal.timeout(10000),
      });
      if (keyRes.ok) {
        const keyBody = await keyRes.json().catch(() => null);
        const keys = extractArrayData(keyBody);
        const activeKey = keys.find(
          (k) =>
            k.status === 'active' &&
            typeof k.token === 'string' &&
            k.token.trim().startsWith('sfpk_'),
        );
        if (activeKey && typeof activeKey.token === 'string') {
          storefrontKey = activeKey.token.trim();
          diagParts.push(`key=ok`);
        } else {
          diagParts.push(`key=empty(count:${keys.length})`);
          // Try creating a storefront public API key if store:update is granted
          const createKeyRes = await fetch(`${cfg.apiBaseUrl}/stores/${storePathId}/public-api-keys`, {
            method: 'POST',
            headers: authHeaders,
            signal: AbortSignal.timeout(10000),
          });
          if (createKeyRes.ok) {
            const createdBody = (await createKeyRes.json().catch(() => null)) as {
              token?: string;
              data?: { token?: string };
            } | null;
            const createdToken = createdBody?.data?.token || createdBody?.token || '';
            if (createdToken.trim().startsWith('sfpk_')) {
              storefrontKey = createdToken.trim();
              diagParts.push('keyCreate=ok');
            }
          } else {
            diagParts.push(`keyCreate=http${createKeyRes.status}`);
          }
        }
      } else {
        const errBody = await keyRes.json().catch(() => null);
        diagParts.push(`key=http${keyRes.status}`);
        console.warn(
          `[Scalev] GET /stores/${storePathId}/public-api-keys failed (HTTP ${keyRes.status}): ${extractScalevErrorMessage(
            errBody,
            keyRes.status,
          )}`,
        );
      }
    } catch {
      diagParts.push('key=err');
    }
  } else if (storefrontKey) {
    diagParts.push('key=env');
  }

  const matchVariantId = (products: Array<Record<string, unknown>>): number | null => {
    for (const product of products) {
      const variants = Array.isArray(product.variants) ? product.variants : [];
      for (const rawVariant of variants) {
        if (!rawVariant || typeof rawVariant !== 'object') continue;
        const variant = rawVariant as Record<string, unknown>;
        if (
          String(variant.unique_id || '') === cfg.variantUniqueId ||
          String(variant.uuid || '') === cfg.variantUniqueId ||
          String(variant.id || '') === cfg.variantUniqueId
        ) {
          const vId = Number(variant.id);
          if (Number.isInteger(vId) && vId > 0) {
            return vId;
          }
        }
      }
    }
    return null;
  };

  if (/^\d+$/.test(cfg.variantUniqueId)) {
    numericVariantId = Number(cfg.variantUniqueId);
    diagParts.push(`var=direct(${numericVariantId})`);
  }

  // 3. Resolve numeric variant_id for Storefront Checkout items[]
  if (isBusinessKey && numericVariantId == null) {
    let cursor: string | null = null;
    let totalStoreProds = 0;
    for (let page = 0; page < 5 && numericVariantId == null; page++) {
      try {
        const query = cursor ? `?cursor=${encodeURIComponent(cursor)}&page_size=50` : '?page_size=50';
        const prodRes = await fetch(`${cfg.apiBaseUrl}/stores/${storePathId}/products${query}`, {
          method: 'GET',
          headers: authHeaders,
          signal: AbortSignal.timeout(10000),
        });
        if (!prodRes.ok) {
          diagParts.push(`prod=http${prodRes.status}`);
          break;
        }
        const prodBody = (await prodRes.json().catch(() => null)) as Record<string, unknown> | null;
        const products = extractArrayData(prodBody);
        totalStoreProds += products.length;
        numericVariantId = matchVariantId(products);
        const nextCursor = prodBody?.has_next && typeof prodBody.next_cursor === 'string'
          ? prodBody.next_cursor
          : null;
        if (!nextCursor) break;
        cursor = nextCursor;
      } catch {
        diagParts.push('prod=err');
        break;
      }
    }
    diagParts.push(`storeProds=${totalStoreProds}`);

    if (numericVariantId == null) {
      let simpCursor: string | null = null;
      let totalSimpProds = 0;
      for (let page = 0; page < 5 && numericVariantId == null; page++) {
        try {
          const query = simpCursor ? `?cursor=${encodeURIComponent(simpCursor)}&page_size=50` : '?page_size=50';
          const simpRes = await fetch(`${cfg.apiBaseUrl}/products/simplified${query}`, {
            method: 'GET',
            headers: authHeaders,
            signal: AbortSignal.timeout(10000),
          });
          if (!simpRes.ok) {
            diagParts.push(`prodSimp=http${simpRes.status}`);
            break;
          }
          const simpBody = (await simpRes.json().catch(() => null)) as Record<string, unknown> | null;
          const products = extractArrayData(simpBody);
          totalSimpProds += products.length;
          numericVariantId = matchVariantId(products);
          const nextCursor = simpBody?.has_next && typeof simpBody.next_cursor === 'string'
            ? simpBody.next_cursor
            : null;
          if (!nextCursor) break;
          simpCursor = nextCursor;
        } catch {
          diagParts.push('prodSimp=err');
          break;
        }
      }
      diagParts.push(`simpProds=${totalSimpProds}`);
    }
    diagParts.push(numericVariantId ? `var=ok(${numericVariantId})` : 'var=miss');
  }

  // Fallback: if storefrontKey is known, resolve numeric variant_id from public storefront items + product details
  if (storefrontKey && numericVariantId == null) {
    try {
      const pubHeaders = {
        'X-Scalev-Storefront-Api-Key': storefrontKey,
        Accept: 'application/json',
      };
      const pubRes = await fetch(
        `${cfg.apiBaseUrl}/stores/${encodeURIComponent(cfg.storeUniqueId)}/public/items?page_size=50`,
        {
          method: 'GET',
          headers: pubHeaders,
          signal: AbortSignal.timeout(10000),
        },
      );
      if (pubRes.ok) {
        const pubBody = await pubRes.json().catch(() => null);
        const items = extractArrayData(pubBody);
        diagParts.push(`pubItems=${items.length}`);
        numericVariantId = matchVariantId(items);
        if (numericVariantId == null) {
          for (const item of items.slice(0, 15)) {
            const slug = typeof item.slug === 'string' ? item.slug : '';
            if (!slug || item.entity_type === 'bundle_price_option') continue;
            const detailRes = await fetch(
              `${cfg.apiBaseUrl}/stores/${encodeURIComponent(cfg.storeUniqueId)}/public/products/${encodeURIComponent(slug)}`,
              {
                method: 'GET',
                headers: pubHeaders,
                signal: AbortSignal.timeout(10000),
              },
            );
            if (!detailRes.ok) continue;
            const detailBody = (await detailRes.json().catch(() => null)) as Record<string, unknown> | null;
            const productObj =
              detailBody?.data && typeof detailBody.data === 'object'
                ? (detailBody.data as Record<string, unknown>)
                : detailBody;
            if (productObj) {
              numericVariantId = matchVariantId([productObj]);
              if (numericVariantId == null && items.length === 1) {
                const vars = Array.isArray(productObj.variants) ? productObj.variants : [];
                if (vars.length === 1 && vars[0] && typeof vars[0] === 'object') {
                  const vId = Number((vars[0] as Record<string, unknown>).id);
                  if (Number.isInteger(vId) && vId > 0) numericVariantId = vId;
                }
              }
            }
            if (numericVariantId != null) break;
          }
        }
        if (numericVariantId) diagParts.push(`pubVar=ok(${numericVariantId})`);
      } else {
        diagParts.push(`pubVar=http${pubRes.status}`);
      }
    } catch {
      diagParts.push('pubVar=err');
    }
  }

  const diagSummary = diagParts.join(', ');
  if (!storefrontKey || !numericVariantId) {
    console.warn(`[Scalev] resolveStorefrontCheckoutMeta failed: ${diagSummary}`);
  }

  if (!storefrontKey) {
    return {
      ok: false,
      code: 'SCALEV_STOREFRONT_KEY_MISSING',
      message:
        'Kunci Storefront API (sfpk_) belum tersedia untuk membuat tagihan pembayaran langsung. Pastikan SCALEV_STOREFRONT_API_KEY aktif di pengaturan toko Scalev.',
    };
  }

  if (!numericVariantId) {
    return {
      ok: false,
      code: 'SCALEV_VARIANT_ID_NOT_FOUND',
      message:
        'ID varian produk belum ditemukan di toko Scalev. Periksa pengaturan produk dan SCALEV_PRODUCT_VARIANT_UNIQUE_ID.',
    };
  }

  storefrontMetaCache.set(cacheKey, {
    storefrontKey,
    numericStoreId,
    numericVariantId,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });

  return { ok: true, storefrontKey, numericVariantId };
}

export function buildHostedCheckoutUrl(
  baseUrl: string,
  input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    paymentMethod: PaymentMethodKey;
    discountCode: string | null;
  },
): string | null {
  if (!isSafeExternalUrl(baseUrl)) return null;
  const url = new URL(baseUrl);
  if (input.discountCode) {
    url.searchParams.set('discount_code', input.discountCode);
  }
  url.searchParams.set('name', input.customerName);
  url.searchParams.set('phone', input.customerPhone);
  url.searchParams.set('email', input.customerEmail);
  url.searchParams.set('payment_method', input.paymentMethod);
  return url.toString();
}

export async function createScalevOrder(input: CreateOrderInput): Promise<
  | {
      ok: true;
      mode: 'scalev_api' | 'scalev_hosted';
      orderId: string;
      status: OrderStatus;
      redirectUrl: string;
      normalPrice: number;
      discountAmount: number;
      totalAmount: number;
      discountCode: string | null;
      whatsappNotification: WhatsAppSendResult;
    }
  | {
      ok: false;
      httpStatus: number;
      code: string;
      message: string;
      missingEnvVars?: string[];
    }
> {
  cleanupExpiredIdempotency();

  const cfg = getScalevConfig();

  // Server-side validation
  const customerName = input.customerName.trim();
  const customerEmail = input.customerEmail.trim().toLowerCase();
  const normalizedPhone = normalizeIndonesianPhone(input.customerPhone);

  if (customerName.length < 2 || customerName.length > 120) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_NAME',
      message: 'Nama lengkap wajib diisi (minimal 2 karakter).',
    };
  }
  if (!normalizedPhone) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_PHONE',
      message: 'Nomor WhatsApp Indonesia tidak valid.',
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerEmail.length > 180) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_EMAIL',
      message: 'Format alamat email tidak valid.',
    };
  }
  if (input.paymentMethod !== 'qris' && input.paymentMethod !== 'bank_transfer') {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_PAYMENT_METHOD',
      message: 'Metode pembayaran harus QRIS atau Transfer Bank.',
    };
  }

  // Server-authoritative discount computation directly verified with Scalev
  let appliedDiscountCode: string | null = null;
  let discountAmount = 0;
  let totalAmount = PRODUCT_NORMAL_PRICE;
  if (input.discountCode && input.discountCode.trim()) {
    const couponCheck = await validateCouponWithScalev(
      input.discountCode,
      input.paymentMethod,
    );
    if (!couponCheck.valid) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_COUPON',
        message: couponCheck.message,
      };
    }
    appliedDiscountCode = couponCheck.code;
    discountAmount = couponCheck.discountAmount;
    totalAmount = couponCheck.totalAmount;
  }

  // Double-submission protection via idempotency key
  const idempotencyKey = (input.idempotencyKey || '').trim().slice(0, 100);
  if (idempotencyKey && idempotencyMap.has(idempotencyKey)) {
    const existingEntry = idempotencyMap.get(idempotencyKey)!;
    const existingOrder = orderStore.get(existingEntry.orderId);
    if (existingOrder && existingOrder.publicOrderUrl) {
      return {
        ok: true,
        mode: existingOrder.mode,
        orderId: existingOrder.orderId,
        status: existingOrder.status,
        redirectUrl: existingOrder.publicOrderUrl,
        normalPrice: existingOrder.normalPrice,
        discountAmount: existingOrder.discountAmount,
        totalAmount: existingOrder.totalAmount,
        discountCode: existingOrder.discountCode,
        whatsappNotification: existingOrder.whatsappNotification ?? {
          sent: false,
          status: 'unconfigured',
        },
      };
    }
  }

  // Mode 1: Official Scalev API v3 server-side order creation
  if (cfg.hasApiIntegration) {
    // Use flexible payment_link for bank_transfer unless a specific VA (e.g. va_bca) is configured
    const scalevMethod =
      input.paymentMethod === 'qris'
        ? cfg.qrisMethod
        : cfg.bankTransferMethod === 'bank_transfer'
          ? 'payment_link'
          : cfg.bankTransferMethod;

    const hasDiscount = Boolean(appliedDiscountCode && discountAmount > 0);
    const meta = await resolveStorefrontCheckoutMeta(cfg);

    if (!meta.ok && hasDiscount) {
      return {
        ok: false,
        httpStatus: 502,
        code: meta.code,
        message: meta.message,
      };
    }

    const useStorefrontCheckout = meta.ok;
    let targetUrl = `${cfg.apiBaseUrl}/orders`;
    let requestHeaders: Record<string, string> = {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    };
    let payload: Record<string, unknown>;
    let cacheKeyToClearOnAuthError: string | null = null;

    if (meta.ok) {
      // Scalev v3 official Storefront Checkout (POST /v3/stores/{store_id}/public/checkout)
      // creates the order with direct redirect_url to QRIS or PayLink (Virtual Account / Bank Transfer)
      // and supports discount_code_code natively.
      cacheKeyToClearOnAuthError = `${cfg.apiBaseUrl}|${cfg.storeUniqueId}|${cfg.variantUniqueId}`;
      targetUrl = `${cfg.apiBaseUrl}/stores/${encodeURIComponent(cfg.storeUniqueId)}/public/checkout`;
      requestHeaders = {
        'X-Scalev-Storefront-Api-Key': meta.storefrontKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      payload = {
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: normalizedPhone,
        payment_method: scalevMethod,
        items: [
          {
            type: 'variant',
            variant_id: meta.numericVariantId,
            quantity: 1,
          },
        ],
        ...(hasDiscount && appliedDiscountCode
          ? {
              discount_code_code: appliedDiscountCode,
              notes: `Kode promo: ${appliedDiscountCode}`,
            }
          : {}),
      };
    } else {
      payload = {
        store_unique_id: cfg.storeUniqueId,
        customer_name: customerName,
        customer_phone: normalizedPhone,
        customer_email: customerEmail,
        payment_method: scalevMethod,
        ordervariants: [
          {
            quantity: 1,
            variant_unique_id: cfg.variantUniqueId,
          },
        ],
      };
    }

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: requestHeaders,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });

      interface ScalevOrderPayload {
        id?: string;
        order_id?: string;
        secret_slug?: string;
        payment_status?: string;
        status?: string;
        redirect_url?: string;
        public_order_url?: string;
        payment_url?: string;
        gross_revenue?: number | string;
        discount_code_discount?: number | string;
        ordervariants?: Array<{
          product_name?: string;
          variant_name?: string;
          variant?: {
            name?: string;
            product?: {
              name?: string;
            };
          };
        }>;
      }

      const rawText = await response.text().catch(() => '');
      let parsedBody: unknown = null;
      if (rawText) {
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          parsedBody = rawText;
        }
      }

      const body =
        parsedBody && typeof parsedBody === 'object'
          ? (parsedBody as ScalevOrderPayload & {
              data?: ScalevOrderPayload;
              message?: string;
              error?: unknown;
              errors?: unknown;
              detail?: string;
              status?: string;
              code?: number | string;
            })
          : null;

      const orderObj: ScalevOrderPayload | null = body?.data ?? body;

      if (!response.ok) {
        if (cacheKeyToClearOnAuthError && (response.status === 401 || response.status === 403 || response.status === 404)) {
          storefrontMetaCache.delete(cacheKeyToClearOnAuthError);
        }
        const extractedMessage = extractScalevErrorMessage(parsedBody, response.status);
        const routeLabel = useStorefrontCheckout ? 'POST /public/checkout' : 'POST /orders';
        console.warn(
          `[Scalev] ${routeLabel} failed (HTTP ${response.status}, method=${scalevMethod}, hasDiscount=${useStorefrontCheckout}, isStorefrontKey=${cfg.apiKey.startsWith('sfpk_')}): ${extractedMessage}`,
        );
        return {
          ok: false,
          httpStatus: response.status >= 400 && response.status < 600 ? response.status : 502,
          code: 'SCALEV_API_ERROR',
          message: extractedMessage,
        };
      }

      if (!orderObj || (!orderObj.id && !orderObj.order_id)) {
        const keys =
          orderObj && typeof orderObj === 'object'
            ? Object.keys(orderObj).slice(0, 15).join(',')
            : typeof parsedBody;
        console.warn(
          `[Scalev] Order create returned 2xx without order id/order_id (HTTP ${response.status}, keys=${keys})`,
        );
        return {
          ok: false,
          httpStatus: 502,
          code: 'SCALEV_INVALID_RESPONSE',
          message: `Respons sistem pembayaran tidak sesuai format yang diharapkan (HTTP ${response.status}, keys=${keys || 'none'}).`,
        };
      }

      const orderId = orderObj.order_id || orderObj.id || globalThis.crypto.randomUUID();
      const paymentUrl =
        orderObj.redirect_url || orderObj.public_order_url || orderObj.payment_url || '';
      if (!isSafeExternalUrl(paymentUrl)) {
        console.warn(
          `[Scalev] Order ${orderId} created without valid redirect/payment URL (hasRedirectUrl=${Boolean(
            orderObj.redirect_url,
          )}, hasPublicOrderUrl=${Boolean(orderObj.public_order_url)}, hasPaymentUrl=${Boolean(
            orderObj.payment_url,
          )})`,
        );
        return {
          ok: false,
          httpStatus: 502,
          code: 'SCALEV_MISSING_PAYMENT_URL',
          message:
            'Sistem pembayaran belum mengembalikan tautan invoice yang valid. Silakan coba beberapa saat lagi.',
        };
      }

      const scalevGross = Number(orderObj.gross_revenue);
      const verifiedTotal =
        Number.isFinite(scalevGross) && scalevGross > 0
          ? Math.floor(scalevGross)
          : totalAmount;

      const resolvedProductName =
        cfg.productName ||
        orderObj.ordervariants?.[0]?.variant?.product?.name?.trim() ||
        orderObj.ordervariants?.[0]?.product_name?.trim() ||
        'RUANG ADS';

      const waOrderLink = isSafeExternalUrl(orderObj.public_order_url || '')
        ? orderObj.public_order_url!
        : paymentUrl;

      let whatsappNotification: WhatsAppSendResult = {
        sent: false,
        status: 'unconfigured',
      };
      if (!sentWhatsAppOrderIds.has(orderId)) {
        whatsappNotification = await sendOrderWhatsAppNotification({
          orderId,
          productName: resolvedProductName,
          totalAmount: verifiedTotal,
          customerName,
          customerPhone: normalizedPhone,
          customerEmail,
          paymentUrl: waOrderLink,
        });
        if (whatsappNotification.sent) {
          sentWhatsAppOrderIds.add(orderId);
        } else if (whatsappNotification.status === 'failed') {
          console.warn(
            `[WhatsApp] Order ${orderId} notification failed (${whatsappNotification.provider || 'gateway'}): ${whatsappNotification.reason || 'unknown'}`,
          );
        }
      } else {
        whatsappNotification = { sent: true, status: 'sent' };
      }

      const nowIso = new Date().toISOString();
      const record: ScalevOrderRecord = {
        orderId,
        scalevOrderUuid: orderObj.id,
        publicOrderUrl: paymentUrl,
        status: mapScalevStatus(orderObj.payment_status || orderObj.status),
        paymentMethod: input.paymentMethod,
        customerName,
        customerPhone: normalizedPhone,
        customerEmail,
        normalPrice: PRODUCT_NORMAL_PRICE,
        discountAmount,
        discountCode: appliedDiscountCode,
        totalAmount: verifiedTotal,
        digitalDeliveryConfirmed: false,
        whatsappNotification,
        createdAt: nowIso,
        updatedAt: nowIso,
        mode: 'scalev_api',
      };

      orderStore.set(orderId, record);
      if (idempotencyKey) {
        idempotencyMap.set(idempotencyKey, {
          orderId,
          expiresAt: Date.now() + 10 * 60 * 1000,
        });
      }

      return {
        ok: true,
        mode: 'scalev_api',
        orderId,
        status: record.status,
        redirectUrl: paymentUrl,
        normalPrice: PRODUCT_NORMAL_PRICE,
        discountAmount,
        totalAmount: verifiedTotal,
        discountCode: appliedDiscountCode,
        whatsappNotification,
      };
    } catch {
      return {
        ok: false,
        httpStatus: 502,
        code: 'SCALEV_NETWORK_ERROR',
        message:
          'Koneksi ke sistem pembayaran sedang terkendala. Pesanan belum dibuat; silakan coba lagi.',
      };
    }
  }

  // Mode 2: Official Scalev Hosted Checkout URL redirect
  if (cfg.hasHostedCheckout) {
    const redirectUrl = buildHostedCheckoutUrl(cfg.hostedCheckoutUrl, {
      customerName,
      customerPhone: normalizedPhone,
      customerEmail,
      paymentMethod: input.paymentMethod,
      discountCode: appliedDiscountCode,
    });

    if (!redirectUrl) {
      return {
        ok: false,
        httpStatus: 500,
        code: 'INVALID_SCALEV_URL',
        message: 'URL halaman pembayaran tidak valid. Pastikan menggunakan HTTPS.',
      };
    }

    const orderId = `RADS-${Date.now().toString(36).toUpperCase()}`;
    const whatsappNotification = await sendOrderWhatsAppNotification({
      orderId,
      productName: cfg.productName || 'RUANG ADS',
      totalAmount,
      customerName,
      customerPhone: normalizedPhone,
      customerEmail,
      paymentUrl: redirectUrl,
    });

    return {
      ok: true,
      mode: 'scalev_hosted',
      orderId,
      status: 'pending',
      redirectUrl,
      normalPrice: PRODUCT_NORMAL_PRICE,
      discountAmount,
      totalAmount,
      discountCode: appliedDiscountCode,
      whatsappNotification,
    };
  }

  // Mode 3: Honestly unconfigured — never fabricate fake orders or fake QRIS/bank numbers
  return {
    ok: false,
    httpStatus: 503,
    code: 'SCALEV_NOT_CONFIGURED',
    message:
      'Sistem pembayaran belum diaktifkan pada server ini. Hubungi admin untuk mengaktifkan gateway pembayaran.',
    missingEnvVars: [
      'SCALEV_API_KEY',
      'SCALEV_STORE_UNIQUE_ID',
      'SCALEV_PRODUCT_VARIANT_UNIQUE_ID',
      'SCALEV_CHECKOUT_URL (opsi hosted checkout)',
    ],
  };
}

export async function lookupScalevOrderStatus(orderId: string): Promise<{
  found: boolean;
  order?: {
    orderId: string;
    status: OrderStatus;
    paymentMethod?: PaymentMethodKey;
    totalAmount?: number;
    digitalDeliveryConfirmed: boolean;
    updatedAt: string;
  };
}> {
  const cleanId = orderId.trim().slice(0, 120);
  if (!cleanId) return { found: false };

  const local = orderStore.get(cleanId);
  const cfg = getScalevConfig();

  // If live Scalev API is available and we have canonical UUID, query Scalev directly
  if (cfg.hasApiIntegration && local?.scalevOrderUuid) {
    try {
      const response = await fetch(`${cfg.apiBaseUrl}/orders/${encodeURIComponent(local.scalevOrderUuid)}`, {
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        const body = (await response.json().catch(() => null)) as {
          payment_status?: string;
          status?: string;
          data?: {
            payment_status?: string;
            status?: string;
          };
        } | null;
        const orderObj = body?.data ?? body;
        if (orderObj && (orderObj.payment_status || orderObj.status)) {
          const verifiedStatus = mapScalevStatus(
            orderObj.payment_status || orderObj.status,
          );
          local.status = verifiedStatus;
          local.updatedAt = new Date().toISOString();
          orderStore.set(cleanId, local);
        }
      }
    } catch {
      // Return last webhook-verified state if live query temporarily fails
    }
  }

  if (!local) return { found: false };

  return {
    found: true,
    order: {
      orderId: local.orderId,
      status: local.status,
      paymentMethod: local.paymentMethod,
      totalAmount: local.totalAmount,
      digitalDeliveryConfirmed: local.digitalDeliveryConfirmed,
      updatedAt: local.updatedAt,
    },
  };
}

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

export async function verifyWebhookSignature(
  rawBody: Uint8Array | ArrayBuffer,
  signatureHeader: string,
): Promise<boolean> {
  const cfg = getScalevConfig();
  if (!cfg.webhookSecret || !signatureHeader) return false;

  const encoder = new TextEncoder();
  const secretKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(cfg.webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const view =
    rawBody instanceof ArrayBuffer
      ? new Uint8Array(rawBody)
      : new Uint8Array(rawBody.buffer, rawBody.byteOffset, rawBody.byteLength);
  const bytes = new Uint8Array(view.byteLength);
  bytes.set(view);

  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', secretKey, bytes);
  const sigBytes = new Uint8Array(sigBuffer);

  const expectedHex = Array.from(sigBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  let binary = '';
  for (let i = 0; i < sigBytes.length; i++) {
    binary += String.fromCharCode(sigBytes[i]);
  }
  const expectedBase64 = btoa(binary);

  const incoming = signatureHeader.trim().replace(/^sha256=/i, '');

  return constantTimeEqual(incoming, expectedHex) || constantTimeEqual(incoming, expectedBase64);
}

export function processScalevWebhookPayload(payload: unknown): {
  updated: boolean;
  orderId?: string;
  status?: OrderStatus;
} {
  if (!payload || typeof payload !== 'object') {
    return { updated: false };
  }

  interface WebhookOrderFields {
    id?: string;
    order_id?: string;
    payment_status?: string;
    status?: string;
    digital_delivery_sent?: boolean;
  }

  const root = payload as WebhookOrderFields & {
    event?: string;
    data?: WebhookOrderFields;
  };

  const data = root.data ?? root;
  if (!data) return { updated: false };

  const orderId = data.order_id || data.id;
  if (!orderId) return { updated: false };

  const nextStatus = mapScalevStatus(data.payment_status || data.status);
  const existing = orderStore.get(orderId);
  const nowIso = new Date().toISOString();

  if (existing) {
    existing.status = nextStatus;
    if (data.digital_delivery_sent === true) {
      existing.digitalDeliveryConfirmed = true;
    }
    existing.updatedAt = nowIso;
    orderStore.set(orderId, existing);
  } else {
    // Store minimal verified record without PII exposure
    orderStore.set(orderId, {
      orderId,
      scalevOrderUuid: data.id,
      status: nextStatus,
      paymentMethod: 'qris',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      normalPrice: PRODUCT_NORMAL_PRICE,
      discountAmount: 0,
      discountCode: null,
      totalAmount: 0,
      digitalDeliveryConfirmed: data.digital_delivery_sent === true,
      createdAt: nowIso,
      updatedAt: nowIso,
      mode: 'scalev_api',
    });
  }

  return { updated: true, orderId, status: nextStatus };
}
