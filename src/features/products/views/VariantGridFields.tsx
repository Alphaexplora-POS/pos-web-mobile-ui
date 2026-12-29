import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { columnPhoto, MAX_AT_ONCE, rowPhoto, type VariantGrid } from '../viewModels/useVariantGrid';
import PhotoButton from './PhotoButton';
import ValuePicker from './ValuePicker';

interface VariantGridFieldsProps {
  vm: VariantGrid;
  basePrice: number;
  disabled: boolean;
}

const field = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';

/** Attributes, their values, and the grid of variants they make. */
export default function VariantGridFields({ vm, basePrice, disabled }: VariantGridFieldsProps) {
  const { grid } = vm;
  const photo = (key: string, of: string, inherited?: string) => (
    <PhotoButton of={of} url={vm.photos[key]} inherited={inherited} onChange={(url) => vm.setPhoto(key, url)} onBusy={vm.onUpload} />
  );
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

      {grid.rows.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block text-sm text-ink-secondary">
              SKUs start with
              <input className={field} value={vm.prefix} maxLength={30} onChange={(e) => vm.setPrefix(e.target.value.toUpperCase())} required />
            </label>
            <label className="block text-sm text-ink-secondary">
              Cost (optional)
              <input className={field} placeholder="0.00" type="number" min="0" step="0.01" value={vm.cost} onChange={(e) => vm.setCost(sanitizeDecimal(e.target.value))} />
            </label>
            <label className="block text-sm text-ink-secondary">
              Price, if not the base price
              <input className={field} placeholder={formatCurrency(basePrice)} type="number" min="0" step="0.01" value={vm.price} onChange={(e) => vm.setPrice(sanitizeDecimal(e.target.value))} />
            </label>
          </div>
          <div className="shrink-0 overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <caption className="px-3 py-2 text-left text-xs text-ink-muted">Untick the ones you do not sell. Photos are optional{grid.columns.length > 0 && '. A photo next to a name is used for its whole row or column'}.</caption>
              {grid.columns.length > 0 && (
                <thead>
                  <tr className="border-y border-line bg-canvas">
                    <td />
                    {grid.columns.map((column) => (
                      <th key={column} scope="col" className="px-3 py-2 text-left font-semibold text-ink-muted">
                        <span className="flex items-center gap-2">{photo(columnPhoto(column), `all ${column}`)}{column}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {grid.rows.map((row) => (
                  <tr key={row.cells[0].key} className="border-b border-line last:border-0">
                    <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-medium text-ink-primary">
                      {grid.columns.length > 0 ? <span className="flex items-center gap-2">{photo(rowPhoto(row.name), `all ${row.name}`)}{row.name}</span> : row.name}
                    </th>
                    {row.cells.map((cell, i) => (
                      <td key={cell.key} className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          {vm.isPicked(cell) && photo(cell.key, cell.name, vm.inheritedPhoto(row.name, grid.columns[i]))}
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={cell.exists || vm.isPicked(cell)}
                              disabled={cell.exists || disabled}
                              onChange={() => vm.toggleCell(cell.key)}
                              aria-label={cell.name}
                            />
                            <span className="whitespace-nowrap text-xs text-ink-muted">{cell.exists ? 'Already added' : cell.sku}</span>
                          </label>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {vm.missing.length > 0 && (
            <p className="text-xs text-warning">Nothing is chosen for {vm.missing.map((a) => a.name).join(' and ')}, so these variants will not have it.</p>
          )}
          <p className="text-xs text-ink-muted">Each one gets its own store barcode for price tags; you can change it later. They start with no stock: add it in Inventory or with a purchase order.</p>
        </>
      )}
      {vm.tooMany && <p className="text-sm text-error">Add up to {MAX_AT_ONCE} at a time.</p>}
    </>
  );
}
