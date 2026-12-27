import { ArrowRight } from 'lucide-react';
import { BRAND_NAME } from '../data/ruangAds';
import { useScrolled } from '../hooks/useUi';

interface NavbarProps {
  onGetAccess: () => void;
}

export function BrandLogo({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const isDark = variant === 'dark';
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${
          isDark
            ? 'bg-[#FF6B2B] text-[#0A0A0A]'
            : 'bg-gradient-to-br from-[#1769FF] to-[#1046A8]'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <rect x="4" y="4" width="7" height="7" rx="2" fill="currentColor" />
          <rect
            x="13"
            y="4"
            width="7"
            height="7"
            rx="2"
            fill={isDark ? '#0A0A0A' : '#22B8E8'}
            opacity={isDark ? '0.65' : '1'}
          />
          <rect x="4" y="13" width="16" height="7" rx="2" fill="currentColor" opacity="0.9" />
        </svg>
      </span>
      <span
        className={`text-lg font-extrabold tracking-tight ${
          isDark ? 'text-white' : 'text-[#142B4A]'
        }`}
      >
        {BRAND_NAME}
      </span>
    </span>
  );
}

export function Navbar({ onGetAccess }: NavbarProps) {
  const scrolled = useScrolled(14);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#DCE8F8] bg-white/95 shadow-[0_8px_28px_-14px_rgba(20,43,74,0.14)] backdrop-blur-md'
          : 'border-b border-[#DCE8F8]/60 bg-white/92 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center px-5 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          data-scalev-scroll="checkout"
          onClick={onGetAccess}
          className="group inline-flex w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1769FF] px-6 py-3 text-sm font-extrabold whitespace-nowrap text-white shadow-cta transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1046A8] active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769FF] focus-visible:ring-offset-2 sm:w-auto sm:min-w-[220px] sm:text-[15px]"
        >
          <span>Amankan Produk</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </header>
  );
}
