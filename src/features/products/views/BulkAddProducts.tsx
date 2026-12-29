import { useRef } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import type { Branch } from '../../../shared/models/branchTypes';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { BULK_MAX_ROWS, headingOf, type BulkRow } from '../models/bulkProducts';
import { valueText } from '../models/attributeTypes';
import { useBulkAdd } from '../viewModels/useBulkAdd';

interface BulkAddProductsProps {
  branches: Branch[];
  isOwner: boolean;
  isPharmacy: boolean;
  onSaved: () => void;
  onCancel: () => void;
}

const secondary = 'rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas disabled:opacity-50';
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

const BulkAddProducts: React.FC<BulkAddProductsProps> = ({ branches, isOwner, isPharmacy, onSaved, onCancel }) => {
  const picker = useRef<HTMLInputElement>(null);
  const vm = useBulkAdd(branches.length === 1 ? branches[0].id : undefined);
  const problems = new Map<number, { field: string; message: string }[]>();
  vm.errors.forEach((e) => problems.set(e.row, [...(problems.get(e.row) ?? []), e]));
  const general = vm.errors.filter((e) => !vm.file?.rows.some((r) => r.row === e.row));
  // with something to fix, only those lines are shown
  const shown = (vm.file?.rows ?? []).filter((r) => problems.size === 0 || problems.has(r.row));
  const some = (field: keyof BulkRow) => shown.some((r) => r[field] !== undefined);

  return (
    <div className="space-y-5">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-secondary">
        {vm.active.length > 0 && (
          <li>
            Choose the attributes your products come in. Each one gets a column.
            <span className="mt-2 flex flex-wrap gap-2">
              {vm.active.map((a) => {
                const on = vm.inTemplate.includes(a);
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => vm.toggleColumn(a)}
                    className={`rounded-full border px-3 py-1 text-sm transition-colors ${on ? 'border-brand bg-brand-light font-medium text-brand' : 'border-line hover:bg-canvas'}`}
                  >
                    {a.name}
                  </button>
                );
              })}
            </span>
          </li>
        )}
        <li>
          <button type="button" className="font-medium text-brand hover:underline" onClick={() => vm.downloadTemplate({ owner: isOwner, pharmacy: isPharmacy })}>Download the template</button> and open it in Excel or Google Sheets.
        </li>
        <li>
          Write one line per SKU. Lines with the same product name become one product with several variants. Leave an attribute empty when a product does not have it. Categories must exist already.
          Up to {BULK_MAX_ROWS} lines.
          {!isOwner && ' Only the owner sets prices, so you can add SKUs to products that are already in the shop, not new products.'}
        </li>
        <li>Set the Barcode and SKU columns to Text first, so Excel does not change long numbers. Save as CSV.</li>
        <li>Choose the file here. Nothing is saved until everything is right and you press Save.</li>
      </ol>

      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className={secondary} disabled={vm.busy !== null || vm.loadingAttributes} onClick={() => picker.current?.click()}>
          {vm.file ? 'Choose another file' : 'Choose CSV file'}
        </button>
        <input
          ref={picker}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            e.target.value = ''; // so the corrected file can be chosen again
            if (chosen) void vm.chooseFile(chosen);
          }}
        />
        {vm.file && <span className="py-2 text-sm text-ink-primary">{vm.file.name}</span>}
        {vm.needsBranch && branches.length > 1 && (
          <div className="w-64">
            <span className="mb-1 block text-sm text-ink-secondary">Opening stock goes to</span>
            <Select value={vm.branchId} onChange={vm.chooseBranch} options={branches.map((b) => ({ value: b.id, label: b.name }))} placeholder="Choose a branch" disabled={vm.busy === 'saving'} />
          </div>
        )}
      </div>

      {vm.file && vm.file.unknown.length > 0 && (
        <p className="rounded-md bg-warning/10 px-3 py-2 text-sm text-warning">Not used: {vm.file.unknown.join(', ')}. Check the headings with the template. A size or color needs the name of one of your attributes, for example Letter size.</p>
      )}
      {vm.failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">
          {vm.failed}
          {vm.file && vm.file.errors.length === 0 && <button type="button" className="font-medium underline" onClick={vm.checkAgain}>Check again</button>}
        </div>
      )}
      {general.length > 0 && (
        <ul role="alert" className="rounded-md border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">
          {general.map((e, i) => <li key={i}>{e.message}</li>)}
        </ul>
      )}
      <p role="status" className="text-sm text-ink-secondary">
        {vm.busy === 'reading' || vm.busy === 'checking'
          ? 'Checking the file. Nothing is saved yet…'
          : problems.size > general.length
            ? `${shown.length} line${shown.length === 1 ? ' needs' : 's need'} fixing. Correct the file and choose it again.`
            : vm.ready && vm.checked
              ? `Everything is right: ${vm.checked.products} product${vm.checked.products === 1 ? '' : 's'}, ${vm.checked.variants} SKU${vm.checked.variants === 1 ? '' : 's'}.`
              : vm.needsBranch && !vm.branchId
                ? 'Choose the branch that gets the opening stock.'
                : ''}
      </p>

      {vm.ready && vm.checked && vm.checked.notes.length > 0 && (
        <ul className="max-h-32 space-y-1 overflow-auto rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink-secondary">
          {vm.checked.notes.map((n, i) => <li key={i}>Line {n.row}: {n.message}</li>)}
        </ul>
      )}

      {shown.length > 0 && (
        <div className="max-h-[45vh] overflow-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-canvas">
              <tr className="border-b border-line text-left text-ink-muted">
                {['Line', 'Product', 'Category', 'SKU', 'Variant'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>)}
                <th className="px-3 py-2 text-right font-semibold">Price</th>
                {some('cost') && <th className="px-3 py-2 text-right font-semibold">Cost</th>}
                {some('openingStock') && <th className="px-3 py-2 text-right font-semibold">Stock</th>}
                {some('expiryDate') && <th className="px-3 py-2 font-semibold">Expires</th>}
                {problems.size > 0 && <th className="px-3 py-2 font-semibold">What to fix</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.row} className="border-b border-line align-top last:border-0">
                  <td className="px-3 py-2 tabular-nums text-ink-muted">{r.row}</td>
                  <td className="px-3 py-2 font-medium text-ink-primary">{r.name}</td>
                  <td className="px-3 py-2">{r.category}</td>
                  <td className="px-3 py-2">{r.sku}{r.barcode && <span className="block text-xs text-ink-muted">{r.barcode}</span>}</td>
                  <td className="px-3 py-2">{r.options?.map((o) => valueText(o.value, vm.attributes.find((a) => a.id === o.attributeId)?.unit)).join(' - ')}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.price === undefined ? '' : formatCurrency(r.price)}</td>
                  {some('cost') && <td className="px-3 py-2 text-right tabular-nums">{r.cost === undefined ? '' : formatCurrency(r.cost)}</td>}
                  {some('openingStock') && <td className="px-3 py-2 text-right tabular-nums">{r.openingStock}</td>}
                  {some('expiryDate') && <td className="whitespace-nowrap px-3 py-2">{r.expiryDate && day(r.expiryDate)}</td>}
                  {problems.size > 0 && (
                    <td className="px-3 py-2 text-error">
                      {problems.get(r.row)?.map((p, i) => <p key={i}>{headingOf(p.field, vm.attributes) && <b className="font-semibold">{headingOf(p.field, vm.attributes)}: </b>}{p.message}</p>)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button type="button" className={secondary} disabled={vm.busy === 'saving'} onClick={onCancel}>Close</button>
        <LoadingButton
          type="button"
          loading={vm.busy === 'saving'}
          loadingLabel="Saving…"
          disabled={!vm.ready || vm.busy !== null}
          onClick={async () => { if (await vm.save()) onSaved(); }}
        >
          {vm.ready && vm.checked ? `Save ${vm.checked.variants} SKU${vm.checked.variants === 1 ? '' : 's'}` : 'Save'}
        </LoadingButton>
      </div>
    </div>
  );
};

export default BulkAddProducts;
