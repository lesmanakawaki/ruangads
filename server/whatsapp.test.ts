import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatOrderWhatsAppMessage,
  isSafeGatewayUrl,
  sendOrderWhatsAppNotification,
} from './whatsapp';
import { createScalevOrder } from './scalev';

test('formatOrderWhatsAppMessage renders exact requested order confirmation template', () => {
  const message = formatOrderWhatsAppMessage({
    orderId: '261225NIYJFQD',
    productName: 'Launch Digital Product in 7 Days',
    totalAmount: 99000,
    customerName: 'Aji Lesmana',
    customerPhone: '089655266279',
    customerEmail: 'lkejex123@gmail.com',
    paymentUrl: 'https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7',
  });

  const expected = `Halo kak, terima kasih sudah order 🙏

Pesanan kakak sudah kami terima dengan rincian berikut:
Order ID: 261225NIYJFQD
Produk: Launch Digital Product in 7 Days
Total: Rp 99.000

Data pemesan:
Nama: Aji Lesmana
No HP: 6289655266279
Email: lkejex123@gmail.com

Supaya pesanan bisa langsung kami proses, silakan selesaikan pembayaran lewat link ini:
https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7

Kalau ada kendala, balas pesan ini saja ya kak.`;

  assert.equal(message, expected);
});

