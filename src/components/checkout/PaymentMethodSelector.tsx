import { Building2, QrCode, ShieldCheck } from 'lucide-react';
import { PAYMENT_METHODS } from '../../config/checkout';

export type PaymentMethodId = 'qris' | 'bank_transfer';

interface PaymentMethodSelectorProps {
  selected: PaymentMethodId;
  onSelect: (method: PaymentMethodId) => void;
}

export function PaymentMethodSelector({ selected, onSelect }: PaymentMethodSelectorProps) {
  return (
    <section className="rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6">
      <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#6E6760] uppercase">
        2 · METODE PEMBAYARAN
      </p>
      <h2 className="mt-1 text-lg font-extrabold text-[#191512]">Metode Pembayaran</h2>
      <p className="mt-1 text-sm text-[#6E6760]">
        Pilih metode pembayaran. Instruksi QRIS atau transfer bank resmi akan dibuat otomatis setelah pesanan dikirim.
      </p>

      <div role="radiogroup" aria-label="Pilih metode pembayaran" className="mt-4 space-y-2.5">
        {PAYMENT_METHODS.map((method) => {
          const active = selected === method.id;
          const Icon = method.id === 'qris' ? QrCode : Building2;

          return (
            <button
              key={method.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(method.id)}
              className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#FF6B2B] bg-[#FFF6F0] ring-1 ring-[#FF6B2B]'
                  : 'border-[#191512]/[0.14] bg-white hover:border-[#FF6B2B]/50 hover:bg-[#FAF8F5]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  active ? 'border-[#FF6B2B]' : 'border-[#191512]/25'
                }`}
              >
                {active && <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B2B]" />}
              </span>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#191512]/10 bg-white text-[#D94E14]">
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-extrabold text-[#191512]">{method.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6E6760] sm:text-[13px]">
                  {method.subtitle}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#D94E14]">
                  {method.note}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#191512]/10 bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-medium text-[#6E6760]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
        <span>
          Transaksi menggunakan sistem pembayaran resmi yang terenkripsi — seluruh pembayaran diverifikasi otomatis.
        </span>
      </div>
    </section>
  );
}
