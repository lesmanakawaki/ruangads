import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { CHECKOUT_FAQ } from '../../config/checkout';

export function CheckoutFaq() {
  const [openId, setOpenId] = useState<string | null>(CHECKOUT_FAQ[0]?.id ?? null);

  return (
    <section className="rounded-xl border border-[#191512]/[0.12] bg-white p-5 shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-6">
      <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#6E6760] uppercase">
        TANYA JAWAB
      </p>
      <h2 className="mt-1 text-lg font-extrabold text-[#191512]">Pertanyaan Seputar Pembayaran</h2>
      <div className="mt-4 space-y-2.5">
        {CHECKOUT_FAQ.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-[10px] border border-[#191512]/[0.1] bg-white transition-colors"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <span className="text-sm font-bold text-[#191512]">{item.question}</span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF2EB] text-[#D94E14]">
                  {isOpen ? (
                    <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  ) : (
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                </span>
              </button>
              <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                <div className="accordion-inner">
                  <p className="border-t border-[#191512]/[0.08] px-4 pt-3 pb-4 text-sm leading-relaxed text-[#6E6760]">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
