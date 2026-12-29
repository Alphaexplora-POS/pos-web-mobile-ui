import { useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { valueText, type Attribute } from '../models/attributeTypes';
import { useAttributes } from '../viewModels/useAttributes';
import AttributeListForm from './AttributeListForm';

const SHOWN = 12;
const action = 'rounded px-3 py-1.5 text-sm transition-colors';

/** The attribute lists of the business: Color, Letter size, Waist and any other. */
export default function AttributeLists({ canEdit }: { canEdit: boolean }) {
  const lists = useAttributes();
  const [open, setOpen] = useState<Attribute | 'new' | null>(null);
  const [asking, setAsking] = useState<Attribute | null>(null);
  const close = () => setOpen(null);

  if (lists.error) return <ErrorState message={lists.error} onRetry={lists.retry} />;

  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink-primary">Attributes</h2>
          <p className="text-sm text-ink-muted">What your products can come in. Each product uses only the ones it needs, up to three.</p>
        </div>
        {canEdit && (
          <button type="button" className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark" onClick={() => setOpen('new')}>
            Add Attribute
          </button>
        )}
      </div>
      {lists.loading ? (
        <SkeletonTable headers={['Name', 'Values', 'Products', 'Status']} rows={5} />
      ) : lists.attributes.length === 0 ? (
        <TableEmptyState message="No attributes yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-ink-muted">
                <th className="py-3 pl-4 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Values</th>
                <th className="px-3 py-2 font-semibold">Products</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                {canEdit && <th className="py-2 pr-4 font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {lists.attributes.map((a) => {
                const values = a.values.filter((v) => v.isActive);
                return (
                  <tr key={a.id} className="border-b border-line align-top last:border-0">
                    <td className="whitespace-nowrap py-3 pl-4 font-medium text-ink-primary">{a.name}</td>
                    <td className="px-3 py-3">
                      <div className="flex max-w-xl flex-wrap gap-1.5">
                        {values.slice(0, SHOWN).map((v) => (
                          <span key={v.id} className="rounded bg-surface-hover px-2 py-0.5 text-xs text-ink-secondary">{valueText(v.name, a.unit)}</span>
                        ))}
                        {values.length > SHOWN && <span className="px-1 py-0.5 text-xs text-ink-muted">and {values.length - SHOWN} more</span>}
                        {!values.length && <span className="text-xs text-ink-muted">No values yet</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3 tabular-nums">{a.productCount}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded px-3 py-1.5 text-xs ${a.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>{a.isActive ? 'Active' : 'Hidden'}</span>
                    </td>
                    {canEdit && (
                      <td className="py-2 pr-4">
                        <div className="flex gap-2">
                          <button type="button" className={`${action} bg-brand-light text-brand hover:bg-brand hover:text-white`} onClick={() => setOpen(a)}>Edit</button>
                          <button type="button" className={`${action} border border-line text-ink-secondary hover:bg-canvas`} onClick={() => setAsking(a)}>
                            {!a.isActive ? 'Show' : a.productCount > 0 ? 'Hide' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <Modal title={open === 'new' ? 'Add Attribute' : `Edit ${open.name}`} size="lg" onClose={close}>
          <AttributeListForm
            attribute={open === 'new' ? null : open}
            onSubmit={async (input) => {
              await lists.save(open === 'new' ? null : open, input);
              close();
            }}
          />
        </Modal>
      )}
      {asking && (
        <ConfirmModal
          {...(!asking.isActive
            ? { title: 'Show Attribute', confirmLabel: 'Show', message: `Offer "${asking.name}" again when variants are added?` }
            : asking.productCount > 0
              ? { title: 'Hide Attribute', confirmLabel: 'Hide', message: `Hide "${asking.name}"? Products that use it keep it. It is no longer offered to other products.` }
              : { title: 'Delete Attribute', confirmLabel: 'Delete', message: `Delete "${asking.name}" and its values? No product uses it.` })}
          onConfirm={async () => {
            if (asking.isActive && asking.productCount === 0) await lists.remove(asking);
            else await lists.setActive(asking, !asking.isActive);
            setAsking(null);
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
