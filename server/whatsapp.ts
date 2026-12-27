import { readRuntimeEnv } from './runtimeEnv.ts';

export type WhatsAppGatewayProvider =
  | 'fonnte'
  | 'wablas'
  | 'starsender'
  | 'meta_cloud'
  | 'webhook';

export interface OrderWhatsAppTemplateParams {
  orderId: string;
  productName: string;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentUrl: string;
}

export interface WhatsAppSendResult {
  sent: boolean;
  status: 'sent' | 'unconfigured' | 'failed';
  provider?: WhatsAppGatewayProvider;
  reason?: string;
}

function readEnv(name: string): string {
  return readRuntimeEnv(name);
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // IPv6 loopback / link-local / unique-local
  if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    return true;
  }

  // IPv4 private / loopback / link-local ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

export function isSafeGatewayUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function formatRupiahWithSpace(value: number): string {
  return 'Rp ' + Math.max(0, Math.round(value)).toLocaleString('id-ID');
}

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function formatOrderWhatsAppMessage(params: OrderWhatsAppTemplateParams): string {
  const cleanName = params.customerName.trim();
  const cleanPhone = normalizeWhatsAppDigits(params.customerPhone);
  const cleanEmail = params.customerEmail.trim();
  const cleanOrderId = params.orderId.trim();
  const cleanProduct = params.productName.trim() || 'RUANG ADS';
  const cleanUrl = params.paymentUrl.trim();
  const formattedTotal = formatRupiahWithSpace(params.totalAmount);

  return [
    'Halo kak, terima kasih sudah order 🙏',
    '',
    'Pesanan kakak sudah kami terima dengan rincian berikut:',
    `Order ID: ${cleanOrderId}`,
    `Produk: ${cleanProduct}`,
    `Total: ${formattedTotal}`,
    '',
    'Data pemesan:',
    `Nama: ${cleanName}`,
    `No HP: ${cleanPhone}`,
    `Email: ${cleanEmail}`,
    '',
    'Supaya pesanan bisa langsung kami proses, silakan selesaikan pembayaran lewat link ini:',
    cleanUrl,
    '',
    'Kalau ada kendala, balas pesan ini saja ya kak.',
  ].join('\n');
}

