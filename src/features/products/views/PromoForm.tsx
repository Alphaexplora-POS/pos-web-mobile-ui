import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import type { Category, CreatePromoInput, Product, Promotion, PromoType } from '../models/productTypes';
import { usePromoForm } from '../viewModels/usePromoForm';

interface PromoFormProps {
  products: Product[];
  categories: Category[];
  onSubmit: (data: CreatePromoInput) => void | Promise<void>;
  isOwner: boolean;
  initial?: Promotion;
  branchId?: string | null;
}

const TYPES: { type: PromoType; label: string; hint: string; field: string }[] = [
  { type: 'percentage', label: 'Percent off', hint: 'Like 10% off', field: 'Percent off' },
  { type: 'fixed', label: 'Pesos off', hint: 'Like ₱20 off', field: 'Pesos off' },
  { type: 'buy1take1', label: 'Buy 1 take 1', hint: 'The cheaper one is free', field: '' },
  { type: 'bundle', label: 'Bundle', hint: 'A set for one price', field: 'Price for the whole set' },
];

/** Long lists are cut here; the search finds the rest. */
const MAX_ROWS = 50;

const FieldError = ({ text }: { text?: string }) =>
  text ? <p role="alert" className="mt-1 text-sm text-error">{text}</p> : null;

const inputClass = (bad?: string) =>
  `w-full rounded border bg-white px-3 py-2 ${bad ? 'border-error' : 'border-line'}`;

