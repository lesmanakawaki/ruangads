import { Mail, Phone, User } from 'lucide-react';

export interface BuyerFormValues {
  name: string;
  phone: string;
  email: string;
}

export interface BuyerFormErrors {
  name?: string;
  phone?: string;
  email?: string;
}

export function validateBuyerForm(values: BuyerFormValues): BuyerFormErrors {
  const errors: BuyerFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = 'Nama lengkap wajib diisi (minimal 2 karakter).';
  }

  const digits = values.phone.replace(/\D/g, '');
  const validIndonesianPhone =
    (digits.startsWith('08') || digits.startsWith('628') || digits.startsWith('8')) &&
    digits.length >= 9 &&
    digits.length <= 15;
  if (!validIndonesianPhone) {
    errors.phone = 'Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Masukkan alamat email aktif yang valid.';
  }

  return errors;
}

interface BuyerFormProps {
  values: BuyerFormValues;
  errors: BuyerFormErrors;
  onChange: (field: keyof BuyerFormValues, value: string) => void;
}

export function BuyerForm({ values, errors, onChange }: BuyerFormProps) {
  return (
    <section
      id="data-pembeli"
      className="scroll-mt-24 rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6"
    >
      <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#6E6760] uppercase">
        1 · DATA PEMBELI
      </p>
      <h2 className="mt-1 text-lg font-extrabold text-[#191512]">Data Pembeli</h2>
      <p className="mt-1 text-sm text-[#6E6760]">
        Tidak perlu alamat rumah karena Ruang Ads adalah produk digital.
      </p>

      <div className="mt-5 space-y-4">
        {/* Nama Lengkap */}
        <div>
          <label htmlFor="buyer-name" className="block text-sm font-bold text-[#191512]">
            Nama lengkap <span className="text-red-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6760]" />
            <input
              id="buyer-name"
              type="text"
              autoComplete="name"
              required
              placeholder="Contoh: Budi Santoso"
              value={values.name}
              onChange={(e) => onChange('name', e.target.value)}
              aria-invalid={Boolean(errors.name)}
              className={`w-full rounded-[10px] border bg-white py-3 pr-4 pl-10 text-sm text-[#191512] placeholder:text-[#9C948C] transition-colors focus:outline-none focus:ring-2 ${
                errors.name
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-[#191512]/20 focus:border-[#FF6B2B] focus:ring-[#FF6B2B]/15'
              }`}
            />
          </div>
          {errors.name && (
            <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.name}</p>
          )}
        </div>

        {/* Nomor WhatsApp */}
        <div>
          <label htmlFor="buyer-phone" className="block text-sm font-bold text-[#191512]">
            Nomor WhatsApp <span className="text-red-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6760]" />
            <input
              id="buyer-phone"
              type="tel"
              autoComplete="tel"
              required
              placeholder="Contoh: 081234567890"
              value={values.phone}
              onChange={(e) => onChange('phone', e.target.value)}
              aria-invalid={Boolean(errors.phone)}
              className={`w-full rounded-[10px] border bg-white py-3 pr-4 pl-10 text-sm text-[#191512] placeholder:text-[#9C948C] transition-colors focus:outline-none focus:ring-2 ${
                errors.phone
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-[#191512]/20 focus:border-[#FF6B2B] focus:ring-[#FF6B2B]/15'
              }`}
            />
          </div>
          {errors.phone && (
            <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.phone}</p>
          )}
        </div>

        {/* Alamat Email */}
        <div>
          <label htmlFor="buyer-email" className="block text-sm font-bold text-[#191512]">
            Alamat email <span className="text-red-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6760]" />
            <input
              id="buyer-email"
              type="email"
              autoComplete="email"
              required
              placeholder="nama@email.com"
              value={values.email}
              onChange={(e) => onChange('email', e.target.value)}
              aria-invalid={Boolean(errors.email)}
              className={`w-full rounded-[10px] border bg-white py-3 pr-4 pl-10 text-sm text-[#191512] placeholder:text-[#9C948C] transition-colors focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-[#191512]/20 focus:border-[#FF6B2B] focus:ring-[#FF6B2B]/15'
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.email}</p>
          )}
          <p className="mt-2 rounded-[10px] border border-[#191512]/10 bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#6E6760]">
            Pastikan email benar karena produk digital akan dikirim ke email pembeli setelah pembayaran terverifikasi.
          </p>
        </div>
      </div>
    </section>
  );
}
