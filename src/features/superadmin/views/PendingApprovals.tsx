import { useState } from 'react';
import PageLayout from '../../../shared/components/PageLayout';
import ErrorState from '../../../shared/components/ErrorState';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import Pagination from '../../../shared/components/Pagination';
import ViewportTable from '../../../shared/components/ViewportTable';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { businessTypeLabel } from '../../../shared/models/businessTypes';
import type { ApprovalTab, OwnerStatus, PendingOwner } from '../models/pendingApi';
import { useApprovalsViewModel } from '../viewModels/useApprovalsViewModel';
import { ActionButton, formatDate, ReasonModal, SearchBox, StatusPill } from './parts';

const TABS: { key: ApprovalTab; label: string; empty: string }[] = [
  { key: 'pending', label: 'Pending', empty: 'No sign-ups are waiting' },
  { key: 'approved', label: 'Approved', empty: 'No approved registrations yet' },
  { key: 'rejected', label: 'Rejected', empty: 'No rejected registrations' },
];

const STATUS: Record<OwnerStatus, { label: string; tone: 'good' | 'wait' | 'bad' | 'off' }> = {
  pending: { label: 'Pending', tone: 'wait' },
  approved: { label: 'Approved', tone: 'good' },
  rejected: { label: 'Rejected', tone: 'bad' },
  deactivated: { label: 'Deactivated', tone: 'off' },
};

const HEADERS = ['Business', 'Owner', 'Registered', 'Status', ''];

const PendingApprovals: React.FC = () => {
  const [target, setTarget] = useState<{ owner: PendingOwner; action: 'approve' | 'reject' | 'activate' } | null>(null);
  const vm = useApprovalsViewModel();
  const { page } = vm;
  const close = () => setTarget(null);
  const confirm = async (action: (owner: PendingOwner) => Promise<boolean>) => {
    if (target && (await action(target.owner))) close();
  };

  return (
    <PageLayout title="Owner Approvals">
      {page.error && (
        <div className="mb-4">
          <ErrorState message={page.error} onRetry={page.refetch} />
        </div>
      )}
      <div className="bg-white rounded-lg border border-line p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => vm.setTab(t.key)}
                className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
                  vm.tab === t.key ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-canvas'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <SearchBox value={vm.search} onChange={vm.setSearch} label="Search business, owner or email" />
        </div>

        <ViewportTable>
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
            {page.loading && page.totalCount === 0 ? (
              <SkeletonTable headers={HEADERS} rows={5} />
            ) : page.items.length === 0 ? (
              <TableEmptyState message={vm.search ? 'Nothing matches your search' : TABS.find((t) => t.key === vm.tab)!.empty} />
            ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="bg-canvas border-b border-line">
                    <th className="py-3 pl-4 pr-3 text-left font-semibold text-ink-muted">Business</th>
                    <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Owner</th>
                    <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Registered</th>
                    <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Status</th>
                    <th className="py-3 pr-4 text-right font-semibold text-ink-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {page.items.map((owner) => {
                    const busy = vm.busyId === owner.id;
                    return (
                      <tr key={owner.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="font-medium text-ink-primary">{owner.tenantName}</div>
                          <div className="text-sm text-ink-muted">{businessTypeLabel(owner.businessType)}{owner.birAccredited === false && ', no BIR accreditation'}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="text-ink-secondary">{owner.firstName} {owner.lastName}</div>
                          <div className="text-sm text-ink-muted [overflow-wrap:anywhere]">{owner.email}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-ink-secondary">{formatDate(owner.createdAt)}</td>
                        <td className="py-2.5 pr-3">
                          <StatusPill tone={STATUS[owner.status].tone}>{STATUS[owner.status].label}</StatusPill>
                        </td>
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center justify-end gap-2">
                            {(owner.status === 'pending' || owner.status === 'rejected') && (
                              <ActionButton onClick={() => setTarget({ owner, action: 'approve' })} disabled={busy}>Approve</ActionButton>
                            )}
                            {owner.status === 'pending' && (
                              <ActionButton variant="danger" onClick={() => setTarget({ owner, action: 'reject' })} disabled={busy}>Reject</ActionButton>
                            )}
                            {owner.status === 'deactivated' && (
                              <ActionButton onClick={() => setTarget({ owner, action: 'activate' })} disabled={busy}>Activate</ActionButton>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {page.totalCount > 0 && (
            <Pagination
              page={page.page}
              totalPages={page.totalPages}
              onPageChange={page.goToPage}
              totalCount={page.totalCount}
              pageStart={page.pageStart}
              pageEnd={page.pageEnd}
            />
          )}
        </ViewportTable>
        {vm.tab === 'approved' && (
          <p className="mt-3 text-xs text-ink-muted">To stop a business that is already approved, suspend it in Businesses.</p>
        )}
      </div>

      {target?.action === 'approve' && (
        <ConfirmModal
          title="Approve registration"
          message={`Approve "${target.owner.tenantName}"? Its owner will be able to sign in immediately.`}
          confirmLabel="Approve"
          onConfirm={() => confirm(vm.approve)}
          onClose={close}
        />
      )}
      {target?.action === 'reject' && (
        <ReasonModal
          title="Reject registration"
          message={`Reject "${target.owner.tenantName}"? Its owner will not be able to sign in. You can still approve it later.`}
          confirmLabel="Reject"
          onConfirm={(reason) => vm.reject(target.owner, reason)}
          onClose={close}
        />
      )}
      {target?.action === 'activate' && (
        <ConfirmModal
          title="Activate account"
          message={`Let the owner of "${target.owner.tenantName}" sign in again?`}
          confirmLabel="Activate"
          onConfirm={() => confirm(vm.activate)}
          onClose={close}
        />
      )}
    </PageLayout>
  );
};

export default PendingApprovals;
