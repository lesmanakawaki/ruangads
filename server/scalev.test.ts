import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearStorefrontMetaCache,
  createScalevOrder,
  evaluateDiscountCodeEntry,
  extractScalevDiscountList,
  extractScalevErrorMessage,
  normalizeScalevApiBaseUrl,
  validateCouponWithScalev,
} from './scalev';

test('normalizeScalevApiBaseUrl normalizes Scalev hosts to /v3', () => {
  assert.equal(normalizeScalevApiBaseUrl(''), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com/'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com/v1'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com/v2'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com/v3/'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://api.scalev.com/v3/v3'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('api.scalev.com/v2'), 'https://api.scalev.com/v3');
  assert.equal(normalizeScalevApiBaseUrl('https://sandbox.example.com/api/'), 'https://sandbox.example.com/api');
});

test('extractScalevDiscountList handles supported API response shapes', () => {
  const sample = [{ code: 'RAV50', amount: 50000 }];
  assert.deepEqual(extractScalevDiscountList(sample), sample);
  assert.deepEqual(extractScalevDiscountList({ data: sample }), sample);
  assert.deepEqual(extractScalevDiscountList({ data: { results: sample } }), sample);
  assert.deepEqual(extractScalevDiscountList({ data: { items: sample } }), sample);
  assert.deepEqual(extractScalevDiscountList({ results: sample }), sample);
  assert.deepEqual(extractScalevDiscountList({ items: sample }), sample);
  assert.deepEqual(extractScalevDiscountList(null), []);
  assert.deepEqual(extractScalevDiscountList({}), []);
});

test('extractScalevErrorMessage surfaces nested Scalev validation and error shapes', () => {
  assert.equal(
    extractScalevErrorMessage(
      {
        errors: {
          product_discount: [
            'Total discount Decimal.new("50000") does not match with the total of individual discounts Decimal.new("0").',
          ],
        },
      },
      400,
    ),
    'product_discount: Total discount Decimal.new("50000") does not match with the total of individual discounts Decimal.new("0").',
  );
  assert.equal(
    extractScalevErrorMessage({ message: 'Invalid request', errors: { email: ['format salah'] } }, 422),
    'Invalid request (email: format salah)',
  );
  assert.equal(
    extractScalevErrorMessage({ error: { message: 'Payment method disabled' } }, 400),
    'Payment method disabled',
  );
  assert.equal(extractScalevErrorMessage({ detail: 'Forbidden' }, 403), 'Forbidden');
  assert.match(extractScalevErrorMessage(null, 502), /HTTP 502/);
});

test('evaluateDiscountCodeEntry validates fixed, percentage, expiry, quota, and payment method rules', () => {
  const fixed = evaluateDiscountCodeEntry(
    { code: 'RAV50', is_enabled: true, amount_type: 'fixed', amount: 50000 },
    'RAV50',
  );
  assert.equal(fixed.valid, true);
  assert.equal(fixed.discountAmount, 50000);
  assert.equal(fixed.totalAmount, 99000);

  const omittedEnabled = evaluateDiscountCodeEntry(
    { code: 'RAV50', amount_type: 'fixed', amount: 50000 },
    'RAV50',
  );
  assert.equal(omittedEnabled.valid, true);

  const disabled = evaluateDiscountCodeEntry(
    { code: 'RAV50', is_enabled: false, amount: 50000 },
    'RAV50',
  );
  assert.equal(disabled.valid, false);

  const pct = evaluateDiscountCodeEntry(
    { code: 'HEMAT50', is_enabled: true, amount_type: 'percentage', percentage: 50, is_max_amount: true, max_amount: 50000 },
    'HEMAT50',
  );
  assert.equal(pct.valid, true);
  assert.equal(pct.discountAmount, 50000);
  assert.equal(pct.totalAmount, 99000);

  const expired = evaluateDiscountCodeEntry(
    { code: 'RAV50', is_enabled: true, is_expiry: true, expiry_time: '2020-01-01T00:00:00Z', amount: 50000 },
    'RAV50',
    { nowMs: Date.parse('2026-01-01T00:00:00Z') },
  );
  assert.equal(expired.valid, false);

  const exhausted = evaluateDiscountCodeEntry(
    { code: 'RAV50', is_enabled: true, is_usage_limit: true, usage_limit: 10, current_usage: 10, amount: 50000 },
    'RAV50',
  );
  assert.equal(exhausted.valid, false);

  const wrongMethod = evaluateDiscountCodeEntry(
    { code: 'QRISONLY', is_enabled: true, amount: 100000, is_limited_to_payment_methods: true, payment_methods: ['qris'] },
    'QRISONLY',
    { paymentMethod: 'bank_transfer' },
  );
  assert.equal(wrongMethod.valid, false);

  const rightMethod = evaluateDiscountCodeEntry(
    { code: 'QRISONLY', is_enabled: true, amount: 100000, is_limited_to_payment_methods: true, payment_methods: ['qris'] },
    'QRISONLY',
    { paymentMethod: 'qris' },
  );
  assert.equal(rightMethod.valid, true);
});

test('validateCouponWithScalev normalizes /v2 URL and falls back to public endpoint without leaking private key', async () => {
  const originalFetch = globalThis.fetch;
  const savedEnv = {
    SCALEV_API_BASE_URL: process.env.SCALEV_API_BASE_URL,
    SCALEV_API_KEY: process.env.SCALEV_API_KEY,
    SCALEV_STORE_UNIQUE_ID: process.env.SCALEV_STORE_UNIQUE_ID,
    SCALEV_PRODUCT_VARIANT_UNIQUE_ID: process.env.SCALEV_PRODUCT_VARIANT_UNIQUE_ID,
    SCALEV_PROMO_CODE: process.env.SCALEV_PROMO_CODE,
    SCALEV_PROMO_DISCOUNT_AMOUNT: process.env.SCALEV_PROMO_DISCOUNT_AMOUNT,
  };

  const calls: Array<{ url: string; headers: Record<string, string> }> = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    calls.push({ url, headers });

    if (url.includes('/v3/discount-codes')) {
      return new Response(JSON.stringify({ status: 'Not Found', code: 404 }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/public/discount-codes/check')) {
      return new Response(JSON.stringify({ data: { is_eligible: true, discount_amount: 50000 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    process.env.SCALEV_API_BASE_URL = 'https://api.scalev.com/v2';
    process.env.SCALEV_API_KEY = 'secret_business_key_123';
    process.env.SCALEV_STORE_UNIQUE_ID = 'store_test_1';
    process.env.SCALEV_PRODUCT_VARIANT_UNIQUE_ID = '';
    process.env.SCALEV_PROMO_CODE = '';
    process.env.SCALEV_PROMO_DISCOUNT_AMOUNT = '';

    const result = await validateCouponWithScalev('rav50', 'qris');
    assert.equal(result.valid, true);
    assert.equal(result.code, 'RAV50');
    assert.equal(result.discountAmount, 50000);
    assert.equal(result.totalAmount, 99000);
    assert.equal(result.source, 'scalev_live');

    assert.equal(calls[0].url, 'https://api.scalev.com/v3/discount-codes?search=RAV50');
    assert.equal(calls[0].headers.authorization, 'Bearer secret_business_key_123');
    assert.equal(calls[1].url, 'https://api.scalev.com/v3/stores/store_test_1/public/discount-codes/check');
    assert.equal(calls[1].headers.authorization, undefined);
    assert.equal(calls[1].headers['x-scalev-storefront-api-key'], undefined);

    // Storefront publishable key skips business list route and uses X-Scalev-Storefront-Api-Key
    calls.length = 0;
    process.env.SCALEV_API_KEY = 'sfpk_public_key_abc';
    const sfpkResult = await validateCouponWithScalev('RAV50', 'qris');
    assert.equal(sfpkResult.valid, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].headers['x-scalev-storefront-api-key'], 'sfpk_public_key_abc');
  } finally {
    globalThis.fetch = originalFetch;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('createScalevOrder routes discounted orders through public/checkout with discount_code_code and without leaking business key', async () => {
  const originalFetch = globalThis.fetch;
  const savedEnv = {
    SCALEV_API_BASE_URL: process.env.SCALEV_API_BASE_URL,
    SCALEV_API_KEY: process.env.SCALEV_API_KEY,
    SCALEV_STOREFRONT_API_KEY: process.env.SCALEV_STOREFRONT_API_KEY,
    SCALEV_STORE_UNIQUE_ID: process.env.SCALEV_STORE_UNIQUE_ID,
    SCALEV_PRODUCT_VARIANT_UNIQUE_ID: process.env.SCALEV_PRODUCT_VARIANT_UNIQUE_ID,
    SCALEV_CHECKOUT_URL: process.env.SCALEV_CHECKOUT_URL,
    SCALEV_PROMO_CODE: process.env.SCALEV_PROMO_CODE,
    SCALEV_PROMO_DISCOUNT_AMOUNT: process.env.SCALEV_PROMO_DISCOUNT_AMOUNT,
    WA_GATEWAY_API_KEY: process.env.WA_GATEWAY_API_KEY,
  };

  const calls: Array<{ url: string; method: string; headers: Record<string, string>; body: unknown }> = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
    calls.push({ url, method, headers, body });

    if (url.includes('/v3/discount-codes?search=RAV50')) {
      return new Response(
        JSON.stringify({ data: [{ code: 'RAV50', is_enabled: true, amount_type: 'fixed', amount: 50000 }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/simplified')) {
      return new Response(
        JSON.stringify({ data: [{ id: 77, unique_id: 'store_abc' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/77/public-api-keys')) {
      return new Response(
        JSON.stringify({ data: [{ id: 'k1', status: 'active', token: 'sfpk_live_storefront_123' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/77/products')) {
      return new Response(
        JSON.stringify({
          data: [{ id: 10, variants: [{ id: 494535, unique_id: 'variant_xyz' }] }],
          has_next: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/v3/stores/store_abc/public/checkout')) {
      return new Response(
        JSON.stringify({
          id: '01950000-0000-7000-8000-000000000001',
          order_id: '261227RAV50TEST',
          secret_slug: 'secret-abc',
          redirect_url: 'https://pay.scalev.id/pay/secret-abc',
          public_order_url: 'https://store.scalev.id/o/secret-abc',
          payment_status: 'unpaid',
          gross_revenue: '99000',
          discount_code_discount: '50000',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/v3/orders')) {
      return new Response(
        JSON.stringify({
          id: '01950000-0000-7000-8000-000000000002',
          order_id: '261227FULLPRICE',
          public_order_url: 'https://store.scalev.id/o/full-price',
          payment_status: 'unpaid',
          gross_revenue: '149000',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    clearStorefrontMetaCache();
    process.env.SCALEV_API_BASE_URL = 'https://api.scalev.com/v3';
    process.env.SCALEV_API_KEY = 'secret_business_key_999';
    process.env.SCALEV_STOREFRONT_API_KEY = '';
    process.env.SCALEV_STORE_UNIQUE_ID = 'store_abc';
    process.env.SCALEV_PRODUCT_VARIANT_UNIQUE_ID = 'variant_xyz';
    process.env.SCALEV_CHECKOUT_URL = '';
    process.env.SCALEV_PROMO_CODE = '';
    process.env.SCALEV_PROMO_DISCOUNT_AMOUNT = '';
    process.env.WA_GATEWAY_API_KEY = '';

    const discounted = await createScalevOrder({
      customerName: 'Budi Santoso',
      customerPhone: '081234567890',
      customerEmail: 'budi@example.com',
      paymentMethod: 'qris',
      discountCode: 'RAV50',
      idempotencyKey: 'unit-test-discount-1',
    });

    assert.equal(discounted.ok, true);
    if (discounted.ok) {
      assert.equal(discounted.orderId, '261227RAV50TEST');
      assert.equal(discounted.totalAmount, 99000);
      assert.equal(discounted.discountAmount, 50000);
      assert.equal(discounted.redirectUrl, 'https://pay.scalev.id/pay/secret-abc');
    }

    const checkoutCall = calls.find((c) => c.url.includes('/public/checkout'));
    assert.ok(checkoutCall, 'expected public/checkout call');
    assert.equal(checkoutCall.headers['x-scalev-storefront-api-key'], 'sfpk_live_storefront_123');
    assert.equal(checkoutCall.headers.authorization, undefined);
    assert.deepEqual(checkoutCall.body, {
      customer_name: 'Budi Santoso',
      customer_email: 'budi@example.com',
      customer_phone: '6281234567890',
      payment_method: 'qris',
      items: [{ type: 'variant', variant_id: 494535, quantity: 1 }],
      discount_code_code: 'RAV50',
      notes: 'Kode promo: RAV50',
    });

    // Non-discounted order also routes through public/checkout when storefront meta resolves (omitting discount_code_code)
    calls.length = 0;
    const regular = await createScalevOrder({
      customerName: 'Budi Santoso',
      customerPhone: '081234567890',
      customerEmail: 'budi@example.com',
      paymentMethod: 'qris',
      idempotencyKey: 'unit-test-full-1',
    });
    assert.equal(regular.ok, true);
    if (regular.ok) {
      assert.equal(regular.orderId, '261227RAV50TEST');
      assert.equal(regular.redirectUrl, 'https://pay.scalev.id/pay/secret-abc');
    }
    const regularCheckoutCall = calls.find((c) => c.url.includes('/public/checkout'));
    assert.ok(regularCheckoutCall, 'expected public/checkout call for regular order');
    assert.equal((regularCheckoutCall.body as Record<string, unknown>).discount_code_code, undefined);

    // Falls back to POST /v3/orders for non-discounted order when storefront meta isn't available
    clearStorefrontMetaCache();
    process.env.SCALEV_STOREFRONT_API_KEY = '';
    const prevFetch = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/public-api-keys')) {
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }
      return prevFetch(input, init);
    }) as typeof fetch;

    calls.length = 0;
    const fallbackOrder = await createScalevOrder({
      customerName: 'Budi Santoso',
      customerPhone: '081234567890',
      customerEmail: 'budi@example.com',
      paymentMethod: 'qris',
      idempotencyKey: 'unit-test-fallback-1',
    });
    assert.equal(fallbackOrder.ok, true);
    if (fallbackOrder.ok) {
      assert.equal(fallbackOrder.totalAmount, 149000);
    }
    const orderCall = calls.find((c) => c.url.endsWith('/v3/orders'));
    assert.ok(orderCall, 'expected POST /v3/orders fallback call');
    assert.equal((orderCall.body as Record<string, unknown>).product_discount, undefined);
  } finally {
    clearStorefrontMetaCache();
    globalThis.fetch = originalFetch;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
