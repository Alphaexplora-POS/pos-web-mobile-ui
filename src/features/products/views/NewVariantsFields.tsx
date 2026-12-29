import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { valueText } from '../models/attributeTypes';
import { MAX_AT_ONCE, MAX_ROWS, sharedPhoto, type NewVariants } from '../viewModels/useNewVariants';
import PhotoButton from './PhotoButton';
import ValuePicker from './ValuePicker';

interface NewVariantsFieldsProps {
  vm: NewVariants;
  basePrice: number;
  disabled: boolean;
}

const field = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';
const cellField = 'w-full rounded-md border border-line px-2 py-1.5 text-sm text-ink-primary';
const heading = 'px-2 py-2 text-left font-semibold text-ink-muted';

/** Enter goes to the same field of the next row, so a scanner can fill in the barcodes one after another. */
const toNextRow = (e: React.KeyboardEvent<HTMLElement>) => {
  if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
  e.preventDefault();
  const cell = e.target.closest('td');
  const below = cell?.parentElement?.nextElementSibling?.children[cell.cellIndex];
  below?.querySelector('input')?.focus();
};

/** Attributes, their values, and one row for each variant they make. */
export default function NewVariantsFields({ vm, basePrice, disabled }: NewVariantsFieldsProps) {
  const { used, rows } = vm;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {vm.offered.map((a) => {
          const isOwn = vm.isOwn(a.id), on = vm.inUse.includes(a);
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={on}
              disabled={isOwn || (!on && vm.isFull)}
              title={isOwn ? 'This product already has it' : undefined}
              onClick={() => vm.toggleAttribute(a.id)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                on ? 'border-brand bg-brand-light font-medium text-brand' : 'border-line text-ink-secondary hover:bg-canvas disabled:opacity-40'
              }`}
            >
              {a.name}
            </button>
          );
        })}
        {!vm.offered.length && <p className="text-sm text-ink-muted">You have no attributes yet. Add them in the Attributes tab.</p>}
      </div>

      {vm.inUse.map((a) => (
        <ValuePicker
          key={a.id}
          name={a.name}
          unit={a.unit}
          values={a.values.filter((v) => v.isActive).map((v) => v.name)}
          chosen={vm.chosen[a.id] ?? []}
          onChange={(values) => vm.choose(a.id, values)}
        />
      ))}

      {vm.existing > 0 && (
        <p className="text-xs text-ink-muted">
          {vm.existing === 1 ? '1 of these is' : `${vm.existing} of these are`} already added, so {vm.existing === 1 ? 'it is' : 'they are'} not listed.
        </p>
      )}

      {rows.length > 0 && rows.length <= MAX_ROWS && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block text-sm text-ink-secondary">
              SKUs start with
              <input className={field} value={vm.prefix} maxLength={30} onChange={(e) => vm.setPrefix(e.target.value.toUpperCase())} />
            </label>
            <label className="block text-sm text-ink-secondary">
              Cost for all (optional)
              <input className={field} placeholder="0.00" inputMode="decimal" value={vm.cost} onChange={(e) => vm.setCost(sanitizeDecimal(e.target.value))} />
            </label>
            <label className="block text-sm text-ink-secondary">
              Price for all, if not the base price
              <input className={field} placeholder={formatCurrency(basePrice)} inputMode="decimal" value={vm.price} onChange={(e) => vm.setPrice(sanitizeDecimal(e.target.value))} />
            </label>
          </div>

          {used.length > 1 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
              <span>One photo for all:</span>
              {used.flatMap((a) => a.values.map((value) => {
                const key = sharedPhoto({ attributeId: a.attributeId, value }), text = valueText(value, a.unit);
                return (
                  <span key={key} className="flex items-center gap-1.5">
                    <PhotoButton of={`all ${text}`} url={vm.photos[key]} onChange={(url) => vm.setPhoto(key, url)} onBusy={vm.onUpload} />
                    {text}
                  </span>
                );
              }))}
            </div>
          )}

          <div className="shrink-0 overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas">
                  <th scope="col" className={`${heading} pl-3`}>Photo</th>
                  {used.map((a) => <th key={a.attributeId} scope="col" className={heading}>{a.name}</th>)}
                  <th scope="col" className={heading}>SKU</th>
                  <th scope="col" className={heading}>Barcode</th>
                  <th scope="col" className={heading}>Cost</th>
                  <th scope="col" className={heading}>Price</th>
                  <th scope="col"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody onKeyDown={toNextRow}>
                {rows.map((row) => (
                  <tr key={row.key} className="border-b border-line last:border-0">
                    <td className="py-2 pl-3 pr-2">
                      <PhotoButton of={row.name} url={vm.photos[row.key]} inherited={row.photo} onChange={(url) => vm.setPhoto(row.key, url)} onBusy={vm.onUpload} />
                    </td>
                    {used.map((a, i) => <td key={a.attributeId} className="whitespace-nowrap px-2 py-2 font-medium text-ink-primary">{valueText(row.options[i].value, a.unit)}</td>)}
                    <td className="min-w-44 px-2 py-2">
                      <input className={cellField} aria-label={`SKU of ${row.name}`} value={row.sku} maxLength={60} disabled={disabled} onChange={(e) => vm.edit(row.key, { sku: e.target.value })} />
                    </td>
                    <td className="min-w-36 px-2 py-2">
                      <input className={cellField} aria-label={`Barcode of ${row.name}`} placeholder="Automatic" value={row.barcode} maxLength={60} disabled={disabled} onChange={(e) => vm.edit(row.key, { barcode: e.target.value })} />
                    </td>
                    <td className="min-w-24 px-2 py-2">
                      <input className={cellField} aria-label={`Cost of ${row.name}`} placeholder="0.00" inputMode="decimal" value={row.cost} disabled={disabled} onChange={(e) => vm.edit(row.key, { cost: sanitizeDecimal(e.target.value) })} />
                    </td>
                    <td className="min-w-24 px-2 py-2">
                      <input className={cellField} aria-label={`Price of ${row.name}`} placeholder={basePrice ? basePrice.toFixed(2) : '0.00'} inputMode="decimal" value={row.price} disabled={disabled} onChange={(e) => vm.edit(row.key, { price: sanitizeDecimal(e.target.value) })} />
                    </td>
                    <td className="py-2 pl-1 pr-3">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={`Remove ${row.name}`}
                        title="Remove, not sold"
                        onClick={() => vm.toggleRow(row.key)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-lg leading-none text-ink-muted hover:bg-canvas hover:text-error"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {vm.removed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <span>Removed:</span>
          {vm.removed.map((row) => (
            <button key={row.key} type="button" disabled={disabled} title="Put it back" onClick={() => vm.toggleRow(row.key)} className="rounded-full border border-line px-2.5 py-1 hover:border-brand hover:text-brand">
              {row.name}, put back
            </button>
          ))}
        </div>
      )}

      {rows.length > 0 && !vm.tooMany && (
        <>
          {vm.missing.length > 0 && (
            <p className="text-xs text-warning">Nothing is chosen for {vm.missing.map((a) => a.name).join(' and ')}, so these variants will not have it.</p>
          )}
          <p className="text-xs text-ink-muted">Without a barcode, each one gets its own store barcode for price tags. They start with no stock: add it in Inventory or with a purchase order.</p>
        </>
      )}
      {vm.tooMany && <p className="text-sm text-error">That makes {rows.length} variants. Add up to {MAX_AT_ONCE} at a time.</p>}
    </>
  );
}
