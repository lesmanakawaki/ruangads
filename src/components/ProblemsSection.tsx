import {
  ArrowRight,
  CheckCircle2,
  MessageSquareWarning,
  Percent,
  Tag,
  Target,
  TrendingDown,
} from 'lucide-react';
import { PROBLEMS, TARGET_AUDIENCE_ITEMS, type ProblemItem } from '../data/ruangAds';
import { Reveal } from './Reveal';

const iconMap: Record<ProblemItem['icon'], typeof Percent> = {
  percent: Percent,
  tag: Tag,
  trendingDown: TrendingDown,
  target: Target,
  messageSquare: MessageSquareWarning,
};

export function ProblemsSection() {
  return (
    <section className="relative bg-[#0A0A0A] py-14 sm:py-16">
      <div className="mx-auto max-w-[480px] px-5 sm:px-0">
        <Reveal className="text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Tantangan Jualan Fashion
          </p>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Pengen Jualan Fashion,{' '}
            <span className="text-orange-gradient">
              Tapi Masih Bingung Cara Mendapatkan Pembeli?
            </span>
          </h2>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Punya produk fashion saja belum cukup. Lo juga perlu tahu cara memasarkannya agar bisa menjangkau lebih banyak calon pembeli. Beberapa kendala yang mungkin sering lo alami:
          </p>
        </Reveal>

        <div className="mt-9 space-y-3.5">
          {PROBLEMS.map((item, idx) => {
            const Icon = iconMap[item.icon];
            const stepNumber = String(idx + 1).padStart(2, '0');

            return (
              <Reveal key={item.id} delayMs={idx * 45}>
                <article className="flex items-start gap-4 rounded-2xl border border-white/[0.09] bg-[#141414] p-5 transition-colors hover:border-[#FF6B2B]/35">
                  <div className="flex shrink-0 flex-col items-center gap-1.5 pt-0.5">
                    <span className="text-base font-extrabold text-[#FF6B2B] tabular-nums">
                      {stepNumber}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6B2B]/12 text-[#FF6B2B]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-extrabold leading-snug text-[#F5F5F5]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-[1.65] text-[#9E9E9E]">
                      {item.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delayMs={100} className="mt-6">
          <div className="rounded-2xl border border-[#FF6B2B]/30 bg-[#19100B] p-5">
            <p className="text-sm font-medium leading-[1.7] text-[#E5E5E5]">
              Kalau lo lagi ngadepin kendala-kendala di atas, berarti ini waktu yang pas buat mulai belajar Meta Ads.
            </p>

            <div className="mt-4 border-t border-white/[0.08] pt-4">
              <h3 className="text-base font-extrabold leading-snug text-white">
                Ruang Ads Cocok Buat Siapa?
              </h3>
              <ul className="mt-3 space-y-2.5">
                {TARGET_AUDIENCE_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-[1.6] text-[#E5E5E5]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3.5 text-xs font-semibold leading-relaxed text-[#CCCCCC]">
                Nggak harus sudah pernah menjalankan Meta Ads sebelumnya. Lo bisa mulai belajar dari dasar.
              </p>
            </div>

            <a
              href="#solusi"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#FF6B2B] transition-colors hover:text-[#FF8A4C]"
            >
              <span>Kenalan dengan Ruang Ads</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
