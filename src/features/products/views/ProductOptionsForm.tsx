import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import { SkeletonList } from '../../../shared/components/Skeletons';
import { MAX_ATTRIBUTES } from '../models/attributeTypes';
import type { Product, ProductVariant } from '../models/productTypes';
import { useAttributes } from '../viewModels/useAttributes';

interface ProductOptionsFormProps {
  product: Product;
  variants: ProductVariant[];
  onSubmit: (options: { attributeId: string; replaces?: string }[]) => Promise<void>;
}

/** `was`: the attribute this row had when the form was opened. */
type Row = { key: number; attributeId: string; was?: string };

const small = 'rounded-md border border-line px-2.5 py-2 text-sm text-ink-secondary hover:bg-canvas disabled:opacity-30';

/** Which attributes a product has, and in which order they are written. */
export default function ProductOptionsForm({ product, variants, onSubmit }: ProductOptionsFormProps) {
  const lists = useAttributes();
  const [rows, setRows] = useState<Row[]>(() => product.options.map((o, i) => ({ key: i, attributeId: o.attributeId, was: o.attributeId })));
  const [nextKey, setNextKey] = useState(product.options.length);
  const [submitting, setSubmitting] = useState(false);

  const offered = lists.attributes.filter((a) => a.isActive || product.options.some((o) => o.attributeId === a.id));
  const nameOf = (id?: string) => lists.attributes.find((a) => a.id === id)?.name ?? '';
  const inVariants = (id?: string) => variants.filter((v) => v.options.some((o) => o.attributeId === id)).length;
  // a list the product already has cannot take over the values of another one
  const choices = (row: Row) => offered.filter((a) => a.id === row.attributeId || a.id === row.was
    || (!rows.some((r) => r.attributeId === a.id) && !(row.was && product.options.some((o) => o.attributeId === a.id))));
  const moved = rows.filter((r) => r.was && r.was !== r.attributeId && inVariants(r.was) > 0);

  const move = (index: number, by: number) => setRows((list) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(rows.filter((r) => r.attributeId).map(({ attributeId, was }) => ({ attributeId, ...(was && was !== attributeId ? { replaces: was } : {}) })));
    } finally {
      setSubmitting(false);
    }
  };

  if (lists.error) return <ErrorState message={lists.error} onRetry={lists.retry} />;
  if (lists.loading) return <SkeletonList />;

  // tall enough for an open list of attributes
  return (
    <form className="flex min-h-[26rem] flex-col items-stretch gap-4" onSubmit={submit}>
      <p className="text-sm text-ink-secondary">
        Up to {MAX_ATTRIBUTES}, in the order they are written on receipts. To move the variants to another list, for example from Size to Waist (inches), choose the other list here.
      </p>
      <ul className="space-y-2">
        {rows.map((row, i) => {
          const used = inVariants(row.was);
          return (
            <li key={row.key} className="flex items-center gap-2">
              <Select
                value={row.attributeId}
                onChange={(attributeId) => setRows(rows.map((r) => (r === row ? { ...r, attributeId } : r)))}
                options={choices(row).map((a) => ({ value: a.id, label: a.name }))}
                placeholder="Choose an attribute"
                className="min-w-0 flex-1"
              />
              <button type="button" className={small} disabled={i === 0} aria-label={`Move ${nameOf(row.attributeId)} up`} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className={small} disabled={i === rows.length - 1} aria-label={`Move ${nameOf(row.attributeId)} down`} onClick={() => move(i, 1)}>↓</button>
              <button
                type="button"
                className={small}
                disabled={used > 0}
                title={used > 0 ? `${used} ${used === 1 ? 'variant has' : 'variants have'} it` : undefined}
                aria-label={`Take off ${nameOf(row.attributeId)}`}
                onClick={() => setRows(rows.filter((r) => r !== row))}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      {rows.length < MAX_ATTRIBUTES && (
        <button
          type="button"
          className="self-start text-sm font-medium text-brand hover:underline"
          onClick={() => {
            setRows([...rows, { key: nextKey, attributeId: '' }]);
            setNextKey(nextKey + 1);
          }}
        >
          + Add an attribute
        </button>
      )}
      {moved.map((r) => (
        <p key={r.key} className="rounded-md bg-canvas px-3 py-2 text-sm text-ink-secondary">
          {inVariants(r.was)} {inVariants(r.was) === 1 ? 'variant moves' : 'variants move'} from {nameOf(r.was)} to {nameOf(r.attributeId)}. Their values, SKUs, prices and stock stay the same.
        </p>
      ))}
      <div className="mt-auto flex justify-end">
        <LoadingButton loading={submitting} loadingLabel="Saving…">Save</LoadingButton>
      </div>
    </form>
  );
}
