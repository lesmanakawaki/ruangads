import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { WA_TOPICS, WHATSAPP_NUMBER } from '../data/ruangAds';
import { buildWhatsAppUrl } from '../utils/checkoutScroll';

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  initialMessage?: string;
}

export function WhatsAppModal({ open, onClose, initialMessage }: WhatsAppModalProps) {
  const [selectedTopic, setSelectedTopic] = useState(WA_TOPICS[0].id);
  const [message, setMessage] = useState(initialMessage || WA_TOPICS[0].template);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setCopied(false);
      if (initialMessage) {
        setMessage(initialMessage);
      } else {
        const found = WA_TOPICS.find((t) => t.id === selectedTopic) ?? WA_TOPICS[0];
        setMessage(found.template);
      }
    }
  }, [open, initialMessage, selectedTopic]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const waUrl = buildWhatsAppUrl(WHATSAPP_NUMBER, message);

  const handleSelectTopic = (id: string) => {
    setSelectedTopic(id);
    const topic = WA_TOPICS.find((item) => item.id === id);
    if (topic) setMessage(topic.template);
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/[0.12] border-t-[3px] border-t-[#FF6B2B] bg-[#141414] p-6 shadow-pricing sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF6B2B]/15 text-[#FF6B2B]">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="wa-modal-title" className="text-lg font-extrabold text-white">
                Konsultasi via WhatsApp
              </h3>
              <p className="text-xs font-medium text-[#9E9E9E]">
                Pilih topik atau ubah pesan sebelum dikirim
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog WhatsApp"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#1C1C1C] text-[#9E9E9E] transition-colors hover:border-[#FF6B2B]/40 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          <p className="text-[11px] font-bold tracking-wider text-[#9E9E9E] uppercase">
            Topik Pertanyaan
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {WA_TOPICS.map((topic) => {
              const active = selectedTopic === topic.id && !initialMessage;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#FF6B2B] bg-[#1A110B] text-[#FF8A4C]'
                      : 'border-white/12 bg-[#1A1A1A] text-[#9E9E9E] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="wa-message-box"
            className="block text-[11px] font-bold tracking-wider text-[#9E9E9E] uppercase"
          >
            Draf Pesan
          </label>
          <textarea
            id="wa-message-box"
            rows={4}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setCopied(false);
            }}
            className="mt-2 w-full rounded-xl border border-white/15 bg-[#0E0E0E] p-3.5 text-sm leading-relaxed text-[#F5F5F5] transition-colors focus:border-[#FF6B2B] focus:outline-none"
          />
        </div>

        {!waUrl && (
          <p className="mt-3 rounded-xl border border-white/10 bg-[#0E0E0E] px-3.5 py-2.5 text-xs leading-relaxed text-[#9E9E9E]">
            Nomor WhatsApp admin belum dipasang pada halaman pratinjau ini. Lo bisa salin pesan di atas atau pemilik halaman dapat mengisi konstanta <strong className="text-white">WHATSAPP_NUMBER</strong> agar tombol membuka WhatsApp secara langsung.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleCopy}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1C1C1C] px-4 py-3 text-sm font-bold text-white transition-colors hover:border-[#FF6B2B]/50 hover:text-[#FF8A4C]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#FF6B2B]" />
                <span>Pesan Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#FF6B2B]" />
                <span>Salin Pesan</span>
              </>
            )}
          </button>

          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-[#FF6B2B] px-4 py-3 text-sm font-extrabold text-[#0A0A0A] shadow-cta transition-colors hover:bg-[#FF7D45]"
            >
              <span>Buka WhatsApp</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex flex-1 cursor-pointer items-center justify-center rounded-[13px] bg-[#FF6B2B] px-4 py-3 text-sm font-extrabold text-[#0A0A0A] shadow-cta transition-colors hover:bg-[#FF7D45]"
            >
              Selesai
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
