import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import {
  createScalevOrder,
  getPublicCheckoutConfig,
  getScalevConfig,
  lookupScalevOrderStatus,
  processScalevWebhookPayload,
  validateCouponWithScalev,
  verifyWebhookSignature,
  type PaymentMethodKey,
} from './server/scalev.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Raw body parser MUST be registered before express.json() for webhook HMAC verification
  app.post(
    '/api/scalev/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req, res) => {
      const cfg = getScalevConfig();
      if (!cfg.webhookSecret) {
        res.status(503).json({
          ok: false,
          message: 'SCALEV_WEBHOOK_SECRET belum dikonfigurasi pada server.',
        });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      const signature =
        req.header('x-scalev-hmac-sha256') ||
        req.header('x-scalev-signature') ||
        '';

      if (!(await verifyWebhookSignature(rawBody, signature))) {
        res.status(401).json({ ok: false, message: 'Tanda tangan webhook tidak valid.' });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody.toString('utf8'));
      } catch {
        res.status(400).json({ ok: false, message: 'Format JSON webhook tidak valid.' });
        return;
      }

      const result = processScalevWebhookPayload(parsed);
      res.status(200).json({ ok: true, ...result });
    },
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Safe public checkout configuration (no secrets leaked)
  app.get('/api/checkout/config', (_req, res) => {
    res.json(getPublicCheckoutConfig());
  });

  // Live Scalev coupon validation (POST /v3/stores/{store_id}/public/discount-codes/check)
  app.post('/api/checkout/validate-coupon', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const paymentMethod =
      req.body?.paymentMethod === 'qris' || req.body?.paymentMethod === 'bank_transfer'
        ? (req.body.paymentMethod as PaymentMethodKey)
        : undefined;
    const result = await validateCouponWithScalev(code, paymentMethod);
    const httpStatus = result.valid
      ? 200
      : !code.trim()
        ? 400
        : result.source === 'unconfigured'
          ? 503
          : 400;
    res.status(httpStatus).json(result);
  });

  // Create order through official Scalev API v3 or hosted checkout URL adapter
  app.post('/api/scalev/orders', async (req, res) => {
    const body = req.body ?? {};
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
      res.status(result.httpStatus).json(result);
      return;
    }

    res.status(201).json(result);
  });

  // Lookup verified payment status (from Scalev webhook / API)
  app.get('/api/scalev/orders/:orderId', async (req, res) => {
    const orderId = req.params.orderId || '';
    const lookup = await lookupScalevOrderStatus(orderId);
    if (!lookup.found) {
      res.status(404).json({
        found: false,
        message: 'Status pesanan belum tercatat atau pembayaran belum terkonfirmasi.',
      });
      return;
    }
    res.json(lookup);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Prevent @vite/client from opening a dead WebSocket to :24678 behind the proxy
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code.replace(
          /transport\.connect\(createHMRHandler\(handleMessage\)\);/g,
          '/* HMR WebSocket disabled in proxy preview */',
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build belum tersedia.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ruang Ads server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
