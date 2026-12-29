import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import Spinner from '../../../shared/components/Spinner';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import { TRANSFER_STATUS, pieces, transferTitle, type Transfer, type TransferStatus } from '../models/transferTypes';
import { useTransfers } from '../viewModels/useTransfers';
import TransferDetail from './TransferDetail';
import TransferForm from './TransferForm';

const STATUSES: { value: TransferStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  ...(['draft', 'sent', 'received', 'cancelled'] as const).map((value) => ({ value, label: TRANSFER_STATUS[value].label })),
];

/** The Transfers tab of the inventory page. */
const Transfers: React.FC = () => {
  const { isTenantWide } = useRole();
  const { session } = useAuth();
  const vm = useTransfers();
  const { page, detail } = vm;
  const [form, setForm] = useState<{ initial?: Transfer } | null>(null);

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Status" className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={vm.status === s.value}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  vm.status === s.value ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                }`}
                onClick={() => vm.setStatus(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isTenantWide && vm.branches.length > 1 && (
              <Select
                className="w-56"
                value={vm.branchId}
                onChange={vm.setBranchId}
                options={[{ value: '', label: 'All branches' }, ...vm.branches.map((b) => ({ value: b.id, label: b.name }))]}
                title="Filter by branch"
              />
            )}
            <button type="button" className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark" onClick={() => setForm({})}>
              New transfer
            </button>
          </div>
        </div>

        {page.error ? (
          <ErrorState message={page.error} onRetry={page.refetch} />
        ) : (
          <div className="flex flex-col rounded-lg border border-line bg-white">
            <div className="overflow-x-auto" aria-busy={page.pageLoading}>
              {page.loading || page.pageLoading ? (
                <TableLoadingState columns={6} />
              ) : page.items.length === 0 ? (
                <TableEmptyState message={vm.status || vm.branchId ? 'No transfers match these filters' : 'No transfers yet'} />
              ) : (
                <table className="w-full text-base">
                  <thead>
                    <tr className="border-b border-line bg-canvas">
                      {['No.', 'From', 'To', 'Pieces', 'Made', 'Status'].map((h) => (
                        <th key={h} className="whitespace-nowrap py-3 pr-4 text-left font-semibold text-ink-muted first:pl-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {page.items.map((t) => (
                      <tr key={t.id} className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-canvas" onClick={() => vm.setOpenId(t.id)}>
                        <td className="py-3.5 pl-4 pr-4">
                          <button type="button" aria-haspopup="dialog" className="whitespace-nowrap font-medium text-ink-primary" onClick={(e) => { e.stopPropagation(); vm.setOpenId(t.id); }}>
                            #{t.transferNumber}
                          </button>
                        </td>
                        <td className="py-3.5 pr-4 text-ink-secondary">{t.fromBranchName}</td>
                        <td className="py-3.5 pr-4 text-ink-secondary">{t.toBranchName}</td>
                        <td className="py-3.5 pr-4 tabular-nums text-ink-secondary">{pieces(t.items)}</td>
                        <td className="py-3.5 pr-4 text-ink-secondary">
                          {new Date(t.createdAt).toLocaleDateString()}
                          <span className="block text-xs text-ink-muted">{t.createdByName}</span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className={`inline-block whitespace-nowrap rounded px-3 py-1 text-sm font-medium ${TRANSFER_STATUS[t.status].chip}`}>{TRANSFER_STATUS[t.status].label}</span>
                        </td>
                      </tr>
                    ))}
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
                loading={page.pageLoading}
              />
            )}
          </div>
        )}
      </div>

      {form && (
        <Modal title={form.initial ? `Edit ${transferTitle(form.initial)}` : 'New transfer'} size="lg" onClose={() => setForm(null)}>
          <TransferForm
            branches={vm.branches}
            lockedFromBranchId={isTenantWide ? null : session?.branchId}
            initial={form.initial}
            onSubmit={async (input) => {
              await vm.save(input, form.initial?.id);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        </Modal>
      )}

      {vm.openId && !form && (
        <Modal title={detail ? transferTitle(detail) : 'Transfer'} size="lg" expanded onClose={() => vm.setOpenId(null)}>
          {detail ? (
            <TransferDetail
              key={detail.id}
              transfer={detail}
              store={session?.tenantName ?? ''}
              onEdit={() => setForm({ initial: detail })}
              onSend={() => vm.send(detail.id)}
              onReceive={(items, note) => vm.receive(detail.id, items, note)}
              onCancel={() => vm.cancel(detail.id)}
            />
          ) : vm.detailError ? (
            <ErrorState message={vm.detailError} onRetry={vm.retryDetail} />
          ) : (
            <div className="flex justify-center py-12"><Spinner /></div>
          )}
        </Modal>
      )}
    </>
  );
};

export default Transfers;
