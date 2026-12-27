import {
  createScalevOrder,
  getPublicCheckoutConfig,
  getScalevConfig,
  lookupScalevOrderStatus,
  processScalevWebhookPayload,
  setRuntimeEnv,
  validateCouponWithScalev,
  verifyWebhookSignature,
  type PaymentMethodKey,
} from '../../server/scalev.ts';

export interface PagesEventContext {
  request: Request;
  env?: Record<string, unknown>;
  params?: { path?: string | string[] };
}

const MAX_JSON_BYTES = 100 * 1024;
const MAX_WEBHOOK_BYTES = 256 * 1024;

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function readBoundedBytes(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; buffer: ArrayBuffer } | { ok: false; status: number; message: string }> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, status: 413, message: 'Payload terlalu besar.' };
    }
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    return { ok: false, status: 413, message: 'Payload terlalu besar.' };
  }

  return { ok: true, buffer };
}

async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; message: string }
> {
  const bytesResult = await readBoundedBytes(request, maxBytes);
  if (!bytesResult.ok) return bytesResult;

  if (bytesResult.buffer.byteLength === 0) {
    return { ok: true, data: {} };
  }

  try {
    const text = new TextDecoder().decode(bytesResult.buffer);
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: true, data: {} };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, message: 'Format JSON tidak valid.' };
  }
}

export async function onRequest(context: PagesEventContext): Promise<Response> {
  if (context.env) {
    setRuntimeEnv(context.env);
  }

  const { request } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const rawPath = url.pathname.replace(/\/+$/, '') || '/';

  // 1. Health check
  if (rawPath === '/api/health') {
    if (method === 'GET' || method === 'HEAD') {
      return method === 'HEAD'
        ? new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } })
        : jsonResponse({ ok: true });
    }
    return jsonResponse(
      { ok: false, message: 'Method tidak diizinkan.' },
      405,
      { Allow: 'GET, HEAD' },
    );
  }

  // 2. Safe public checkout configuration
  if (rawPath === '/api/checkout/config') {
    if (method === 'GET') {
      return jsonResponse(getPublicCheckoutConfig());
    }
    return jsonResponse(
      { ok: false, message: 'Method tidak diizinkan.' },
      405,
      { Allow: 'GET' },
    );
  }

  // 3. Live Scalev coupon validation
  if (rawPath === '/api/checkout/validate-coupon') {
    if (method !== 'POST') {
      return jsonResponse(
        { ok: false, message: 'Method tidak diizinkan.' },
        405,
        { Allow: 'POST' },
      );
    }

    const parsedBody = await readJsonBody(request, MAX_JSON_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse(
        { valid: false, message: parsedBody.message },
        parsedBody.status,
      );
    }

    const body = parsedBody.data;
    const code = typeof body.code === 'string' ? body.code : '';
    const paymentMethod =
      body.paymentMethod === 'qris' || body.paymentMethod === 'bank_transfer'
        ? (body.paymentMethod as PaymentMethodKey)
        : undefined;

    const result = await validateCouponWithScalev(code, paymentMethod);
    const httpStatus = result.valid
      ? 200
      : !code.trim()
        ? 400
        : result.source === 'unconfigured'
          ? 503
          : 400;

    return jsonResponse(result, httpStatus);
  }

  // 4. Create Scalev order
  if (rawPath === '/api/scalev/orders') {
    if (method !== 'POST') {
      return jsonResponse(
        { ok: false, message: 'Method tidak diizinkan.' },
        405,
        { Allow: 'POST' },
      );
    }

    const parsedBody = await readJsonBody(request, MAX_JSON_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse(
        { ok: false, message: parsedBody.message },
        parsedBody.status,
      );
    }

    const body = parsedBody.data;
    const customerName = typeof body.customerName === 'string' ? body.customerName : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone : '';
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail : '';
    const paymentMethod = body.paymentMethod as PaymentMethodKey;
    const discountCode = typeof body.discountCode === 'string' ? body.discountCode : undefined;
    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey : undefined;

    const result = await createScalevOrder({
      customerName,
      customerPhone,
      customerEmail,
      paymentMethod,
      discountCode,
      idempotencyKey,
    });

    if (!result.ok) {
      return jsonResponse(result, result.httpStatus);
    }

    return jsonResponse(result, 201);
  }

  // 5. Lookup order status
  if (rawPath.startsWith('/api/scalev/orders/')) {
    if (method !== 'GET') {
      return jsonResponse(
        { ok: false, message: 'Method tidak diizinkan.' },
        405,
        { Allow: 'GET' },
      );
    }

    const rawId = rawPath.slice('/api/scalev/orders/'.length);
    let orderId = rawId;
    try {
      orderId = decodeURIComponent(rawId);
    } catch {
      orderId = rawId;
    }

    const lookup = await lookupScalevOrderStatus(orderId);
    if (!lookup.found) {
      return jsonResponse(
        {
          found: false,
          message: 'Status pesanan belum tercatat atau pembayaran belum terkonfirmasi.',
        },
        404,
      );
    }

    return jsonResponse(lookup, 200);
  }

  // 6. Scalev webhook receiver (HMAC SHA-256 verification on raw body)
  if (rawPath === '/api/scalev/webhook') {
    if (method !== 'POST') {
      return jsonResponse(
        { ok: false, message: 'Method tidak diizinkan.' },
        405,
        { Allow: 'POST' },
      );
    }

    const cfg = getScalevConfig();
    if (!cfg.webhookSecret) {
      return jsonResponse(
        {
          ok: false,
          message: 'SCALEV_WEBHOOK_SECRET belum dikonfigurasi pada server.',
        },
        503,
      );
    }

    const bytesResult = await readBoundedBytes(request, MAX_WEBHOOK_BYTES);
    if (!bytesResult.ok) {
      return jsonResponse({ ok: false, message: bytesResult.message }, bytesResult.status);
    }

    const signature =
      request.headers.get('x-scalev-hmac-sha256') ||
      request.headers.get('x-scalev-signature') ||
      '';

    if (!(await verifyWebhookSignature(bytesResult.buffer, signature))) {
      return jsonResponse(
        { ok: false, message: 'Tanda tangan webhook tidak valid.' },
        401,
      );
    }

    let parsed: unknown;
    try {
      const rawText = new TextDecoder().decode(bytesResult.buffer);
      parsed = JSON.parse(rawText);
    } catch {
      return jsonResponse(
        { ok: false, message: 'Format JSON webhook tidak valid.' },
        400,
      );
    }

    const result = processScalevWebhookPayload(parsed);
    return jsonResponse({ ok: true, ...result }, 200);
  }

  return jsonResponse({ error: 'Endpoint tidak ditemukan.' }, 404);
}
