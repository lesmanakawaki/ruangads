import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, UserCheck, X } from 'lucide-react';
import {
  MENTOR_PROFILE,
  PROFILE_PORTFOLIO_ITEMS,
  TESTIMONIAL_PORTFOLIO_ITEMS,
  type PortfolioItem,
} from '../data/ruangAds';
import { Reveal } from './Reveal';

const AUTOPLAY_MS = 3800;

interface LightboxState {
  items: PortfolioItem[];
  index: number;
}

interface ImageSliderProps {
  items: PortfolioItem[];
  ariaLabel: string;
  autoplay?: boolean;
  isLightboxOpen: boolean;
  failedImages: Record<number, boolean>;
  onImageError: (id: number) => void;
  onOpenLightbox: (items: PortfolioItem[], index: number) => void;
}

function ImageSlider({
  items,
  ariaLabel,
  autoplay = true,
  isLightboxOpen,
  failedImages,
  onImageError,
  onOpenLightbox,
}: ImageSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const total = items.length;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    if (!autoplay || total < 2 || paused || isLightboxOpen) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIndex((prev) => (prev + 1) % total);
      }
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplay, total, paused, isLightboxOpen, activeIndex]);

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const activeItem = items[activeIndex];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] shadow-soft-dark">
        <div
          className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {items.map((item, idx) => (
            <div key={item.id} className="w-full shrink-0 p-3.5 sm:p-4">
              {failedImages[item.id] ? (
                <div className="flex h-[280px] w-full flex-col items-center justify-center gap-2 rounded-xl bg-[#0D0D0D] p-6 text-center text-[#9E9E9E] sm:h-[340px]">
                  <ImageOff className="h-8 w-8 text-[#FF6B2B]/60" />
                  <p className="text-sm font-semibold text-white">{item.alt}</p>
                  <p className="text-xs">Gambar tidak dapat dimuat saat ini.</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenLightbox(items, idx)}
                  aria-label={`Perbesar ${item.alt}`}
                  className="group relative flex h-[300px] w-full cursor-zoom-in items-center justify-center rounded-xl bg-[#0E0E0E] p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B] sm:h-[360px]"
                >
                  <img
                    src={item.src}
                    alt={`${item.alt} ${total > 3 ? idx + 1 : ''}`.trim()}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => onImageError(item.id)}
                    className="max-h-full max-w-full rounded-lg object-contain"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#141414]/95 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors group-hover:border-[#FF6B2B] group-hover:bg-[#FF6B2B] group-hover:text-[#0A0A0A]">
                    <Maximize2 className="h-3.5 w-3.5" />
                    Perbesar
                  </span>
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={goPrev}
          aria-label={`${ariaLabel} sebelumnya`}
          className="absolute top-1/2 left-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141414]/90 text-white shadow-md transition-colors hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-[#0A0A0A]"
        >
          <ChevronLeft className="h-4.5 w-4.5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label={`${ariaLabel} berikutnya`}
          className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141414]/90 text-white shadow-md transition-colors hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-[#0A0A0A]"
        >
          <ChevronRight className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-3">
          <div>
            <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FF6B2B] uppercase">
              {activeItem.category}
            </p>
            <p className="text-sm font-bold text-white">{activeItem.alt}</p>
          </div>
          <span className="text-xs font-extrabold text-[#FF8A4C] tabular-nums">
            {activeIndex + 1} / {total}
          </span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={ariaLabel}
        className="mt-4 flex flex-wrap items-center justify-center gap-2"
      >
        {items.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Slide ${idx + 1}: ${item.alt}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                active ? 'w-7 bg-[#FF6B2B]' : 'w-2 bg-white/20 hover:bg-[#FF6B2B]/60'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

export function PortfolioSection() {
  const [mentorImgFailed, setMentorImgFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [selectedProfileIdx, setSelectedProfileIdx] = useState(0);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
      if (event.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null,
        );
      }
      if (event.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null,
        );
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [lightbox]);

  const markFailed = (id: number) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const openLightbox = (items: PortfolioItem[], index: number) => {
    setLightbox({ items, index });
  };

  const activeLightboxItem = lightbox ? lightbox.items[lightbox.index] : null;
  const activeProfileItem = PROFILE_PORTFOLIO_ITEMS[selectedProfileIdx] ?? PROFILE_PORTFOLIO_ITEMS[0];

  return (
    <section
      id="portofolio"
      className="relative border-t border-white/[0.08] bg-[#0A0A0A] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[480px] px-5 sm:px-0">
        {/* PART 0: Profil & Kredibilitas (Achmad Yani — Business Owner) */}
        <div id="tentang" className="pb-14">
          <Reveal className="text-center">
            <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
              Pengalaman &amp; Kredibilitas
            </p>
            <h2 className="mt-3 text-balance text-[clamp(1.65rem,6vw,2.2rem)] font-extrabold leading-[1.16] tracking-[-0.03em] text-[#F5F5F5]">
              Belajar dari Pengalaman{' '}
              <span className="text-orange-gradient">
                Menjalankan Bisnis Fashion Secara Langsung.
              </span>
            </h2>
          </Reveal>

          <Reveal delayMs={70} className="mt-8">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]">
              {mentorImgFailed ? (
                <div className="flex aspect-[623/748] w-full flex-col items-center justify-center gap-3 p-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF6B2B]/15 text-[#FF6B2B]">
                    <UserCheck className="h-8 w-8" />
                  </div>
                  <p className="text-lg font-bold text-white">{MENTOR_PROFILE.name}</p>
                  <p className="text-sm text-[#9E9E9E]">{MENTOR_PROFILE.role}</p>
                </div>
              ) : (
                <img
                  src={MENTOR_PROFILE.imageSrc}
                  alt={MENTOR_PROFILE.imageAlt}
                  width={1246}
                  height={1496}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setMentorImgFailed(true)}
                  className="block h-auto w-full"
                />
              )}

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#181818] px-5 py-3.5">
                <div>
                  <p className="text-base font-extrabold text-white">
                    {MENTOR_PROFILE.name}
                  </p>
                  <p className="text-xs font-medium text-[#9E9E9E]">
                    {MENTOR_PROFILE.role}
                  </p>
                </div>
                <span className="max-w-[175px] text-right text-xs font-extrabold leading-snug text-[#FF6B2B] tabular-nums">
                  {MENTOR_PROFILE.highlight}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3.5 text-[15px] leading-[1.72] text-[#9E9E9E]">
              {MENTOR_PROFILE.paragraphs.map((paragraph, index) => (
                <p key={index} className={index === 0 ? 'font-semibold text-[#F5F5F5]' : ''}>
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-6 space-y-2.5">
              {MENTOR_PROFILE.pillars.map((pillar) => (
                <div
                  key={pillar.value}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.09] bg-[#141414] px-4 py-3.5"
                >
                  <p className="shrink-0 text-base font-extrabold text-[#FF6B2B] tabular-nums">
                    {pillar.value}
                  </p>
                  <p className="text-right text-xs leading-relaxed text-[#CCCCCC] sm:text-sm">
                    {pillar.label}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* PART 1: Dokumentasi Bisnis & Performa Iklan */}
        <Reveal className="border-t border-white/[0.08] pt-14 text-center">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#FF6B2B] uppercase">
            Bukti Praktik &amp; Dokumentasi
          </p>
          <h3 className="mt-3 text-balance text-[clamp(1.75rem,6.5vw,2.35rem)] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#F5F5F5]">
            Dokumentasi Bisnis Fashion &amp;{' '}
            <span className="text-orange-gradient">Pengalaman Iklan Nyata</span>
          </h3>
          <p className="mt-3.5 text-[15px] leading-[1.68] text-[#9E9E9E] sm:text-base">
            Bukan sekadar teori—lihat langsung dokumentasi bisnis fashion, contoh materi iklan, dan catatan performa yang dijalankan.
          </p>
        </Reveal>

        <Reveal delayMs={60} className="mt-8 space-y-3.5">
          <div className="overflow-hidden rounded-2xl border border-white/[0.1] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] p-3.5 shadow-soft-dark sm:p-4">
            {failedImages[activeProfileItem.id] ? (
              <div className="flex h-[280px] w-full flex-col items-center justify-center gap-2 rounded-xl bg-[#0E0E0E] p-6 text-center text-[#9E9E9E] sm:h-[340px]">
                <ImageOff className="h-8 w-8 text-[#FF6B2B]/60" />
                <p className="text-sm font-semibold text-white">{activeProfileItem.alt}</p>
                <p className="text-xs">Gambar tidak dapat dimuat saat ini.</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLightbox(PROFILE_PORTFOLIO_ITEMS, selectedProfileIdx)}
                aria-label={`Perbesar ${activeProfileItem.alt}`}
                className="group relative flex h-[300px] w-full cursor-zoom-in items-center justify-center rounded-xl bg-[#0E0E0E] p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B2B] sm:h-[360px]"
              >
                <img
                  key={activeProfileItem.id}
                  src={activeProfileItem.src}
                  alt={activeProfileItem.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => markFailed(activeProfileItem.id)}
                  className="portfolio-animate max-h-full max-w-full rounded-lg object-contain"
                />
                <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#141414]/95 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors group-hover:border-[#FF6B2B] group-hover:bg-[#FF6B2B] group-hover:text-[#0A0A0A]">
                  <Maximize2 className="h-3.5 w-3.5" />
                  Perbesar
                </span>
              </button>
            )}

            <div className="mt-3 flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FF6B2B] uppercase">
                  {activeProfileItem.category}
                </p>
                <p className="text-sm font-bold text-white">{activeProfileItem.alt}</p>
              </div>
              <span className="text-xs font-extrabold text-[#FF8A4C] tabular-nums">
                {selectedProfileIdx + 1} / {PROFILE_PORTFOLIO_ITEMS.length}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {PROFILE_PORTFOLIO_ITEMS.map((item, idx) => {
              const isSelected = idx === selectedProfileIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedProfileIdx(idx)}
                  className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#FF6B2B] bg-[#1A110B]'
                      : 'border-white/[0.09] bg-[#141414] hover:border-white/20'
                  }`}
                >
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0E0E0E]">
                    {failedImages[item.id] ? (
                      <div className="flex h-full w-full items-center justify-center text-[#FF6B2B]/60">
                        <ImageOff className="h-4 w-4" />
                      </div>
                    ) : (
                      <img
                        src={item.src}
                        alt={item.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => markFailed(item.id)}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FF6B2B] uppercase tabular-nums">
                      {String(idx + 1).padStart(2, '0')} · {item.category}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-white">
                      {item.alt}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* PART 2: Dipercaya untuk Transaksi Besar */}
        <div className="mt-14 border-t border-white/[0.08] pt-14">
          <Reveal className="text-center">
            <h3 className="text-balance text-[clamp(1.65rem,6vw,2.2rem)] font-extrabold leading-[1.16] tracking-[-0.03em] text-[#F5F5F5]">
              DIPERCAYA UNTUK{' '}
              <span className="text-orange-gradient">TRANSAKSI BESAR</span>
            </h3>
          </Reveal>

          <Reveal delayMs={60} className="mt-8">
            <ImageSlider
              items={TESTIMONIAL_PORTFOLIO_ITEMS}
              ariaLabel="Slide bukti kepercayaan pelanggan untuk transaksi besar"
              autoplay
              isLightboxOpen={Boolean(lightbox)}
              failedImages={failedImages}
              onImageError={markFailed}
              onOpenLightbox={openLightbox}
            />
            <p className="mt-4 text-center text-sm leading-[1.68] text-[#9E9E9E] sm:text-[15px]">
              Bukti kepercayaan pelanggan yang melakukan pemesanan dalam jumlah besar dengan pembayaran transfer di awal.
            </p>
          </Reveal>
        </div>
      </div>

      {/* Shared Lightbox Modal */}
      {lightbox && activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${activeLightboxItem.alt}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightbox(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/92 p-4 backdrop-blur-sm sm:p-6"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Tutup pratinjau"
            className="absolute top-4 right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white shadow-lg transition-colors hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-[#0A0A0A]"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setLightbox((prev) =>
                prev
                  ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
                  : null,
              )
            }
            aria-label="Foto sebelumnya"
            className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white shadow-lg transition-colors hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-[#0A0A0A] sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex max-h-[86vh] max-w-2xl flex-col items-center">
            <img
              src={activeLightboxItem.src}
              alt={activeLightboxItem.alt}
              referrerPolicy="no-referrer"
              className="max-h-[76vh] w-auto rounded-2xl border border-white/10 bg-[#141414] object-contain shadow-2xl"
            />
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/15 bg-[#141414] px-4 py-2 text-sm font-bold text-white shadow-md">
              <span>{activeLightboxItem.alt}</span>
              <span className="text-[#FF6B2B] tabular-nums">
                {lightbox.index + 1} / {lightbox.items.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setLightbox((prev) =>
                prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null,
              )
            }
            aria-label="Foto berikutnya"
            className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white shadow-lg transition-colors hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-[#0A0A0A] sm:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
