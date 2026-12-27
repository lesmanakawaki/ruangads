export interface NavItem {
  label: string;
  href: string;
}

export interface ProblemItem {
  id: string;
  title: string;
  description: string;
  icon: 'percent' | 'tag' | 'trendingDown' | 'target' | 'messageSquare';
}

export interface FlowStage {
  step: string;
  label: string;
  caption: string;
  icon: 'shoppingBag' | 'megaphone' | 'messageCircle' | 'checkCircle' | 'truck' | 'wallet';
}

export interface LearningStage {
  number: string;
  title: string;
  description: string;
  icon: 'calculator' | 'sliders' | 'messages' | 'packageCheck' | 'lineChart';
}

export interface ModuleItem {
  number: string;
  title: string;
  description: string;
  tag: string;
  icon:
    | 'bookOpen'
    | 'settings'
    | 'target'
    | 'video'
    | 'filter'
    | 'messageCircle'
    | 'truck'
    | 'barChart'
    | 'trendingUp';
}

export interface PortfolioItem {
  id: number;
  src: string;
  alt: string;
  category: string;
}

export interface ValueStackItem {
  title: string;
  detail: string;
  estimatedValue: number;
  estimatedValueLabel: string;
  type: 'pdf' | 'calculator' | 'video' | 'guide' | 'workbook' | 'whatsapp' | 'bonus';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * Konfigurasi nomor WhatsApp admin Ruang Ads (format internasional tanpa "+", contoh: "6281234567890").
 */
export const WHATSAPP_NUMBER = '6285804151482';

export const INSTAGRAM_HANDLE = '@achmadyani1';
export const INSTAGRAM_URL = 'https://www.instagram.com/achmadyani1/';

/**
 * URL halaman checkout berikutnya.
 */
export const CHECKOUT_URL = '/checkout';

export const BRAND_NAME = 'RUANG ADS';

export const VOUCHER = {
  code: 'RAV50',
  durationMinutes: 15,
  discountAmount: 50000,
  discountLabel: 'Rp50.000',
};

export const PRICING = {
  estimatedValueTotal: 1950000,
  estimatedValueTotalLabel: 'Rp1.950.000',
  compareAtPrice: 0,
  normalPrice: 149000,
  promoPrice: 99000,
  savings: 50000,
  compareAtPriceLabel: '',
  normalPriceLabel: 'Rp149.000',
  promoPriceLabel: 'Rp99.000',
  savingsLabel: 'Rp50.000',
};

export const FOLLOWER_HIGHLIGHT = {
  headline: 'LO NGGAK HARUS PUNYA FOLLOWER BANYAK UNTUK MULAI BERIKLAN!',
  points: [
    'Nggak perlu punya ribuan follower.',
    'Nggak harus punya riwayat penjualan.',
    'Nggak harus punya banyak ulasan atau rating produk.',
    'Nggak perlu menunggu akun ramai untuk mulai beriklan.',
  ],
  closing:
    'Bahkan, lo punya peluang mendapatkan penjualan sejak hari pertama beriklan, selama produk, penawaran, materi iklan, dan strategi yang digunakan tepat.',
};

export const BONUS_SHIPPING_PROFIT = {
  badge: 'BONUS KHUSUS',
  headline: 'JANGAN CUMA DAPAT UNTUNG DARI PRODUK, MAKSIMALKAN JUGA PROFIT DARI ONGKIR!',
  highlightAmount: 'Rp8–10 JUTA/BULAN',
  description:
    'Gue bakal kasih lo strategi untuk memaksimalkan keuntungan dari ongkir ekspedisi melalui pemanfaatan diskon dan selisih tarif dari pihak ekspedisi maupun agregator.',
  potentialNote:
    'Dengan strategi yang tepat, potensi keuntungan dari ongkir bisa mencapai sekitar Rp8–10 juta per bulan, tergantung jumlah paket yang lo kirim.',
  disclaimer:
    'Hasil bergantung pada volume pengiriman dan skema tarif yang tersedia—bukan jaminan keuntungan pasti untuk setiap pembeli.',
};

export const WHATSAPP_CONSULTATION_HIGHLIGHT = {
  eyebrow: 'GRATIS AKSES KONSULTASI VIA WHATSAPP',
  headline: 'SUDAH BELI RUANG ADS? LO BISA KONSULTASI LANGSUNG DENGAN GUE!',
  description:
    'Setelah membeli Ruang Ads, lo mendapatkan akses nomor WhatsApp gue untuk bertanya dan berkonsultasi jika mengalami kendala saat mempelajari atau mempraktikkan materi.',
  closing:
    'Jadi, lo punya tempat bertanya ketika membutuhkan arahan selama proses belajar.',
};

export const NAV_ITEMS: NavItem[] = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Solusi', href: '#solusi' },
  { label: 'Materi', href: '#materi' },
  { label: 'Profil', href: '#portofolio' },
  { label: 'Harga', href: '#penawaran' },
  { label: 'FAQ', href: '#faq' },
];