test('isSafeGatewayUrl allows public HTTPS endpoints and blocks private/loopback/HTTP targets', () => {
  assert.equal(isSafeGatewayUrl('https://api.fonnte.com/send'), true);
  assert.equal(isSafeGatewayUrl('https://solo.wablas.com/api/send-message'), true);
  assert.equal(isSafeGatewayUrl('http://api.fonnte.com/send'), false);
  assert.equal(isSafeGatewayUrl('https://localhost:3000/hook'), false);
  assert.equal(isSafeGatewayUrl('https://127.0.0.1/hook'), false);
  assert.equal(isSafeGatewayUrl('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeGatewayUrl('https://10.0.0.5/hook'), false);
  assert.equal(isSafeGatewayUrl('https://172.16.0.1/hook'), false);
  assert.equal(isSafeGatewayUrl('https://192.168.1.10/hook'), false);
});

test('sendOrderWhatsAppNotification dispatches provider payloads and respects unconfigured state', async () => {
  const originalFetch = globalThis.fetch;
  const envKeys = [
    'WA_GATEWAY_PROVIDER',
    'WA_GATEWAY_API_KEY',
    'WA_GATEWAY_URL',
    'WA_PHONE_NUMBER_ID',
  ] as const;
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));

  const calls: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    calls.push({ url, headers, body });
    return new Response(JSON.stringify({ status: true, success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const sampleParams = {
    orderId: '261225NIYJFQD',
    productName: 'RUANG ADS',
    totalAmount: 99000,
    customerName: 'Aji Lesmana',
    customerPhone: '089655266279',
    customerEmail: 'lkejex123@gmail.com',
    paymentUrl: 'https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7',
  };

  try {
    for (const k of envKeys) delete process.env[k];
    const unconf = await sendOrderWhatsAppNotification(sampleParams);
    assert.equal(unconf.sent, false);
    assert.equal(unconf.status, 'unconfigured');
    assert.equal(calls.length, 0);

    // Fonnte auto-detection when WA_GATEWAY_API_KEY is set
    process.env.WA_GATEWAY_API_KEY = 'fonnte_token_test';
    const fonnteRes = await sendOrderWhatsAppNotification(sampleParams);
    assert.equal(fonnteRes.sent, true);
    assert.equal(fonnteRes.provider, 'fonnte');
    assert.equal(calls[0].url, 'https://api.fonnte.com/send');
    assert.equal(calls[0].headers.authorization, 'fonnte_token_test');
    assert.equal(calls[0].body.target, '6289655266279');
    assert.match(String(calls[0].body.message), /Order ID: 261225NIYJFQD/);
    assert.match(String(calls[0].body.message), /Total: Rp 99\.000/);

    // Custom Webhook payload
    calls.length = 0;
    process.env.WA_GATEWAY_PROVIDER = 'webhook';
    process.env.WA_GATEWAY_URL = 'https://hooks.example.com/wa-order';
    process.env.WA_GATEWAY_API_KEY = 'webhook_secret';
    const hookRes = await sendOrderWhatsAppNotification(sampleParams);
    assert.equal(hookRes.sent, true);
    assert.equal(hookRes.provider, 'webhook');
    assert.equal(calls[0].url, 'https://hooks.example.com/wa-order');
    assert.equal(calls[0].headers.authorization, 'Bearer webhook_secret');
    assert.equal(calls[0].body.event, 'order.created');
    assert.equal(calls[0].body.phone, '6289655266279');
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});

test('createScalevOrder automatically sends WA with real order data and avoids duplicate WA on idempotent retry', async () => {
  const originalFetch = globalThis.fetch;
  const envKeys = [
    'SCALEV_API_BASE_URL',
    'SCALEV_API_KEY',
    'SCALEV_STORE_UNIQUE_ID',
    'SCALEV_PRODUCT_VARIANT_UNIQUE_ID',
    'SCALEV_PRODUCT_NAME',
    'WA_GATEWAY_PROVIDER',
    'WA_GATEWAY_API_KEY',
    'WA_GATEWAY_URL',
  ] as const;
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));

  let scalevCalls = 0;
  const waCalls: Array<{ url: string; body: Record<string, unknown> }> = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/v3/orders')) {
      scalevCalls += 1;
      return new Response(
        JSON.stringify({
          data: {
            id: 'uuid-order-1',
            order_id: '261225NIYJFQD',
            payment_status: 'unpaid',
            public_order_url: 'https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7',
            payment_url: 'https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7',
            gross_revenue: 99000,
            ordervariants: [
              {
                variant: {
                  product: {
                    name: 'RUANG ADS',
                  },
                },
              },
            ],
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (url.includes('api.fonnte.com/send')) {
      const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      waCalls.push({ url, body });
      return new Response(JSON.stringify({ status: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    process.env.SCALEV_API_BASE_URL = 'https://api.scalev.com/v3';
    process.env.SCALEV_API_KEY = 'biz_key_test';
    process.env.SCALEV_STORE_UNIQUE_ID = 'store_123';
    process.env.SCALEV_PRODUCT_VARIANT_UNIQUE_ID = 'variant_123';
    delete process.env.SCALEV_PRODUCT_NAME;
    process.env.WA_GATEWAY_PROVIDER = 'fonnte';
    process.env.WA_GATEWAY_API_KEY = 'fonnte_live_test';
    delete process.env.WA_GATEWAY_URL;

    const idempotencyKey = `test-idem-${Date.now()}`;
    const res1 = await createScalevOrder({
      customerName: 'Aji Lesmana',
      customerPhone: '089655266279',
      customerEmail: 'lkejex123@gmail.com',
      paymentMethod: 'qris',
      idempotencyKey,
    });

    assert.equal(res1.ok, true);
    if (res1.ok) {
      assert.equal(res1.orderId, '261225NIYJFQD');
      assert.equal(res1.whatsappNotification.sent, true);
      assert.equal(res1.whatsappNotification.status, 'sent');
    }

    assert.equal(scalevCalls, 1);
    assert.equal(waCalls.length, 1);
    assert.equal(waCalls[0].body.target, '6289655266279');
    assert.equal(
      waCalls[0].body.message,
      `Halo kak, terima kasih sudah order 🙏

Pesanan kakak sudah kami terima dengan rincian berikut:
Order ID: 261225NIYJFQD
Produk: RUANG ADS
Total: Rp 99.000

Data pemesan:
Nama: Aji Lesmana
No HP: 6289655266279
Email: lkejex123@gmail.com

Supaya pesanan bisa langsung kami proses, silakan selesaikan pembayaran lewat link ini:
https://adrianchandra.com/o/06HAK3AYG07A8N8E6K9DV7NZBCV75RFVJ5H82WH7

Kalau ada kendala, balas pesan ini saja ya kak.`,
    );

    // Retry with same idempotencyKey must NOT trigger another Scalev order or duplicate WA
    const res2 = await createScalevOrder({
      customerName: 'Aji Lesmana',
      customerPhone: '089655266279',
      customerEmail: 'lkejex123@gmail.com',
      paymentMethod: 'qris',
      idempotencyKey,
    });

    assert.equal(res2.ok, true);
    assert.equal(scalevCalls, 1);
    assert.equal(waCalls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});
