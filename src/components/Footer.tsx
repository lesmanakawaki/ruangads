import { NAV_ITEMS } from '../data/ruangAds';
import { BrandLogo } from './Navbar';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0A0A0A] pt-10 pb-32">
      <div className="mx-auto max-w-[480px] px-5 text-center sm:px-0">
        <div className="flex flex-col items-center gap-5">
          <a href="#beranda" aria-label="Kembali ke beranda Ruang Ads">
            <BrandLogo variant="dark" />
          </a>

          <nav aria-label="Navigasi footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-semibold text-[#9E9E9E] transition-colors hover:text-[#FF6B2B] sm:text-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-7 border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-[#737373]">
          © 2026 Ruang Ads · Panduan belajar Meta Ads untuk bisnis fashion. Hasil setiap bisnis dapat berbeda.
        </div>
      </div>
    </footer>
  );
}
