import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  CHECKOUT_PRODUCT,
  CHECKOUT_ROUTE,
  SUPPORT_WHATSAPP_NUMBER,
  formatRupiahId,
} from '../../config/checkout';
import { buildWhatsAppUrl } from '../../utils/checkoutScroll';
import { trackVerifiedPurchase } from '../../utils/metaPixel';
import { CheckoutHeader } from './CheckoutHeader';

type PaymentStatus = 'paid' | 'pending' | 'failed' | 'expired' | 'cancelled' | 'unknown';

interface OrderLookupResult {
  orderId: string;
  status: PaymentStatus;
  paymentMethod?: 'qris' | 'bank_transfer';
  totalAmount?: number;
  digitalDeliveryConfirmed: boolean;
  updatedAt?: string;
}

interface PaymentStatusPageProps {
  onNavigate: (path: string) => void;
}

function normalizeStatusParam(raw: string | null): PaymentStatus {
  const s = (raw || '').trim().toLowerCase();
  if (s === 'paid' || s === 'success') return 'paid';
  if (s === 'pending' || s === 'waiting') return 'pending';
  if (s === 'failed' || s === 'error') return 'failed';
  if (s === 'expired') return 'expired';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  return 'unknown';
}

export function PaymentStatusPage({ onNavigate }: PaymentStatusPageProps) {
  const params = new URLSearchParams(window.location.search);
  const orderId = (params.get('order_id') || '').trim();
  const initialParamStatus = normalizeStatusParam(params.get('status'));

  // Never trust URL ?status=paid blindly without server/webhook verification!
  const [status, setStatus] = useState<PaymentStatus>(
    initialParamStatus === 'paid' ? 'pending' : initialParamStatus,
  );
  const [orderInfo, setOrderInfo] = useState<OrderLookupResult | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(orderId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  const checkStatus = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/scalev/orders/${encodeURIComponent(orderId)}`);
      if (!response.ok) {
        if (response.status === 404) {
          setErrorMessage(
            'Status pembayaran belum diterima. Jika lo baru saja membayar, tunggu beberapa saat lalu tekan Cek Status Pembayaran kembali.',
          );
          if (initialParamStatus === 'unknown' || initialParamStatus === 'paid') {
            setStatus('pending');
          }
          return;
        }
        throw new Error('Gagal memeriksa status pesanan.');
      }

      const data = (await response.json()) as {
        found?: boolean;
        order?: OrderLookupResult;
      };

      if (data.found && data.order) {
        setOrderInfo(data.order);
        setStatus(data.order.status);

        // Fire Meta Pixel Purchase ONLY after server confirms verified 'paid' status
        if (data.order.status === 'paid') {
          trackVerifiedPurchase({
            orderId: data.order.orderId,
            value: data.order.totalAmount || CHECKOUT_PRODUCT.promoPrice,
            contentName: CHECKOUT_PRODUCT.name,
            isVerifiedPaid: true,
          });
        }
      }
    } catch {
      setErrorMessage('Gagal mengecek status pembayaran ke server. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }, [orderId, initialParamStatus]);

  useEffect(() => {
    if (orderId) {
      checkStatus();
    }
  }, [orderId, checkStatus]);

  const waUrl = buildWhatsAppUrl(
    SUPPORT_WHATSAPP_NUMBER,
    orderId
      ? `Halo Admin Ruang Ads, gue ingin menanyakan status pesanan dengan nomor ${orderId}.`
      : 'Halo Admin Ruang Ads, gue butuh bantuan terkait pembayaran Ruang Ads.',
  );

  return (
    <div className="min-h-screen bg-[#F7F5F2] text-[#191512]">
      <CheckoutHeader onGoHome={() => onNavigate('/')} />

      <main className="mx-auto max-w-[528px] px-4 py-10 sm:px-0 sm:py-14">
        <div className="rounded-xl border border-[#191512]/[0.12] bg-white p-6 text-center shadow-[0_1px_2px_rgba(25,21,18,0.03)] sm:p-8">
          {loading && !orderInfo ? (
            <div className="py-10">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#FF6B2B]" />
              <p className="mt-4 text-base font-bold text-[#191512]">
                Memeriksa status pembayaran...
              </p>
            </div>
          ) : status === 'paid' && orderInfo ? (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-[#191512] sm:text-[28px]">
                Pembayaran Berhasil Diverifikasi
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6E6760] sm:text-[15px]">
                Terima kasih! Pembayaran lo untuk <strong className="text-[#191512]">{CHECKOUT_PRODUCT.name}</strong> sudah terkonfirmasi berhasil.
              </p>

              <dl className="mt-6 space-y-2.5 rounded-xl border border-[#191512]/10 bg-[#FAF8F5] p-5 text-left text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#6E6760]">Nomor Pesanan</dt>
                  <dd className="font-extrabold text-[#191512] tabular-nums">{orderInfo.orderId}</dd>
                </div>
                {orderInfo.paymentMethod && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6E6760]">Metode Pembayaran</dt>
                    <dd className="font-bold text-[#191512] uppercase">
                      {orderInfo.paymentMethod === 'qris' ? 'QRIS' : 'Transfer Bank'}
                    </dd>
                  </div>
                )}
                {typeof orderInfo.totalAmount === 'number' && orderInfo.totalAmount > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6E6760]">Total Dibayar</dt>
                    <dd className="font-extrabold text-[#191512] tabular-nums">
                      {formatRupiahId(orderInfo.totalAmount)}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#15803D]/20 bg-[#F0FDF4] p-4 text-left text-xs leading-relaxed text-[#166534] sm:text-sm">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                <p>
                  {orderInfo.digitalDeliveryConfirmed
                    ? 'Pengiriman akses produk digital ke email lo telah dikonfirmasi oleh sistem. Silakan cek kotak masuk atau folder spam.'
                    : 'Akses produk digital Ruang Ads akan dikirim otomatis melalui email pembeli. Cek kotak masuk atau folder spam secara berkala.'}
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-orange-gradient flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-extrabold text-[#17120E]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Kembali ke WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#191512]/15 bg-white px-6 py-3.5 text-sm font-bold text-[#191512] transition-colors hover:bg-[#FAF8F5]"
                >
                  Ke Halaman Utama
                </button>
              </div>
            </>
          ) : status === 'failed' || status === 'cancelled' ? (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <XCircle className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-[#191512]">
                {status === 'cancelled' ? 'Pembayaran Dibatalkan' : 'Pembayaran Gagal'}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6E6760]">
                Transaksi belum berhasil diproses. Data pembeli lo tetap tersimpan sementara pada sesi ini agar mudah mencoba kembali.
              </p>
              {orderId && (
                <p className="mt-3 text-xs font-bold text-[#6E6760] tabular-nums">
                  Nomor Pesanan: {orderId}
                </p>
              )}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onNavigate(CHECKOUT_ROUTE)}
                  className="btn-orange-gradient flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-extrabold text-[#17120E]"
                >
                  Coba Lagi
                </button>
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#191512]/15 bg-white px-6 py-3.5 text-sm font-bold text-[#191512] transition-colors hover:bg-[#FAF8F5]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#D94E14]" />
                    Bantuan WhatsApp
                  </a>
                )}
              </div>
            </>
          ) : status === 'expired' ? (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-[#191512]">
                Invoice Sudah Kedaluwarsa
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6E6760]">
                Batas waktu pembayaran invoice ini sudah lewat. Buat transaksi baru untuk mendapatkan kode QRIS atau instruksi transfer bank terbaru.
              </p>
              {orderId && (
                <p className="mt-3 text-xs font-bold text-[#6E6760] tabular-nums">
                  Nomor Pesanan: {orderId}
                </p>
              )}
              <button
                type="button"
                onClick={() => onNavigate(CHECKOUT_ROUTE)}
                className="btn-orange-gradient mt-7 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-extrabold text-[#17120E]"
              >
                Buat Transaksi Baru
              </button>
            </>
          ) : (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFF2EB] text-[#D94E14]">
                <Clock className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-[#191512]">
                Menunggu Konfirmasi Pembayaran
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6E6760]">
                Selesaikan pembayaran melalui halaman invoice sesuai metode pilihan lo (QRIS atau Transfer Bank). Status akan diperbarui otomatis setelah pembayaran terkonfirmasi.
              </p>

              {orderId && (
                <p className="mt-4 inline-block rounded-[10px] border border-[#191512]/10 bg-[#FAF8F5] px-4 py-2 text-xs font-extrabold text-[#191512] tabular-nums">
                  Nomor Pesanan: {orderId}
                </p>
              )}

              {errorMessage && (
                <p className="mt-4 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  {errorMessage}
                </p>
              )}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={loading || !orderId}
                  onClick={checkStatus}
                  className="btn-orange-gradient flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold whitespace-nowrap text-[#17120E] disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 shrink-0" />
                  )}
                  <span>Cek Status Pembayaran</span>
                </button>

                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#191512]/15 bg-white px-4 py-3.5 text-sm font-bold whitespace-nowrap text-[#191512] transition-colors hover:bg-[#FAF8F5]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#D94E14]" />
                    Hubungi Support
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate(CHECKOUT_ROUTE)}
                className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#6E6760] hover:text-[#191512]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke halaman checkout
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
