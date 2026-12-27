import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { FAQ_ITEMS } from '../data/ruangAds';
import { Reveal } from './Reveal';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="faq" className="border-t border-white/[0.08] bg-[#0A0A0A] py-14 sm:py-16">
      <div className="mx-auto max-w-[480px] px-5 sm:px-0">
        <Reveal className="text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Tanya Jawab
          </p>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Pertanyaan yang <span className="text-orange-gradient">sering ditanyakan</span>
          </h2>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Biar makin yakin sebelum mulai belajar, cek penjelasan singkat soal materi dan sistem Ruang Ads di bawah ini.
          </p>
        </Reveal>

        <Reveal delayMs={60} className="mt-8 space-y-2.5">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl border transition-colors ${
                  isOpen
                    ? 'border-[#FF6B2B]/40 bg-[#181818]'
                    : 'border-white/[0.09] bg-[#141414] hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-[15px] font-bold leading-snug text-[#F5F5F5]">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isOpen
                        ? 'bg-[#FF6B2B] text-[#0A0A0A]'
                        : 'bg-white/[0.06] text-[#FF6B2B]'
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="h-4 w-4" strokeWidth={2.5} />
                    ) : (
                      <Plus className="h-4 w-4" strokeWidth={2.5} />
                    )}
                  </span>
                </button>

                <div
                  id={`faq-panel-${item.id}`}
                  role="region"
                  data-open={isOpen ? 'true' : 'false'}
                  className="accordion-panel"
                >
                  <div className="accordion-inner">
                    <div className="border-t border-white/[0.07] px-5 pt-3.5 pb-4.5 text-sm leading-[1.7] text-[#9E9E9E]">
                      {item.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
