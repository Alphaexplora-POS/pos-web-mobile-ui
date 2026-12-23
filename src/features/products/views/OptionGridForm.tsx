import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { firstZodMessage, variantSchema } from '../../../shared/validation/schemas';
import { buildGrid, skuPrefix, splitOptions, toVariantInput } from '../models/optionGrid';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';

interface OptionGridFormProps {
  product: Product;
  variants: ProductVariant[];
  onSubmit: (inputs: CreateVariantInput[]) => Promise<void>;
}

const MAX_AT_ONCE = 100;
const field = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';

/** Adds many sizes and colors of one product in one go. */
export default function OptionGridForm({ product, variants, onSubmit }: OptionGridFormProps) {
  const [sizes, setSizes] = useState('');
  const [colors, setColors] = useState('');
  const [prefix, setPrefix] = useState(() => skuPrefix(product.name));
  const [cost, setCost] = useState('');
  const [price, setPrice] = useState('');
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const colorList = splitOptions(colors);
  const grid = useMemo(
    () => buildGrid(splitOptions(sizes), splitOptions(colors), prefix.trim(), variants),
    [sizes, colors, prefix, variants],
  );
  const chosen = grid.flat().filter((cell) => !cell.exists && !skipped.has(cell.key));
  const plain = variants.find((v) => v.isActive && !v.size && !v.color);

  const toggle = (key: string) =>
    setSkipped((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputs = chosen.map((cell) =>
      toVariantInput(cell, cost === '' ? undefined : Number(cost), price === '' ? undefined : Number(price)));
    for (const input of inputs) {
      const check = variantSchema.safeParse(input);
      if (!check.success) {
        toast.error(firstZodMessage(check.error));
        return;
      }
    }
    setSubmitting(true);
    try {
      await onSubmit(inputs);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="block text-sm text-ink-secondary">
          Sizes
          <input className={field} placeholder="S, M, L, XL" value={sizes} onChange={(e) => setSizes(e.target.value)} autoFocus />
        </label>
        <label className="block text-sm text-ink-secondary">
          Colors
          <input className={field} placeholder="Black, White" value={colors} onChange={(e) => setColors(e.target.value)} />
        </label>
      </div>
      <p className="text-xs text-ink-muted">Put a comma between them. You can leave one of the two empty.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="block text-sm text-ink-secondary">
          SKUs start with
          <input className={field} value={prefix} maxLength={30} onChange={(e) => setPrefix(e.target.value.toUpperCase())} required />
        </label>
        <label className="block text-sm text-ink-secondary">
          Cost (optional)
          <input className={field} placeholder="0.00" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(sanitizeDecimal(e.target.value))} />
        </label>
        <label className="block text-sm text-ink-secondary">
          Price (optional)
          <input className={field} placeholder={formatCurrency(product.basePrice)} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(sanitizeDecimal(e.target.value))} />
        </label>
      </div>

      {grid.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <caption className="px-3 py-2 text-left text-xs text-ink-muted">Untick the ones you do not sell.</caption>
            {colorList.length > 0 && (
              <thead>
                <tr className="border-y border-line bg-canvas">
                  <th className="px-3 py-2 text-left font-semibold text-ink-muted">Size</th>
                  {colorList.map((color) => (
                    <th key={color} className="px-3 py-2 text-left font-semibold text-ink-muted">{color}</th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {grid.map((row) => (
                <tr key={row[0].size ?? 'none'} className="border-b border-line last:border-0">
                  <th scope="row" className="px-3 py-2 text-left font-medium text-ink-primary">{row[0].size ?? 'Any'}</th>
                  {row.map((cell) => (
                    <td key={cell.key} className="px-3 py-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={cell.exists || !skipped.has(cell.key)}
                          disabled={cell.exists || submitting}
                          onChange={() => toggle(cell.key)}
                          aria-label={[cell.size, cell.color].filter(Boolean).join(' - ')}
                        />
                        <span className="whitespace-nowrap text-xs text-ink-muted">{cell.exists ? 'Already added' : cell.sku}</span>
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {plain && grid.length > 0 && (
        <p className="text-xs text-ink-muted">
          &ldquo;Default&rdquo; ({plain.sku}) stays for sale next to these. Deactivate it if you no longer sell it without a size or color.
        </p>
      )}
      <p className="text-xs text-ink-muted">Each one gets its own store barcode for price tags; you can change it later. They start with no stock: add it in Inventory or with a purchase order.</p>
      {chosen.length > MAX_AT_ONCE && <p className="text-sm text-error">Add up to {MAX_AT_ONCE} at a time.</p>}
      <div className="flex justify-end">
        <LoadingButton loading={submitting} loadingLabel="Adding…" disabled={!chosen.length || chosen.length > MAX_AT_ONCE}>
          {chosen.length === 1 ? 'Add 1 variant' : chosen.length ? `Add ${chosen.length} variants` : 'Add variants'}
        </LoadingButton>
      </div>
    </form>
  );
}
