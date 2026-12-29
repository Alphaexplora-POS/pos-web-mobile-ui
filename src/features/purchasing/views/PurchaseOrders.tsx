import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../../../shared/components/Modal';
import Select from '../../../shared/components/Select';
import Pagination from '../../../shared/components/Pagination';
import ErrorState from '../../../shared/components/ErrorState';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { usePurchaseOrdersViewModel } from '../viewModels/usePurchaseOrdersViewModel';
import type { PurchaseOrderFilters } from '../models/purchaseOrderTypes';
import PurchaseOrderForm from './PurchaseOrderForm';
import PurchaseOrderDetail from './PurchaseOrderDetail';
import StatusBadge from './StatusBadge';

const VIEWS: { id: PurchaseOrderFilters['view']; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'received', label: 'Received' },
  { id: 'all', label: 'All' },
];

const PurchaseOrders: React.FC = () => {
  const { isTenantWide } = useRole();
  const { session } = useAuth();
  const vm = usePurchaseOrdersViewModel(session?.branchId);
  const [searchParams, setSearchParams] = useSearchParams();
  // ?reorder=<branch>: a new order with what is low there, from the dashboard
  const reorderBranchId = searchParams.get('reorder');
  const [creating, setCreating] = useState(Boolean(reorderBranchId));
  const closeForm = () => {
    setCreating(false);
    if (reorderBranchId) setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('reorder');
      return next;
    }, { replace: true });
  };
  const { orders } = vm;
  const branchName = (id: string) => vm.branches.find((b) => b.id === id)?.name ?? '';
  const lockedBranchId = isTenantWide ? null : session?.branchId ?? null;

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  vm.view === v.id ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                }`}
                onClick={() => vm.setView(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {isTenantWide && vm.branches.length > 1 && (
              <Select
                value={vm.branchId}
                onChange={vm.setBranchId}
                options={[{ value: '', label: 'All branches' }, ...vm.branches.map((b) => ({ value: b.id, label: b.name }))]}
                placeholder="All branches"
                title="Filter by branch"
              />
            )}
            <button type="button" className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark" onClick={() => setCreating(true)}>
              New Purchase Order
            </button>
          </div>
        </div>

        {orders.error ? (
          <ErrorState message={orders.error} onRetry={orders.refetch} />
        ) : (
          <div className="flex flex-col rounded-lg border border-line bg-white">
            <div className="overflow-x-auto" aria-busy={orders.loading}>
              {orders.loading ? (
                <TableLoadingState columns={7} />
              ) : orders.items.length === 0 ? (
                <TableEmptyState message={vm.view === 'open' ? 'No open purchase orders' : 'No purchase orders found'} />
              ) : (
                <table className="w-full text-base">
                  <thead>
                    <tr className="border-b border-line bg-canvas">
                      <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Supplier</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Branch</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Expected</th>
                      <th className="py-3 text-right font-semibold text-ink-muted">Items</th>
                      <th className="py-3 text-right font-semibold text-ink-muted">Received</th>
                      <th className="py-3 text-right font-semibold text-ink-muted">Total</th>
                      <th className="py-3 pl-6 pr-4 text-left font-semibold text-ink-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.items.map((po) => (
                      <tr
                        key={po.id}
                        className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-canvas"
                        onClick={() => vm.setSelectedId(po.id)}
                      >
                        <td className="py-3.5 pl-4 font-medium text-ink-primary">{po.supplierName || 'No supplier'}</td>
                        <td className="py-3.5 text-ink-secondary">{branchName(po.branchId) || '—'}</td>
                        <td className="py-3.5 text-ink-secondary">{po.expectedDate ?? '—'}</td>
                        <td className="py-3.5 text-right">{po.itemCount}</td>
                        <td className="py-3.5 text-right">{po.receivedQty} / {po.expectedQty}</td>
                        <td className="py-3.5 text-right">{formatCurrency(po.totalCost)}</td>
                        <td className="py-3.5 pl-6 pr-4"><StatusBadge status={po.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {orders.totalCount > 0 && (
              <Pagination
                page={orders.page}
                totalPages={orders.totalPages}
                onPageChange={orders.goToPage}
                totalCount={orders.totalCount}
                pageStart={orders.pageStart}
                pageEnd={orders.pageEnd}
                loading={orders.pageLoading}
              />
            )}
          </div>
        )}
      </div>

      {creating && (
        <Modal title="New Purchase Order" size="xl" onClose={closeForm}>
          <PurchaseOrderForm
            branches={vm.branches}
            lockedBranchId={lockedBranchId}
            reorderBranchId={reorderBranchId}
            options={vm.options}
            optionsLoading={vm.optionsLoading}
            onSubmit={vm.create}
            onDone={closeForm}
          />
        </Modal>
      )}

      {vm.selectedId && (
        <Modal title="Purchase Order" size="xl" onClose={() => vm.setSelectedId(null)}>
          <PurchaseOrderDetail
            order={vm.detail}
            loading={vm.detailLoading}
            error={vm.detailError}
            branchName={vm.detail ? branchName(vm.detail.branchId) : ''}
            onReceive={vm.receive}
            onAddPapers={vm.addPapers}
            onReload={vm.reloadDetail}
            onClose={() => vm.setSelectedId(null)}
          />
        </Modal>
      )}
    </>
  );
};

export default PurchaseOrders;
