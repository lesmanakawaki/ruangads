import { formatRupiahId, type UpsellItemConfig } from '../../config/checkout';

interface UpsellOrderBumpProps {
  config: UpsellItemConfig;
  selected: boolean;
  onToggle: (next: boolean) => void;
}

/**
 * Komponen Upsell / Order Bump yang dapat diaktifkan melalui UPSELL_CONFIG di src/config/checkout.ts.
 * Saat enabled === false, komponen tidak ditampilkan agar tidak memunculkan produk tambahan fiktif.
 */
export function UpsellOrderBump({ config, selected, onToggle }: UpsellOrderBumpProps) {
  if (!config.enabled || !config.title || config.price <= 0) {
    return null;
  }

  return (
    <section
      aria-label="Penawaran tambahan"
      className={`rounded-xl border-2 p-5 transition-all sm:p-6 ${
        selected
          ? 'border-[#FF6B2B] bg-[#FFF6F0]'
          : 'border-dashed border-[#FF6B2B]/40 bg-[#FAF8F5]'
      }`}
    >
      <label className="flex cursor-pointer items-start gap-3.5">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded border-[#FF6B2B] accent-[#FF6B2B]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold tracking-[0.12em] text-[#D94E14] uppercase">
              Penawaran Tambahan (Opsional)
            </span>
            <span className="text-sm font-extrabold text-[#D94E14] tabular-nums">
              +{formatRupiahId(config.price)}
            </span>
          </div>
          <p className="mt-1 text-base font-extrabold text-[#191512]">{config.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-[#6E6760]">{config.description}</p>
          {config.normalPrice > config.price && (
            <p className="mt-1.5 text-xs font-semibold text-[#6E6760] line-through tabular-nums">
              Harga normal {formatRupiahId(config.normalPrice)}
            </p>
          )}
        </div>
      </label>
    </section>
  );
}
