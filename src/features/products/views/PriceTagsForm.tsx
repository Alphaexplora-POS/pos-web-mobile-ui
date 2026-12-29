import { useMemo, useRef, useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import { fitsOnTag, MAX_TAGS, TAG_PAPERS, tagCode, tagsPage } from '../models/priceTags';
import type { TagPaper } from '../models/priceTags';
import { storeBarcode } from '../models/newVariants';
import { variantName } from '../models/productTypes';
import type { Product, ProductVariant } from '../models/productTypes';

interface PriceTagsFormProps {
  store: string;
  product: Product;
  variants: ProductVariant[];
  /** Saves a new barcode on a variant. */
  onSetBarcode: (variantId: string, barcode: string) => Promise<void>;
}

/** Choose how many tags of each variant, see them, and print. */
export default function PriceTagsForm({ store, product, variants, onSetBarcode }: PriceTagsFormProps) {
  const active = useMemo(() => variants.filter((v) => v.isActive), [variants]);
  const [paper, setPaper] = useState<TagPaper>('sticker');
  const [copies, setCopies] = useState<Record<string, string>>({});
  const [making, setMaking] = useState(false);
  const page = useRef<HTMLIFrameElement>(null);

  const tags = active
    .filter(fitsOnTag)
    .map((variant) => ({ variant, copies: Math.min(MAX_TAGS, Number(copies[variant.id] ?? '1') || 0) }))
    .filter((tag) => tag.copies > 0);
  const withoutCode = active.filter((variant) => !fitsOnTag(variant));
  const makeBarcodes = async () => {
    setMaking(true);
    try {
      for (const variant of withoutCode) await onSetBarcode(variant.id, storeBarcode());
    } finally {
      setMaking(false);
    }
  };
  const total = tags.reduce((sum, tag) => sum + tag.copies, 0);
  const tooMany = total > MAX_TAGS;
  const html = tagsPage(store, product, tooMany ? [] : tags, paper);

  if (!active.length) return <p className="text-sm text-ink-muted">This product has no active variants to print tags for.</p>;

  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1 block text-sm text-ink-secondary">Paper</span>
        <Select value={paper} onChange={setPaper} options={TAG_PAPERS} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
          {active.map((variant) => {
            const fits = fitsOnTag(variant);
            return (
              <li key={variant.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0 text-sm">
                  <span className="block font-medium text-ink-primary">{variantName(variant)}</span>
                  <span className={`block break-all text-xs ${fits ? 'text-ink-muted' : 'text-error'}`}>
                    {fits ? tagCode(variant) : `${tagCode(variant)} is too long for a tag`}
                  </span>
                </div>
                {fits && (
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Tags for ${variantName(variant)}`}
                    className="w-16 shrink-0 rounded-md border border-line px-2 py-1 text-right text-sm"
                    value={copies[variant.id] ?? '1'}
                    onChange={(e) => setCopies({ ...copies, [variant.id]: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                  />
                )}
              </li>
            );
          })}
        </ul>
        <iframe ref={page} title="Preview of the tags" srcDoc={html} className="h-72 w-full rounded-lg border border-line bg-white" />
      </div>
      {withoutCode.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-3 text-sm text-ink-secondary">
          <span className="min-w-0 flex-1">
            {withoutCode.length === 1 ? 'One variant needs' : `${withoutCode.length} variants need`} a short barcode to be printed. The tablet will find it when scanned.
          </span>
          <LoadingButton type="button" loading={making} loadingLabel="Saving…" onClick={() => void makeBarcodes()}>
            {withoutCode.length === 1 ? 'Make a barcode' : 'Make barcodes'}
          </LoadingButton>
        </div>
      )}
      {tooMany && <p className="text-sm text-error">Print up to {MAX_TAGS} tags at a time.</p>}
      <p className="text-xs text-ink-muted">In the print window, set the scale to 100% and the margins to default, so the barcodes scan well.</p>
      <div className="flex justify-end">
        <LoadingButton type="button" loading={false} loadingLabel="" disabled={!total || tooMany} onClick={() => page.current?.contentWindow?.print()}>
          {`Print ${total} ${total === 1 ? 'tag' : 'tags'}`}
        </LoadingButton>
      </div>
    </div>
  );
}