export const PROBLEMS: ProblemItem[] = [
  {
    id: 'bingung-dapat-pembeli',
    title: 'Bingung bagaimana cara mendapatkan pembeli.',
    description:
      'Sudah punya produk fashion, tapi masih bingung jalur promosi yang tepat biar produk dilihat lebih banyak calon pembeli.',
    icon: 'target',
  },
  {
    id: 'andalkan-marketplace',
    title: 'Masih mengandalkan penjualan dari marketplace.',
    description:
      'Ingin punya saluran penjualan tambahan supaya bisnis fashion lo nggak hanya bergantung pada satu tempat.',
    icon: 'percent',
  },
  {
    id: 'belum-tahu-fb-ig-ads',
    title: 'Belum tahu cara menjalankan Facebook dan Instagram Ads.',
    description:
      'Pengen mulai beriklan, tapi bingung urutan persiapan akun, struktur campaign, sampai mengatur anggarannya.',
    icon: 'tag',
  },
  {
    id: 'bingung-materi-iklan',
    title: 'Bingung membuat materi iklan yang menarik.',
    description:
      'Sudah coba promosi, tapi masih bingung menentukan angle dan materi kreatif yang bikin calon pembeli tertarik.',
    icon: 'messageSquare',
  },
  {
    id: 'belum-tahu-evaluasi',
    title: 'Sudah pernah beriklan, tapi belum tahu cara mengevaluasi hasilnya.',
    description:
      'Bingung membaca performa iklan, menghitung biaya iklan, dan tahu apakah penjualan benar-benar menguntungkan.',
    icon: 'trendingDown',
  },
];

export const TARGET_AUDIENCE_ITEMS: string[] = [
  'Pemula yang ingin mulai membangun bisnis fashion.',
  'Seller fashion yang ingin mendapatkan lebih banyak calon pembeli.',
  'Reseller yang ingin mengembangkan penjualan.',
  'Pemilik brand fashion.',
  'Seller marketplace yang ingin memperluas saluran penjualan.',
  'Pelaku bisnis fashion yang ingin belajar menjalankan iklan sendiri.',
];

export const SOLUTION_FLOW: FlowStage[] = [
  {
    step: '01',
    label: 'Siapkan Fondasi & Materi',
    caption: 'Biar produk fashion lo siap dipromosikan lewat iklan yang menarik perhatian.',
    icon: 'shoppingBag',
  },
  {
    step: '02',
    label: 'Jalankan Meta Ads',
    caption: 'Atur campaign Facebook & Instagram Ads untuk menjangkau lebih banyak calon pembeli.',
    icon: 'megaphone',
  },
  {
    step: '03',
    label: 'Lanjutkan di WhatsApp',
    caption: 'Arahkan calon pembeli ke chat WhatsApp supaya proses penjualan lebih personal.',
    icon: 'messageCircle',
  },
  {
    step: '04',
    label: 'Evaluasi Hasil & Profit',
    caption: 'Pantau performa iklan dan laporan penjualan agar bisnis tetap terkontrol.',
    icon: 'wallet',
  },
];