const PromoForm: React.FC<PromoFormProps> = ({ products, categories, onSubmit, isOwner, initial, branchId }) => {
  const form = usePromoForm({ products, categories, initial, isOwner, branchId });
  const [query, setQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isBundle = form.type === 'bundle';
  const isPair = form.type === 'buy1take1';
  // bundles are no longer made, but the ones that exist can be changed
  const types = TYPES.filter((t) => t.type !== 'bundle' || initial?.promoType === 'bundle');
  const { field } = TYPES.find((t) => t.type === form.type)!;

  const matches = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  const inBundle = new Set(form.bundleItems.map((i) => i.productId));
  const foundProducts = form.products.filter((p) => p.isActive && matches(p.name) && !(isBundle && inBundle.has(p.id)));
  const foundCategories = isBundle ? [] : form.orderedCategories.filter((c) => matches(c.name));

  const productList = (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={isBundle ? 'Search products to add…' : 'Search categories and products…'}
        aria-label={isBundle ? 'Search products to add' : 'Search categories and products'}
        className={inputClass()}
      />
      <div className="mt-2 max-h-52 divide-y divide-line overflow-y-auto rounded border border-line">
        {foundCategories.map((c) => (
          <label key={c.id} className={`flex cursor-pointer items-center gap-3 py-2 pr-3 text-sm hover:bg-canvas ${c.parentId ? 'pl-9' : 'pl-3'}`}>
            <input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={() => form.toggleCategory(c.id)} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink-primary">{c.name}</span>
            <span className="text-xs text-ink-muted">Whole category</span>
          </label>
        ))}
        {foundProducts.slice(0, MAX_ROWS).map((p) =>
          isBundle ? (
            <button
              key={p.id}
              type="button"
              onClick={() => form.setQuantity(p.id, 1)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-canvas"
            >
              <span className="min-w-0 flex-1 truncate text-ink-primary">{p.name}</span>
              <span className="text-ink-muted">{formatCurrency(p.basePrice)}</span>
              <span className="font-medium text-brand">Add</span>
            </button>
          ) : (
            <label key={p.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-canvas">
              <input type="checkbox" checked={form.productIds.includes(p.id)} onChange={() => form.toggleProduct(p.id)} />
              <span className="min-w-0 flex-1 truncate text-ink-primary">{p.name}</span>
              <span className="text-ink-muted">{formatCurrency(p.basePrice)}</span>
            </label>
          ),
        )}
        {foundProducts.length > MAX_ROWS && (
          <p className="px-3 py-2 text-xs text-ink-muted">Search to see {foundProducts.length - MAX_ROWS} more products</p>
        )}
        {form.catalogState === 'loading' && <p className="px-3 py-2 text-xs text-ink-muted">Loading products…</p>}
        {form.catalogState === 'failed' && (
          <p className="px-3 py-2 text-sm text-error">
            Could not load all products.{' '}
            <button type="button" className="font-medium underline" onClick={form.retryCatalog}>Try again</button>
          </p>
        )}
        {form.catalogState === 'ready' && foundCategories.length + foundProducts.length === 0 && (
          <p className="px-3 py-3 text-sm text-ink-muted">{query.trim() ? 'Nothing matches your search' : 'No more products to add'}</p>
        )}
      </div>
    </div>
  );

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const input = form.buildInput();
        if (!input) return;
        setSubmitting(true);
        try {
          await onSubmit(input);
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <fieldset>
        <legend className="mb-1 text-sm text-ink-secondary">Type of promotion</legend>
        <div className={`grid gap-2 ${types.length > 3 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          {types.map((t) => (
            <label
              key={t.type}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand/40 ${
                form.type === t.type ? 'border-brand bg-brand-light' : 'border-line hover:border-brand/60'
              }`}
            >
              <input
                type="radio"
                name="promo-type"
                className="sr-only"
                checked={form.type === t.type}
                onChange={() => { form.chooseType(t.type); setQuery(''); }}
              />
              <span className="block text-sm font-medium text-ink-primary">{t.label}</span>
              <span className="block text-xs text-ink-muted">{t.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {isBundle && (
        <div>
          <p className="mb-1 text-sm text-ink-secondary">Products in the set</p>
          {form.bundleItems.length > 0 && (
            <ul className="mb-2 divide-y divide-line rounded border border-brand/40 bg-brand-light/40">
              {form.bundleItems.map(({ productId, quantity }) => {
                const productName = form.productById.get(productId)?.name ?? (form.catalogState === 'loading' ? 'Loading…' : 'Unknown product');
                const step = 'h-8 w-8 rounded-md border border-line bg-white text-ink-secondary hover:bg-canvas';
                return (
                  <li key={productId} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate font-medium text-ink-primary">{productName}</span>
                    <button type="button" className={step} aria-label={quantity === 1 ? `Remove ${productName}` : `Fewer ${productName}`} onClick={() => form.setQuantity(productId, quantity - 1)}>
                      {quantity === 1 ? '×' : '−'}
                    </button>
                    <span className="w-8 text-center tabular-nums" aria-label={`${quantity} of ${productName}`}>{quantity}</span>
                    <button type="button" className={step} aria-label={`More ${productName}`} onClick={() => form.setQuantity(productId, quantity + 1)}>+</button>
                  </li>
                );
              })}
            </ul>
          )}
          {productList}
          <FieldError text={form.errors.items} />
        </div>
      )}

      {isPair && (
        <p className="rounded-lg bg-brand-light/60 px-3 py-2.5 text-sm text-ink-secondary">
          Pay ₱100, get the ₱80 one free. The customer always pays the higher price.
        </p>
      )}

      {!isPair && <div>
        <label htmlFor="promo-value" className="mb-1 block text-sm text-ink-secondary">{field}</label>
        <div className="flex items-center gap-2">
          {form.type !== 'percentage' && <span className="text-ink-muted">₱</span>}
          <input
            id="promo-value"
            inputMode="decimal"
            value={form.value}
            onChange={(e) => form.setValue(sanitizeDecimal(e.target.value))}
            aria-invalid={!!form.errors.value}
            className={`${inputClass(form.errors.value)} max-w-40`}
          />
          {form.type === 'percentage' && <span className="text-ink-muted">%</span>}
        </div>
        <FieldError text={form.errors.value} />
        {isBundle && form.normalPrice !== null && form.normalPrice > 0 && (
          <p className={`mt-1 text-sm ${form.saving !== null && form.saving <= 0 ? 'text-warning' : 'text-ink-secondary'}`}>
            Normal price {formatCurrency(form.normalPrice)}
            {Number(form.value) > 0 && form.saving !== null &&
              (form.saving > 0
                ? `, the customer saves ${formatCurrency(form.saving)}`
                : '. The set must cost less than this to give a discount.')}
          </p>
        )}
      </div>}

      {!isBundle && (
        <fieldset>
          <legend className="mb-1 text-sm text-ink-secondary">{isPair ? 'Products and categories in the promotion' : 'Applies to'}</legend>
          {!isPair && <div className="mb-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="promo-scope" checked={!form.onlySome} onChange={() => form.setOnlySome(false)} />
              Everything
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="promo-scope" checked={form.onlySome} onChange={() => form.setOnlySome(true)} />
              Only some categories or products
            </label>
          </div>}
          {(isPair || form.onlySome) && productList}
          <FieldError text={form.errors.items} />
        </fieldset>
      )}

      <div>
        <label htmlFor="promo-name" className="mb-1 block text-sm text-ink-secondary">Name (optional)</label>
        <input
          id="promo-name"
          value={form.name}
          maxLength={form.nameLimit}
          onChange={(e) => form.setName(e.target.value)}
          placeholder={form.suggestedName}
          className={inputClass()}
        />
        <p className="mt-1 text-xs text-ink-muted">
          The cashier sees this name{!form.name.trim() && form.suggestedName ? `. Left empty, it will be "${form.suggestedName}".` : '.'}
        </p>
      </div>

      <div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="promo-start" className="mb-1 block text-sm text-ink-secondary">Starts (optional)</label>
            <input id="promo-start" type="date" value={form.startDate} onChange={(e) => form.setStartDate(e.target.value)} className={inputClass(form.errors.dates)} />
          </div>
          <div>
            <label htmlFor="promo-end" className="mb-1 block text-sm text-ink-secondary">Ends (optional)</label>
            <input id="promo-end" type="date" value={form.endDate} onChange={(e) => form.setEndDate(e.target.value)} className={inputClass(form.errors.dates)} />
          </div>
        </div>
        <FieldError text={form.errors.dates} />
      </div>

      {isOwner ? (
        <label className="flex items-center gap-2 text-sm text-ink-primary">
          <input type="checkbox" checked={form.isActive} onChange={(e) => form.setIsActive(e.target.checked)} />
          Active, cashiers can use it
        </label>
      ) : (
        !initial?.isActive && <p className="text-sm text-warning">The owner must turn this promotion on before cashiers can use it.</p>
      )}

      <LoadingButton
        loading={submitting}
        loadingLabel="Saving…"
        disabled={form.waitingForNames}
        className="w-full"
      >
        {initial ? 'Save changes' : 'Create promotion'}
      </LoadingButton>
    </form>
  );
};

export default PromoForm;