export function getWhatsAppGatewayConfig(): {
  configured: boolean;
  provider: WhatsAppGatewayProvider | null;
  apiKey: string;
  endpointUrl: string;
  phoneNumberId: string;
} {
  const explicitProvider = readEnv('WA_GATEWAY_PROVIDER').toLowerCase();
  const apiKey = readEnv('WA_GATEWAY_API_KEY');
  const rawUrl = readEnv('WA_GATEWAY_URL');
  const phoneNumberId = readEnv('WA_PHONE_NUMBER_ID');

  let provider: WhatsAppGatewayProvider | null = null;
  if (
    explicitProvider === 'fonnte' ||
    explicitProvider === 'wablas' ||
    explicitProvider === 'starsender' ||
    explicitProvider === 'meta_cloud' ||
    explicitProvider === 'webhook'
  ) {
    provider = explicitProvider;
  } else if (phoneNumberId && apiKey) {
    provider = 'meta_cloud';
  } else if (rawUrl) {
    const lowerUrl = rawUrl.toLowerCase();
    if (lowerUrl.includes('wablas')) provider = 'wablas';
    else if (lowerUrl.includes('starsender')) provider = 'starsender';
    else if (lowerUrl.includes('fonnte')) provider = 'fonnte';
    else provider = 'webhook';
  } else if (apiKey) {
    provider = 'fonnte';
  }

  let endpointUrl = '';
  if (provider === 'fonnte') {
    endpointUrl = isSafeGatewayUrl(rawUrl) ? rawUrl : 'https://api.fonnte.com/send';
  } else if (provider === 'starsender') {
    endpointUrl = isSafeGatewayUrl(rawUrl)
      ? rawUrl
      : 'https://api.starsender.online/api/send';
  } else if (provider === 'wablas' || provider === 'webhook') {
    endpointUrl = isSafeGatewayUrl(rawUrl) ? rawUrl : '';
  } else if (provider === 'meta_cloud' && phoneNumberId) {
    endpointUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`;
  }

  const configured = Boolean(
    provider &&
      endpointUrl &&
      ((provider === 'webhook' && Boolean(endpointUrl)) ||
        (provider === 'meta_cloud' && Boolean(apiKey && phoneNumberId)) ||
        ((provider === 'fonnte' || provider === 'wablas' || provider === 'starsender') &&
          Boolean(apiKey))),
  );

  return {
    configured,
    provider,
    apiKey,
    endpointUrl,
    phoneNumberId,
  };
}

export async function sendOrderWhatsAppNotification(
  params: OrderWhatsAppTemplateParams,
): Promise<WhatsAppSendResult> {
  const cfg = getWhatsAppGatewayConfig();
  if (!cfg.configured || !cfg.provider || !cfg.endpointUrl) {
    return {
      sent: false,
      status: 'unconfigured',
      reason: 'WhatsApp gateway belum dikonfigurasi pada environment server.',
    };
  }

  const targetPhone = normalizeWhatsAppDigits(params.customerPhone);
  if (!targetPhone || targetPhone.length < 10) {
    return {
      sent: false,
      status: 'failed',
      provider: cfg.provider,
      reason: 'Nomor WhatsApp pembeli tidak valid.',
    };
  }

  const message = formatOrderWhatsAppMessage({
    ...params,
    customerPhone: targetPhone,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  let bodyPayload: Record<string, unknown>;
  switch (cfg.provider) {
    case 'fonnte':
      headers.Authorization = cfg.apiKey;
      bodyPayload = {
        target: targetPhone,
        message,
        countryCode: '62',
      };
      break;

    case 'wablas':
      headers.Authorization = cfg.apiKey;
      bodyPayload = {
        phone: targetPhone,
        message,
      };
      break;

    case 'starsender':
      headers.Authorization = cfg.apiKey;
      bodyPayload = {
        messageType: 'text',
        to: targetPhone,
        body: message,
      };
      break;

    case 'meta_cloud':
      headers.Authorization = `Bearer ${cfg.apiKey}`;
      bodyPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: targetPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: message,
        },
      };
      break;

    case 'webhook':
      if (cfg.apiKey) {
        headers.Authorization = `Bearer ${cfg.apiKey}`;
      }
      bodyPayload = {
        event: 'order.created',
        phone: targetPhone,
        target: targetPhone,
        message,
        order: {
          orderId: params.orderId.trim(),
          productName: params.productName.trim() || 'RUANG ADS',
          totalAmount: Math.max(0, Math.round(params.totalAmount)),
          totalFormatted: formatRupiahWithSpace(params.totalAmount),
          customerName: params.customerName.trim(),
          customerPhone: targetPhone,
          customerEmail: params.customerEmail.trim(),
          paymentUrl: params.paymentUrl.trim(),
        },
      };
      break;
  }

  try {
    const response = await fetch(cfg.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(4500),
    });

    const parsed = (await response.json().catch(() => null)) as {
      status?: boolean | string;
      success?: boolean;
      error?: unknown;
      message?: string;
    } | null;

    const providerRejected =
      !response.ok ||
      (cfg.provider === 'fonnte' && parsed?.status === false) ||
      (cfg.provider === 'wablas' && parsed?.status === false) ||
      (cfg.provider === 'starsender' && parsed?.success === false);

    if (providerRejected) {
      return {
        sent: false,
        status: 'failed',
        provider: cfg.provider,
        reason: `Gateway ${cfg.provider} menolak pengiriman (HTTP ${response.status}).`,
      };
    }

    return {
      sent: true,
      status: 'sent',
      provider: cfg.provider,
    };
  } catch {
    return {
      sent: false,
      status: 'failed',
      provider: cfg.provider,
      reason: `Gagal menghubungi gateway ${cfg.provider}.`,
    };
  }
}
