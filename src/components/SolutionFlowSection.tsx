import {
  ArrowDown,
  CheckCircle2,
  Megaphone,
  MessageCircle,
  ShoppingBag,
  Truck,
  Wallet,
} from 'lucide-react';
import { SOLUTION_FLOW, type FlowStage } from '../data/ruangAds';
import { Reveal } from './Reveal';

const iconMap: Record<FlowStage['icon'], typeof ShoppingBag> = {
  shoppingBag: ShoppingBag,
  megaphone: Megaphone,
  messageCircle: MessageCircle,
  checkCircle: CheckCircle2,
  truck: Truck,
  wallet: Wallet,
};

export function SolutionFlowSection() {

  return (
    <section
      id="solusi"
      className="relative bg-[#0A0A0A] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[480px] px-5 sm:px-0">
        {/* Part 1: 6-Stage Business Flow */}
        <Reveal className="text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Solusi untuk Bisnis Fashion
          </p>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Kenalan dengan{' '}
            <span className="text-orange-gradient">Ruang Ads</span>
          </h2>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Ruang Ads adalah panduan belajar Meta Ads khusus untuk bisnis fashion. Di sini lo akan mempelajari bagaimana memasarkan produk menggunakan Facebook dan Instagram Ads, kemudian mengarahkan calon pembeli ke WhatsApp untuk melanjutkan proses penjualan.
          </p>
          <p className="mt-3 text-sm leading-[1.68] text-[#CCCCCC]">
            Materinya disusun berdasarkan pengalaman praktik menjalankan iklan dan bisnis fashion secara langsung. Lo bisa mempelajarinya secara bertahap dan mempraktikkannya sesuai kebutuhan bisnis lo.
          </p>
        </Reveal>

        <div className="mt-9 flex flex-col gap-2">
          {SOLUTION_FLOW.map((stage, idx) => {
            const Icon = iconMap[stage.icon];
            const isLast = idx === SOLUTION_FLOW.length - 1;

            return (
              <Reveal key={stage.step} delayMs={idx * 45} className="flex flex-col">
                <div
                  className={`flex items-center gap-4 rounded-2xl border p-4.5 transition-colors ${
                    isLast
                      ? 'border-[#FF6B2B]/55 bg-[#1B1009]'
                      : 'border-white/[0.09] bg-[#141414] hover:border-[#FF6B2B]/35'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      isLast
                        ? 'bg-[#FF6B2B] text-[#0A0A0A]'
                        : 'border border-white/10 bg-[#1C1C1C] text-[#FF6B2B]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#FF6B2B] uppercase tabular-nums">
                      Tahap {stage.step}
                    </span>
                    <h3 className="mt-0.5 text-base font-extrabold text-[#F5F5F5]">
                      {stage.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#9E9E9E] sm:text-[13px]">
                      {stage.caption}
                    </p>
                  </div>
                </div>

                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="flex justify-center py-0.5 text-[#FF6B2B]/70"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </div>
                )}
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
