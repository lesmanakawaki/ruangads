export interface UpsellItemConfig {
  enabled: boolean;
  id: string;
  title: string;
  description: string;
  normalPrice: number;
  price: number;
}

export const CHECKOUT_ROUTE = '/checkout';
export const CHECKOUT_STATUS_ROUTE = '/checkout/status';

export type CouponSource = 'scalev_live' | 'env_config' | 'unconfigured';

export interface VerifiedVoucher {
  code: string;
  discountAmount: number;
  totalAmount: number;
  source: 'scalev_live' | 'env_config';
  message?: string;
}

/**
 * Konfigurasi produk & checkout Ruang Ads (frontend public config).
 * Jangan simpan API key atau secret Scalev di file ini — gunakan environment variable server (.env).
 */
export const CHECKOUT_PRODUCT = {
  name: 'RUANG ADS',
  subtitle: 'Panduan Praktis Facebook & Instagram Ads untuk Bisnis Fashion',
  description:
    'Panduan praktis belajar Facebook dan Instagram Ads khusus bisnis fashion—mulai dari persiapan iklan, materi promosi, pengaturan campaign, mengarahkan calon pembeli ke WhatsApp, evaluasi performa & laporan keuntungan, bonus strategi ongkir, dan akses konsultasi gratis via WhatsApp.',
  compareAtPrice: 0,
  normalPrice: 149000,
  promoPrice: 99000,
  savings: 50000,
  items: [
    'Panduan PDF Ruang Ads',
    'Video Tutorial Meta Ads',
    'Template Campaign Meta Ads',
    'Template Laporan Keuntungan Bisnis',
    'Akses Konsultasi Gratis via WhatsApp',
    'BONUS Strategi Optimasi Profit Ongkir Ekspedisi',
  ],
};

/**
 * Nomor WhatsApp customer support (tanpa "+" dan spasi).
 */
export const SUPPORT_WHATSAPP_NUMBER =
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') ||
  '6285804151482';

/**
 * URL checkout Scalev resmi (opsional sebagai fallback langsung dari client bila dikonfigurasi).
 * Untuk alur paling aman, gunakan SCALEV_API_KEY atau SCALEV_CHECKOUT_URL di server (.env).
 */
export const PUBLIC_SCALEV_CHECKOUT_URL =
  (import.meta.env.VITE_SCALEV_CHECKOUT_URL as string | undefined)?.trim() || '';

/**
 * Meta Pixel ID (isi di environment variable VITE_META_PIXEL_ID).
 */
export const META_PIXEL_ID =
  (import.meta.env.VITE_META_PIXEL_ID as string | undefined)?.trim() || '';

/**
 * Konfigurasi Upsell / Order Bump.
 * Dinonaktifkan secara default karena belum ada produk tambahan Ruang Ads yang disiapkan.
 */
export const UPSELL_CONFIG: UpsellItemConfig = {
  enabled: false,
  id: '',
  title: '',
  description: '',
  normalPrice: 0,
  price: 0,
};

export const PAYMENT_METHODS = [
  {
    id: 'qris' as const,
    label: 'QRIS',
    subtitle: 'Bayar instan lewat m-banking atau e-wallet (BCA, Mandiri, BRI, GoPay, OVO, Dana, ShopeePay).',
    note: 'Kode QR resmi dibuat otomatis oleh sistem setelah tombol bayar ditekan.',
  },
  {
    id: 'bank_transfer' as const,
    label: 'Transfer Bank Langsung',
    subtitle: 'Virtual Account atau transfer bank sesuai metode pembayaran resmi yang tersedia.',
    note: 'Nomor rekening / Virtual Account resmi ditampilkan langsung pada halaman invoice.',
  },
];

export const CHECKOUT_FAQ = [
  {
    id: 'metode-bayar',
    question: 'Metode pembayaran apa saja yang tersedia?',
    answer:
      'Pembayaran mendukung QRIS dan Transfer Bank Langsung yang diproses secara resmi dan terenkripsi. Instruksi pembayaran tampil langsung pada halaman invoice setelah pesanan dibuat.',
  },
  {
    id: 'pengiriman-produk',
    question: 'Kapan dan lewat mana materi Ruang Ads dikirim?',
    answer:
      'Setelah pembayaran terkonfirmasi berhasil, akses produk digital akan dikirimkan otomatis ke alamat email yang lo isi. Pastikan alamat email sudah benar sebelum melanjutkan pembayaran.',
  },
  {
    id: 'email-salah',
    question: 'Bagaimana kalau gue salah ketik alamat email?',
    answer:
      'Kalau sudah terlanjur melakukan transaksi dengan email yang keliru, segera hubungi gue lewat tombol DM Instagram di halaman ini dengan menyertakan nomor pesanan lo.',
  },
  {
    id: 'pembayaran-pending',
    question: 'Sudah bayar tetapi status masih menunggu?',
    answer:
      'Sistem menunggu konfirmasi pembayaran otomatis. Tunggu beberapa saat lalu tekan tombol Cek Status Pembayaran pada halaman status pesanan, atau DM Instagram kalau belum berubah.',
  },
  {
    id: 'tanpa-alamat',
    question: 'Kenapa tidak diminta alamat rumah?',
    answer:
      'Karena Ruang Ads adalah produk digital (PDF panduan, video tutorial, template campaign, template laporan keuntungan bisnis, bonus strategi optimasi profit ongkir, dan akses konsultasi gratis WhatsApp), jadi tidak memerlukan pengiriman fisik.',
  },
];

export function formatRupiahId(value: number): string {
  return 'Rp' + Math.max(0, Math.round(value)).toLocaleString('id-ID');
}
