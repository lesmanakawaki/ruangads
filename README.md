# Ruang Ads — Panduan Deploy ke Cloudflare

Aplikasi **Ruang Ads** mendukung **dua mode server** dari satu basis kode yang sama:
1. **Cloudflare Pages + Pages Functions (`functions/api/[[path]].ts`)** — berjalan 100% serverless di Cloudflare Pages (`*.pages.dev` atau domain custom) tanpa memerlukan VPS terpisah.
2. **Node.js + Express (`server.ts`)** — dipakai untuk development lokal (`npm run dev`), AI Studio, atau deploy via VPS + Cloudflare Tunnel (`npm start`).

Seluruh endpoint API tersedia otomatis di kedua mode:
- `GET /api/health` — Health check server
- `GET /api/checkout/config` — Konfigurasi checkout aman untuk frontend
- `POST /api/checkout/validate-coupon` — Validasi kupon `RAV50` ke Scalev API v3
- `POST /api/scalev/orders` — Pembuatan invoice QRIS / Transfer Bank Langsung (PayLink) langsung ke Scalev Storefront Checkout API
- `GET /api/scalev/orders/:orderId` — Cek status pesanan
- `POST /api/scalev/webhook` — Penerima webhook Scalev (verifikasi HMAC SHA-256) + notifikasi WhatsApp otomatis

---

## Opsi 1 (Direkomendasikan): Deploy Langsung ke Cloudflare Pages (`functions/api/[[path]].ts`)

Repo ini sudah dilengkapi folder `functions/api/[[path]].ts` sehingga **frontend (`dist/`) dan backend (`/api/*`) langsung aktif bersamaan di Cloudflare Pages**.

### Langkah Deploy di Cloudflare Pages
1. Masuk ke **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Pilih repositori project ini dan atur **Build configuration**:
   - **Framework preset:** `Vite` (atau `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Masuk ke **Settings → Environment variables** (untuk **Production** dan **Preview**) lalu tambahkan seluruh variabel di bawah:
   - **Backend Secrets (Encrypt / Secret):**
     - `SCALEV_API_KEY` *(Wajib — Business API Key dari Scalev)*
     - `SCALEV_STOREFRONT_API_KEY` *(Disarankan — key `sfpk_...` dari Storefront API Scalev)*
     - `SCALEV_STORE_UNIQUE_ID` *(Wajib)*
     - `SCALEV_PRODUCT_VARIANT_UNIQUE_ID` *(Wajib)*
     - `SCALEV_API_BASE_URL` = `https://api.scalev.com/v3`
     - `SCALEV_WEBHOOK_SECRET` *(Wajib sebelum menyimpan endpoint webhook di Scalev)*
     - `SCALEV_PAYMENT_METHOD_QRIS` = `qris`
     - `SCALEV_PAYMENT_METHOD_BANK_TRANSFER` = `bank_transfer`
     - `SCALEV_PROMO_CODE` = `RAV50`
     - `SCALEV_PROMO_DISCOUNT_AMOUNT` = `50000`
     - `SCALEV_PRODUCT_NAME` = `RUANG ADS`
     - Opsional WhatsApp gateway: `WA_GATEWAY_PROVIDER`, `WA_GATEWAY_API_KEY`, `WA_GATEWAY_URL`, `WA_PHONE_NUMBER_ID`
   - **Client Build Variables (`VITE_*`):**
     - `VITE_WHATSAPP_NUMBER` = `6285804151482`
     - `VITE_META_PIXEL_ID` *(opsional)*
4. **Simpan variabel lalu lakukan Retry deployment / Redeploy** agar build terbaru memakai seluruh `VITE_*` dan Pages Functions membaca seluruh secret `SCALEV_*`.

> **Catatan tentang state pesanan di Cloudflare Pages:**
> Karena Cloudflare Pages Functions berjalan serverless di edge isolates, penyimpanan in-memory (`orderStore`) tidak persisten jangka panjang lintas isolate/restart. Alur pembayaran utama tetap aman karena user langsung diarahkan ke invoice resmi Scalev (`redirect_url`), dan verifikasi kupon/order dieksekusi langsung ke API Scalev. Jika nanti butuh riwayat transaksi lokal persisten di Cloudflare, sambungkan `orderStore` ke Cloudflare D1 / KV.

---

## Opsi 2: Cloudflare Tunnel + Server Node.js (`server.ts`)

Jika ingin menjalankan backend Express Node.js di VPS/Container sendiri:
1. Siapkan server Node.js (**Node.js >= 22.18 / 24+** atau jalankan dengan `npx tsx server.ts`).
2. Jalankan:
   ```bash
   npm ci
   npm run build
   NODE_ENV=production PORT=3000 npm start
   ```
3. Hubungkan `http://localhost:3000` ke domain Anda lewat **Cloudflare Zero Trust → Networks → Tunnels**.
4. Aktifkan SSL/TLS mode **Full** atau **Full (strict)**.

---

## Pengaturan Domain, Cache & Webhook Scalev Setelah Deploy

1. **Verifikasi `/api/health` dan `/api/checkout/config` dulu** sebelum mengatur webhook di Scalev:
   - `https://domain-atau-pages-anda/api/health` harus mengembalikan `{"ok":true}`.
   - `https://domain-atau-pages-anda/api/checkout/config` harus mengembalikan `"mode":"scalev_api"`, `"promo":{"active":true,...}`, dan `"missingEnvVars":[]`.
2. **Webhook Scalev:**
   - Pastikan `SCALEV_WEBHOOK_SECRET` sudah dipasang di Environment Variables Cloudflare Pages dan sudah redeploy.
   - Buka dashboard Scalev → Webhook → arahkan URL ke:
     ```text
     https://domain-atau-pages-anda/api/scalev/webhook
     ```
   - Klik **Save Endpoint**.
3. **Cloudflare Cache & Security Rules (jika pakai custom domain di Cloudflare):**
   - Buat **Cache Rule**: `URI Path` **starts with** `/api/` → **Bypass cache**.
   - Jika mengaktifkan WAF / Bot Fight ketat, pastikan request `POST` ke `/api/scalev/webhook` dan `/api/checkout/validate-coupon` tidak tertahan JS Challenge.

---

## Checklist Verifikasi Setelah Live

1. Buka halaman utama → voucher `RAV50` otomatis berstatus **Terpasang** dengan harga promo `Rp99.000`.
2. Buka `/checkout?discount_code=RAV50` → tidak muncul error koneksi endpoint checkout server.
3. Uji submit metode **QRIS** → langsung redirect ke halaman invoice QRIS resmi Scalev (`Rp99.000`).
4. Uji submit metode **Transfer Bank Langsung** → langsung redirect ke Scalev PayLink (`Rp99.000`) dengan pilihan Virtual Account BCA, BNI, BRI, dan Mandiri.
5. Cek lint & build lokal:
   ```bash
   npm run lint
   npm run build
   ```
