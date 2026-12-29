import { useEffect, useState } from 'react';
import { useInfiniteLoadMore } from '../../../shared/hooks/useInfiniteLoadMore';
import VariantThumb from '../../products/views/VariantThumb';
import type { TransferItemRow, useTransferForm } from '../viewModels/useTransferForm';

type Form = ReturnType<typeof useTransferForm>;

const stepButton =
  'h-9 w-9 shrink-0 rounded-md border border-line bg-white text-lg leading-none text-ink-secondary hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40';

const ItemRow: React.FC<{ form: Form; row: TransferItemRow }> = ({ form, row }) => {
  const quantity = form.quantityOf(row.id);
  const count = Number(quantity);
  const { stock } = row;
  const tooMany = stock !== null && count > stock;
  return (
    <li className={`flex items-center gap-3 px-3 py-2 text-sm ${count > 0 ? 'bg-brand-light/50' : ''}`}>
      <span className="hidden sm:block"><VariantThumb url={row.imageUrl} size="sm" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-ink-primary [overflow-wrap:anywhere]">{row.name}</span>
        <span className="block text-xs text-ink-muted [overflow-wrap:anywhere]">
          {row.sku}
          {stock !== null && <span className={tooMany || stock <= 0 ? 'text-error' : ''}> · {tooMany && 'only '}{stock} in stock</span>}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button type="button" className={stepButton} aria-label={`One less ${row.name}`} disabled={count === 0} onClick={() => form.step(row, -1)}>
          −
        </button>
        <input
          className={`h-9 w-14 rounded-md border bg-white px-1 text-center tabular-nums disabled:opacity-40 ${tooMany ? 'border-error' : 'border-line'}`}
          inputMode="numeric"
          aria-label={`Quantity of ${row.name}`}
          placeholder="0"
          value={quantity}
          disabled={stock !== null && stock <= 0 && count === 0}
          onChange={(e) => form.type(row, e.target.value)}
          onBlur={() => form.settle(row.id)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
        />
        <button type="button" className={stepButton} aria-label={`One more ${row.name}`} disabled={stock !== null && count >= stock} onClick={() => form.step(row, 1)}>
          +
        </button>
      </span>
    </li>
  );
};

/** Every SKU of the sending branch, with − and + to say how many go. */
const TransferItemPicker: React.FC<{ form: Form }> = ({ form }) => {
  const { sentinelRef } = useInfiniteLoadMore(form.loadMore, [form.pagesLoaded, form.hasMore, form.searching]);
  const [entered, setEntered] = useState(false);

  // A scanner types and presses Enter at once, so the Enter waits for its search. The item found gets one more piece.
  useEffect(() => {
    if (!entered || form.searching) return;
    setEntered(false);
    const code = form.search.trim().toLowerCase();
    const row = form.rows.length === 1 ? form.rows[0] : form.rows.find((r) => r.sku.toLowerCase() === code);
    if (!row || (row.stock !== null && Number(form.quantityOf(row.id)) >= row.stock)) return; // the list shows why
    form.step(row, 1);
    form.setSearch('');
  }, [entered, form]);

  if (!form.fromBranchId) {
    return <p className="rounded-md border border-line px-3 py-6 text-center text-sm text-ink-muted">Choose the sending branch to see its items</p>;
  }

  const tab = (chosen: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={form.onlyChosen === chosen}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        form.onlyChosen === chosen ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
      }`}
      onClick={() => form.setOnlyChosen(chosen)}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          autoComplete="off"
          aria-label="Search items"
          placeholder="Search by product, SKU or barcode"
          className="min-w-[12rem] flex-1 rounded-md border border-line px-3 py-2 text-sm"
          value={form.search}
          onChange={(e) => {
            setEntered(false);
            form.setSearch(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            if (form.search.trim() && !form.onlyChosen) setEntered(true);
          }}
        />
        <div role="group" aria-label="Items to show" className="inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
          {tab(false, 'All items')}
          {tab(true, `Chosen (${form.skuCount})`)}
        </div>
      </div>

      <div className="max-h-[min(24rem,30vh)] min-h-[9rem] overflow-y-auto rounded-md border border-line" aria-busy={form.searching}>
        <ul className="divide-y divide-line">
          {form.rows.map((row) => <ItemRow key={row.id} form={form} row={row} />)}
        </ul>
        {form.onlyChosen ? (
          form.rows.length === 0 && <p className="px-3 py-6 text-center text-sm text-ink-muted">Nothing chosen yet. Press + on an item.</p>
        ) : form.failed ? (
          <p className="px-3 py-3 text-sm text-error">
            Could not load the items.{' '}
            <button type="button" className="font-medium underline" onClick={form.retry}>Try again</button>
          </p>
        ) : form.loading || form.hasMore ? (
          <div ref={sentinelRef} className="px-3 py-3 text-center text-sm text-ink-muted">Loading items…</div>
        ) : (
          form.rows.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-ink-muted">
              {form.searching ? 'Searching…' : form.search.trim() ? 'Nothing matches your search' : 'No items yet'}
            </p>
          )
        )}
      </div>
    </div>
  );
};

export default TransferItemPicker;