export const MENTOR_PROFILE = {
  name: 'Achmad Yani',
  role: 'Business Owner',
  highlight: '~9 Tahun Menjalankan Bisnis Fashion',
  imageSrc: '/assets/images/achmad-yani-hd.jpg',
  imageAlt: 'Achmad Yani pembuat Ruang Ads di depan laptop',
  paragraphs: [
    'Gue sudah menjalankan bisnis fashion selama kurang lebih 9 tahun. Perjalanan gue dimulai sejak 2017, ketika mulai berjualan secara organik melalui grup jual beli Facebook.',
    'Pada tahun 2020, gue mulai menggunakan Facebook dan Instagram Ads untuk mengembangkan penjualan bisnis.',
    'Saat ini, bisnis yang gue jalankan memiliki rata-rata omzet sekitar Rp300–400 juta per bulan, bahkan bisa mencapai sekitar Rp600 juta pada periode high season.',
  ],
  pillars: [
    {
      value: '~9 Tahun',
      label: 'Menjalankan bisnis fashion sejak 2017, dimulai dari berjualan di grup jual beli Facebook.',
    },
    {
      value: 'Sejak 2020',
      label: 'Mulai menggunakan Facebook dan Instagram Ads untuk mengembangkan penjualan.',
    },
    {
      value: 'Rp300–400 Juta',
      label: 'Rata-rata omzet bulanan, dengan omzet mencapai sekitar Rp600 juta pada periode high season.',
    },
  ],
};

export const LEARNING_STAGES: LearningStage[] = [
  {
    number: '01',
    title: 'Persiapan sebelum menjalankan Meta Ads.',
    description: 'Siapkan kebutuhan dasar produk dan aset iklan sebelum mulai beriklan.',
    icon: 'calculator',
  },
  {
    number: '02',
    title: 'Membuat materi iklan dan menentukan angle promosi.',
    description: 'Susun sudut pandang promosi dan materi iklan yang relevan buat calon pembeli.',
    icon: 'sliders',
  },
  {
    number: '03',
    title: 'Membuat dan mengatur campaign Facebook dan Instagram Ads.',
    description: 'Langkah praktis menyiapkan campaign agar iklan berjalan terarah.',
    icon: 'messages',
  },
  {
    number: '04',
    title: 'Mengarahkan calon pembeli ke WhatsApp.',
    description: 'Alur calon pembeli dari melihat iklan sampai masuk ke chat WhatsApp.',
    icon: 'packageCheck',
  },
  {
    number: '05',
    title: 'Mengelola anggaran dan mengevaluasi performa iklan.',
    description: 'Atur budget dengan terukur lalu baca hasil iklan yang sudah berjalan.',
    icon: 'lineChart',
  },
];

export const MODULES: ModuleItem[] = [
  {
    number: '01',
    title: 'Persiapan sebelum menjalankan Meta Ads.',
    description:
      'Memahami langkah persiapan awal sebelum mulai mengeluarkan anggaran iklan untuk produk fashion lo.',
    tag: 'Materi 01',
    icon: 'bookOpen',
  },
  {
    number: '02',
    title: 'Membuat materi iklan dan menentukan angle promosi.',
    description:
      'Cara menyiapkan angle promosi dan materi iklan yang menarik perhatian calon pembeli di Facebook & Instagram.',
    tag: 'Materi 02',
    icon: 'video',
  },
  {
    number: '03',
    title: 'Membuat dan mengatur campaign Facebook dan Instagram Ads.',
    description:
      'Panduan bertahap membuat dan mengatur struktur campaign Meta Ads secara praktis.',
    tag: 'Materi 03',
    icon: 'target',
  },
  {
    number: '04',
    title: 'Mengarahkan calon pembeli ke WhatsApp.',
    description:
      'Mengatur alur dari iklan menuju WhatsApp agar lo lebih mudah melanjutkan proses penjualan.',
    tag: 'Materi 04',
    icon: 'messageCircle',
  },
  {
    number: '05',
    title: 'Mengelola anggaran dan mengevaluasi performa iklan.',
    description:
      'Belajar mengatur anggaran iklan dan membaca performa campaign yang sudah berjalan.',
    tag: 'Materi 05',
    icon: 'barChart',
  },
  {
    number: '06',
    title: 'Memahami laporan penjualan dan keuntungan bisnis.',
    description:
      'Mencatat dan membaca laporan penjualan supaya lo paham kondisi keuntungan bisnis lo secara nyata.',
    tag: 'Materi 06',
    icon: 'trendingUp',
  },
];

