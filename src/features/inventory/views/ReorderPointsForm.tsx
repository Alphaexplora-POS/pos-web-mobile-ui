import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import ErrorState from '../../../shared/components/ErrorState';
import { SkeletonList } from '../../../shared/components/Skeletons';
import { sanitizeInteger } from '../../../shared/utils/numeric';
import VariantThumb from '../../products/views/VariantThumb';
import { useReorderPoints } from '../viewModels/useReorderPoints';
import type { ReorderPointsInput } from '../models/inventoryTypes';

interface ReorderPointsFormProps {
  productIds: string[];
  /** Limit the list to these variants. Omit for every variant. */
  variantIds?: string[];
  branches: { id: string; name: string }[];
  /** null = all branches. */
  defaultBranchId: string | null;
  onSubmit: (input: ReorderPointsInput) => Promise<void>;
  onDone: () => void;
}

/** When to order again, per variant, for one branch or for all of them at once. */
export default function ReorderPointsForm({ onDone, ...props }: ReorderPointsFormProps) {
  const vm = useReorderPoints({ ...props, onDone });

  if (vm.loadError) return <ErrorState message={vm.loadError} onRetry={vm.reload} />;

  return (
    <form onSubmit={(e) => { e.preventDefault(); void vm.save(); }} className="space-y-4">
      <p className="text-sm text-ink-secondary">
        When the stock is down to this number, the product is marked as low and is suggested for a purchase order. Use 0 for no reorder point.
        {vm.perBranch && <span className="font-medium text-ink-primary"> Every branch gets the number you type; it is not a total.</span>}
      </p>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-canvas p-3">
        {props.branches.length > 1 && (
          <div className="w-full sm:w-56">
            <label className="mb-1 block text-sm text-ink-secondary">Branch</label>
            <Select
              value={vm.branchId}
              onChange={vm.chooseBranch}
              options={[{ value: '', label: `All ${props.branches.length} branches` }, ...props.branches.map((b) => ({ value: b.id, label: b.name }))]}
              className="w-full"
            />
          </div>
        )}
        {vm.variants.length > 1 && (
          <>
            <div>
              <label htmlFor="reorder-set-all" className="block text-sm text-ink-secondary">Set all to</label>
              <input
                id="reorder-set-all"
                inputMode="numeric"
                maxLength={7}
                value={vm.setAllValue}
                onChange={(e) => vm.setSetAllValue(sanitizeInteger(e.target.value))}
                className="mt-1 w-24 rounded-md border border-line bg-white px-3 py-2"
              />
            </div>
            <button
              type="button"
              className="rounded-md border border-brand px-3 py-2 text-sm font-medium text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              onClick={vm.applyToAll}
              disabled={vm.setAllValue === ''}
            >
              Apply to all {vm.variants.length}
            </button>
          </>
        )}
      </div>

      {vm.loading ? (
        <SkeletonList />
      ) : vm.groups.length === 0 ? (
        <p className="rounded-lg border border-line p-4 text-sm text-ink-muted">No variants yet. Add variants in SKU management first.</p>
      ) : (
        <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-line">
          {vm.groups.map(({ product, variants }) => (
            <section key={product.id} aria-label={product.name}>
              {vm.groups.length > 1 && (
                <h3 className="sticky top-0 z-10 border-b border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink-primary">{product.name}</h3>
              )}
              <ul>
                {variants.map((v) => {
                  const saved = vm.savedPoint(v);
                  return (
                    <li key={v.id} className="flex items-center gap-3 border-b border-line px-3 py-2 text-sm last:border-0">
                      <span className="hidden sm:block"><VariantThumb url={v.imageUrl} size="sm" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-ink-primary [overflow-wrap:anywhere]">
                          {v.label}
                          {!v.isActive && <span className="ml-2 text-xs font-normal text-ink-muted">(inactive)</span>}
                        </p>
                        <p className="text-xs text-ink-muted [overflow-wrap:anywhere]">{v.sku}</p>
                      </div>
                      <p className="w-[4.5rem] shrink-0 text-right">
                        <span className="block text-xs text-ink-muted">{vm.perBranch ? 'Per branch' : 'On hand'}</span>
                        <span className="tabular-nums text-ink-primary">{vm.onHand(v)}</span>
                      </p>
                      <label className="shrink-0 text-xs text-ink-muted">
                        Reorder at
                        <input
                          inputMode="numeric"
                          maxLength={7}
                          aria-label={`Reorder point of ${v.sku}`}
                          value={vm.edits[v.id] ?? (saved === null ? '' : String(saved))}
                          placeholder={saved === null ? 'Varies' : '0'}
                          onChange={(e) => vm.edit(v.id, sanitizeInteger(e.target.value))}
                          className="mt-0.5 block w-20 rounded-md border border-line px-2 py-1.5 text-right text-sm text-ink-primary"
                        />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {vm.hasVaried && <p className="text-xs text-ink-muted">"Varies" means the branches have different numbers. Leave it blank to keep them.</p>}
      {vm.error && <p role="alert" className="text-sm text-error">{vm.error}</p>}
      <LoadingButton loading={vm.saving} loadingLabel="Saving…" disabled={vm.changed.length === 0}>
        {vm.changed.length > 1 ? `Save ${vm.changed.length} reorder points` : 'Save reorder point'}
      </LoadingButton>
    </form>
  );
}
