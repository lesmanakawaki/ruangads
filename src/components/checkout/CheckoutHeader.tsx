import { Lock } from 'lucide-react';

interface CheckoutHeaderProps {
  onGoHome: () => void;
}

export function CheckoutHeader({ onGoHome }: CheckoutHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#191512]/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[528px] items-center justify-center gap-2 px-4 py-3 text-[13px] sm:px-0">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#191512] whitespace-nowrap">
          <Lock className="h-3.5 w-3.5 text-[#15803D]" strokeWidth={2.3} />
          <span>Checkout aman</span>
        </span>
        <span aria-hidden="true" className="text-[#9C948C]">
          ·
        </span>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
          aria-label="Kembali ke halaman Ruang Ads"
          className="rounded font-semibold text-[#6E6760] transition-colors hover:text-[#191512] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B]"
        >
          Ruang Ads
        </a>
      </div>
    </header>
  );
}
