import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { onRequest } from '../functions/api/[[path]].ts';
import { clearStorefrontMetaCache, setRuntimeEnv, verifyWebhookSignature } from './scalev.ts';

test('verifyWebhookSignature validates hex, sha256=hex, and base64 HMAC-SHA256 signatures via Web Crypto', async () => {
  const secret = 'whsec_test_secret_123';
  const payload = JSON.stringify({ event: 'payment.received', data: { order_id: 'ORD-1', payment_status: 'paid' } });
  const rawBytes = new TextEncoder().encode(payload);

  const hexSig = crypto.createHmac('sha256', secret).update(rawBytes).digest('hex');
  const base64Sig = crypto.createHmac('sha256', secret).update(rawBytes).digest('base64');

  setRuntimeEnv({ SCALEV_WEBHOOK_SECRET: secret });
  try {
    assert.equal(await verifyWebhookSignature(rawBytes, hexSig), true);
    assert.equal(await verifyWebhookSignature(rawBytes, `sha256=${hexSig}`), true);
    assert.equal(await verifyWebhookSignature(rawBytes.buffer, base64Sig), true);
    assert.equal(await verifyWebhookSignature(rawBytes, 'deadbeef'), false);
    assert.equal(await verifyWebhookSignature(rawBytes, ''), false);
  } finally {
    setRuntimeEnv(null);
  }
});

test('Cloudflare Pages Functions onRequest handles health, config, coupon, order creation, and webhook using context.env', async () => {
  const originalFetch = globalThis.fetch;
  const env = {
    SCALEV_API_BASE_URL: 'https://api.scalev.com/v3',
    SCALEV_API_KEY: 'biz_cf_key_secret',
    SCALEV_STOREFRONT_API_KEY: 'sfpk_cf_storefront_123',
    SCALEV_STORE_UNIQUE_ID: 'store_cf_1',
    SCALEV_PRODUCT_VARIANT_UNIQUE_ID: '494535',
    SCALEV_WEBHOOK_SECRET: 'whsec_cf_123',
    SCALEV_PROMO_CODE: 'RAV50',
    SCALEV_PROMO_DISCOUNT_AMOUNT: '50000',
  };

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('/v3/discount-codes?search=RAV50')) {
      return new Response(
        JSON.stringify({ data: [{ code: 'RAV50', is_enabled: true, amount_type: 'fixed', amount: 50000 }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/simplified')) {
      return new Response(
        JSON.stringify({ data: [{ id: 105091, unique_id: 'store_cf_1' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/store_cf_1/public/checkout')) {
      return new Response(
        JSON.stringify({
          id: 'uuid-cf-order-1',
          order_id: '261227CFTEST1',
          redirect_url: 'https://ruang-ads.myscalev.com/o/cf-test/success',
          public_order_url: 'https://ruang-ads.myscalev.com/o/cf-test/success',
          payment_status: 'unpaid',
          gross_revenue: '99000',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    clearStorefrontMetaCache();

    // 1. GET /api/health
    const healthRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/health', { method: 'GET' }),
      env,
    });
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true });

    // 2. GET /api/checkout/config
    const cfgRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/checkout/config', { method: 'GET' }),
      env,
    });
    assert.equal(cfgRes.status, 200);
    const cfgJson = (await cfgRes.json()) as { mode: string; missingEnvVars: string[]; promo: { active: boolean } };
    assert.equal(cfgJson.mode, 'scalev_api');
    assert.deepEqual(cfgJson.missingEnvVars, []);
    assert.equal(cfgJson.promo.active, true);

    // 3. POST /api/checkout/validate-coupon
    const couponRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/checkout/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'RAV50', paymentMethod: 'qris' }),
      }),
      env,
    });
    assert.equal(couponRes.status, 200);
    const couponJson = (await couponRes.json()) as { valid: boolean; code: string; discountAmount: number; totalAmount: number };
    assert.equal(couponJson.valid, true);
    assert.equal(couponJson.code, 'RAV50');
    assert.equal(couponJson.discountAmount, 50000);
    assert.equal(couponJson.totalAmount, 99000);

    // 4. POST /api/scalev/orders
    const orderRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/scalev/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Budi Santoso',
          customerPhone: '081234567890',
          customerEmail: 'budi@example.com',
          paymentMethod: 'qris',
          discountCode: 'RAV50',
          idempotencyKey: 'cf-test-order-1',
        }),
      }),
      env,
    });
    assert.equal(orderRes.status, 201);
    const orderJson = (await orderRes.json()) as { ok: boolean; orderId: string; redirectUrl: string; totalAmount: number };
    assert.equal(orderJson.ok, true);
    assert.equal(orderJson.orderId, '261227CFTEST1');
    assert.equal(orderJson.totalAmount, 99000);
    assert.equal(orderJson.redirectUrl, 'https://ruang-ads.myscalev.com/o/cf-test/success');

    // 5. POST /api/scalev/webhook (invalid signature rejected with 401, valid signature accepted with 200)
    const webhookBody = JSON.stringify({
      event: 'order.payment_status_changed',
      data: { id: 'uuid-cf-order-1', order_id: '261227CFTEST1', payment_status: 'paid' },
    });
    const invalidWebhookRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/scalev/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-scalev-hmac-sha256': 'invalid_sig',
        },
        body: webhookBody,
      }),
      env,
    });
    assert.equal(invalidWebhookRes.status, 401);

    const validHmac = crypto
      .createHmac('sha256', env.SCALEV_WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');
    const validWebhookRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/scalev/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-scalev-hmac-sha256': validHmac,
        },
        body: webhookBody,
      }),
      env,
    });
    assert.equal(validWebhookRes.status, 200);
    const webhookJson = (await validWebhookRes.json()) as { ok: boolean; updated: boolean; status: string };
    assert.equal(webhookJson.ok, true);
    assert.equal(webhookJson.updated, true);
    assert.equal(webhookJson.status, 'paid');

    // 6. GET /api/scalev/orders/:orderId returns updated status
    const statusRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/scalev/orders/261227CFTEST1', {
        method: 'GET',
      }),
      env,
    });
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { found: boolean; order: { status: string } };
    assert.equal(statusJson.found, true);
    assert.equal(statusJson.order.status, 'paid');

    // 7. Unknown route & wrong method
    const notFoundRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/not-found', { method: 'GET' }),
      env,
    });
    assert.equal(notFoundRes.status, 404);

    const methodNotAllowedRes = await onRequest({
      request: new Request('https://ruangads.pages.dev/api/health', { method: 'POST' }),
      env,
    });
    assert.equal(methodNotAllowedRes.status, 405);
  } finally {
    clearStorefrontMetaCache();
    setRuntimeEnv(null);
    globalThis.fetch = originalFetch;
  }
});
