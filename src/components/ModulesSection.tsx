import {
  BarChart3,
  BookOpen,
  Filter,
  MessageCircle,
  Settings,
  Target,
  TrendingUp,
  Truck,
  Video,
} from 'lucide-react';
import { MODULES, type ModuleItem } from '../data/ruangAds';
import { Reveal } from './Reveal';

const iconMap: Record<ModuleItem['icon'], typeof BookOpen> = {
  bookOpen: BookOpen,
  settings: Settings,
  target: Target,
  video: Video,
  filter: Filter,
  messageCircle: MessageCircle,
  truck: Truck,
  barChart: BarChart3,
  trendingUp: TrendingUp,
};

export function ModulesSection() {
  return (
    <section
      id="materi"
      className="border-t border-white/[0.08] bg-[#0A0A0A] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[480px] px-5 sm:px-0">
        <Reveal className="text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Materi Pembelajaran
          </p>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Apa yang Akan Lo Pelajari{' '}
            <span className="text-orange-gradient">di Ruang Ads?</span>
          </h2>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Disusun bertahap supaya lo mudah memahami alurnya dan langsung bisa mulai praktik sesuai kebutuhan bisnis lo.
          </p>
        </Reveal>

        <div className="mt-9 space-y-3">
          {MODULES.map((mod, idx) => {
            const Icon = iconMap[mod.icon];
            return (
              <Reveal key={mod.number} delayMs={idx * 35}>
                <article className="flex items-start gap-4 rounded-2xl border border-white/[0.09] bg-[#141414] p-5 transition-colors hover:border-[#FF6B2B]/35">
                  <div className="flex shrink-0 flex-col items-center gap-1.5 pt-0.5">
                    <span className="text-base font-extrabold text-[#FF6B2B] tabular-nums">
                      {mod.number}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6B2B]/12 text-[#FF6B2B]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#9E9E9E] uppercase tabular-nums">
                      {mod.tag}
                    </p>
                    <h3 className="mt-1 text-base font-extrabold leading-snug text-[#F5F5F5]">
                      {mod.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-[1.65] text-[#9E9E9E]">
                      {mod.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
