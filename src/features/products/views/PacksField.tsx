import { sanitizeDecimal, sanitizeInteger } from '../../../shared/utils/numeric';
import type { VariantPack } from '../models/productTypes';

/** What is typed for one pack; numbers stay text until the form is saved. */
export interface PackDraft {
  key: number;
  name: string;
  size: string;
  price: string;
  barcode: string;
}

const MAX_PACKS = 5;
let nextKey = 1;
const emptyPack = (): PackDraft => ({ key: nextKey++, name: 'Box', size: '', price: '', barcode: '' });

export const toDrafts = (packs: VariantPack[]): PackDraft[] =>
  packs.map((p) => ({ key: nextKey++, name: p.name, size: String(p.size), price: String(p.price), barcode: p.barcode ?? '' }));

export const fromDrafts = (drafts: PackDraft[]): VariantPack[] =>
  drafts.map((d) => ({
    name: d.name.trim(),
    size: Number(d.size),
    price: d.price === '' ? Number.NaN : Number(d.price),
    barcode: d.barcode.trim() || null,
  }));

const input = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm text-ink-primary';

/** Boxes and strips of one variant, each with its own price and barcode. */
const PacksField: React.FC<{ value: PackDraft[]; onChange: (packs: PackDraft[]) => void }> = ({ value, onChange }) => {
  const patch = (key: number, change: Partial<PackDraft>) => onChange(value.map((p) => (p.key === key ? { ...p, ...change } : p)));

  return (
    <fieldset className="rounded-lg border border-line p-3">
      <legend className="px-1 text-sm text-ink-secondary">Also sold by the box or strip</legend>
      <p className="text-xs text-ink-muted">Stock is counted in pieces. Selling a box takes all its pieces off the stock.</p>
      {value.map((p) => (
        <div key={p.key} className="mt-3 grid grid-cols-2 items-end gap-2 md:grid-cols-[1fr_5rem_6rem_1.4fr_auto]">
          <label className="text-xs text-ink-secondary">
            Name
            <input value={p.name} maxLength={40} placeholder="Box" className={input} onChange={(e) => patch(p.key, { name: e.target.value })} />
          </label>
          <label className="text-xs text-ink-secondary">
            Pieces
            <input value={p.size} inputMode="numeric" placeholder="100" className={input} onChange={(e) => patch(p.key, { size: sanitizeInteger(e.target.value) })} />
          </label>
          <label className="text-xs text-ink-secondary">
            Price
            <input value={p.price} inputMode="decimal" placeholder="0.00" className={input} onChange={(e) => patch(p.key, { price: sanitizeDecimal(e.target.value) })} />
          </label>
          <label className="text-xs text-ink-secondary">
            Barcode (optional)
            <input value={p.barcode} placeholder="Scan or type it" className={input} onChange={(e) => patch(p.key, { barcode: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
          </label>
          <button type="button" className="rounded-md border border-line px-3 py-2 text-sm text-ink-muted hover:bg-canvas"
            aria-label={`Remove ${p.name || 'pack'}`} onClick={() => onChange(value.filter((x) => x.key !== p.key))}>
            ✕
          </button>
        </div>
      ))}
      {value.length < MAX_PACKS && (
        <button type="button" className="mt-3 rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink-secondary hover:bg-canvas"
          onClick={() => onChange([...value, emptyPack()])}>
          + Add a box or strip
        </button>
      )}
    </fieldset>
  );
};

export default PacksField;