export const PROFILE_PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 1,
    src: '/assets/images/portfolio-1.jpg',
    alt: 'Dokumentasi Bisnis Fashion',
    category: 'Bisnis Fashion',
  },
  {
    id: 2,
    src: '/assets/images/portfolio-2.jpg',
    alt: 'Contoh Materi Iklan Fashion',
    category: 'Materi Iklan Fashion',
  },
  {
    id: 3,
    src: '/assets/images/portfolio-3.jpg',
    alt: 'Catatan Performa 30 Hari',
    category: 'Dokumentasi Iklan',
  },
];

export const TESTIMONIAL_PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 4,
    src: '/assets/images/portfolio-4.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
  {
    id: 5,
    src: '/assets/images/portfolio-5.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
  {
    id: 6,
    src: '/assets/images/portfolio-6.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
  {
    id: 7,
    src: '/assets/images/portfolio-7.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
  {
    id: 8,
    src: '/assets/images/portfolio-8.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
  {
    id: 9,
    src: '/assets/images/portfolio-9.jpg',
    alt: 'Bukti Transaksi Besar',
    category: 'Transaksi Besar',
  },
];

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  ...PROFILE_PORTFOLIO_ITEMS,
  ...TESTIMONIAL_PORTFOLIO_ITEMS,
];

export const INCLUDED_FACILITIES: Array<{
  title: string;
  detail: string;
  type: ValueStackItem['type'];
}> = [
  {
    title: 'PDF panduan Ruang Ads.',
    detail: 'Panduan lengkap yang bisa lo baca dan pelajari secara bertahap.',
    type: 'pdf',
  },
  {
    title: 'Video tutorial.',
    detail: 'Penjelasan langkah demi langkah lewat video biar lebih gampang diikuti.',
    type: 'video',
  },
  {
    title: 'Template campaign Meta Ads.',
    detail: 'Membantu persiapan dan pengaturan campaign tanpa bingung mulai dari nol.',
    type: 'guide',
  },
  {
    title: 'Template laporan keuntungan bisnis.',
    detail: 'Membantu lo mencatat hasil penjualan dan mengevaluasi keuntungan bisnis.',
    type: 'calculator',
  },
  {
    title: 'Akses konsultasi gratis melalui WhatsApp.',
    detail: 'Tempat lo bertanya langsung ke gue saat nemu kendala belajar atau praktik.',
    type: 'whatsapp',
  },
  {
    title: 'Bonus strategi optimasi profit ongkir ekspedisi.',
    detail: 'Cara memaksimalkan keuntungan dari diskon dan selisih tarif ongkir ekspedisi.',
    type: 'bonus',
  },
];

export const VALUE_STACK_ITEMS: ValueStackItem[] = [
  {
    title: 'Panduan PDF Ruang Ads',
    detail: 'Panduan belajar Meta Ads khusus bisnis fashion yang bisa dibaca bertahap.',
    estimatedValue: 400000,
    estimatedValueLabel: 'Rp400.000',
    type: 'pdf',
  },
  {
    title: 'Video Tutorial Meta Ads',
    detail: 'Penjelasan langkah demi langkah lewat video agar lebih mudah diikuti pemula.',
    estimatedValue: 400000,
    estimatedValueLabel: 'Rp400.000',
    type: 'video',
  },
  {
    title: 'Template Campaign Meta Ads',
    detail: 'Membantu persiapan dan pengaturan campaign tanpa bingung mulai dari nol.',
    estimatedValue: 150000,
    estimatedValueLabel: 'Rp150.000',
    type: 'guide',
  },
  {
    title: 'Template Laporan Keuntungan Bisnis',
    detail: 'Membantu mencatat hasil penjualan dan mengevaluasi keuntungan bisnis.',
    estimatedValue: 100000,
    estimatedValueLabel: 'Rp100.000',
    type: 'calculator',
  },
  {
    title: 'Konsultasi Gratis via WhatsApp',
    detail: 'Akses bertanya langsung ke gue saat nemu kendala belajar atau praktik.',
    estimatedValue: 300000,
    estimatedValueLabel: 'Rp300.000',
    type: 'whatsapp',
  },
  {
    title: 'BONUS Strategi Memaksimalkan Profit Ongkir dan Diskon Ekspedisi',
    detail: 'Cara memaksimalkan keuntungan dari diskon dan selisih tarif ongkir ekspedisi.',
    estimatedValue: 600000,
    estimatedValueLabel: 'Rp600.000',
    type: 'bonus',
  },
];

export const PRICING_CHECKLIST: string[] = VALUE_STACK_ITEMS.map((item) => item.title);

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'cocok-pemula',
    question: 'Apakah Ruang Ads cocok untuk pemula?',
    answer:
      'Ya. Materi disusun agar bisa dipelajari secara bertahap, termasuk oleh pemula yang baru mengenal Meta Ads.',
  },
  {
    id: 'punya-brand-sendiri',
    question: 'Apakah harus punya brand fashion sendiri?',
    answer:
      'Tidak. Lo bisa memasarkan produk fashion melalui berbagai model bisnis, termasuk reseller maupun brand sendiri.',
  },
  {
    id: 'harus-marketplace',
    question: 'Apakah harus sudah berjualan di marketplace?',
    answer:
      'Tidak. Materi ini berfokus pada pemasaran produk fashion menggunakan Facebook dan Instagram Ads.',
  },
  {
    id: 'isi-yang-didapat',
    question: 'Apa saja yang didapatkan setelah membeli?',
    answer:
      'Lo mendapatkan PDF panduan, video tutorial, template campaign, template laporan keuntungan bisnis, bonus strategi optimasi profit ongkir, dan akses konsultasi gratis melalui WhatsApp.',
  },
  {
    id: 'bisa-konsultasi',
    question: 'Apakah bisa konsultasi setelah membeli?',
    answer:
      'Bisa. Lo mendapatkan akses konsultasi gratis melalui WhatsApp untuk bertanya seputar materi dan kendala saat praktik.',
  },
];

export const WA_TOPICS = [
  {
    id: 'materi',
    label: 'Tanya kecocokan buat bisnis fashion gue',
    template:
      'Halo Bang Achmad, gue tertarik belajar Meta Ads lewat Ruang Ads (Rp149.000). Mau tanya dulu, apakah materinya cocok buat kondisi bisnis fashion gue saat ini?',
  },
  {
    id: 'akses',
    label: 'Tanya isi paket & bonus ongkir',
    template:
      'Halo Bang Achmad, gue mau ambil Ruang Ads (Rp149.000). Boleh info apa saja yang didapat termasuk bonus strategi optimasi profit ongkir?',
  },
  {
    id: 'pemula',
    label: 'Baru mau mulai belajar Meta Ads',
    template:
      'Halo Bang Achmad, gue pemula dan belum pernah menjalankan Meta Ads sebelumnya. Mau tanya panduan belajar di Ruang Ads dimulai dari mana?',
  },
];
