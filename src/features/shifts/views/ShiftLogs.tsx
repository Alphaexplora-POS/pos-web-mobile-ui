import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingButton from '../../../shared/components/LoadingButton';
import Modal from '../../../shared/components/Modal';
import PageLayout from '../../../shared/components/PageLayout';
import Pagination from '../../../shared/components/Pagination';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { formatBusinessDate, formatManilaTime, formatMoney } from '../../terminals/models/readingFormat';
import { Difference, linkButton } from '../../terminals/views/readingParts';
import StatusBadge from '../../terminals/views/StatusBadge';
import type { ShiftLog } from '../models/shiftTypes';
import { useShiftLogs } from '../viewModels/useShiftLogs';
import ShiftDetails from './ShiftDetails';
import ShiftFilterBar from './ShiftFilterBar';

const HEADERS = ['Cashier', 'Business day', 'Opened', 'Closed', 'Opening cash', 'Counted', 'Over or short', 'Vault deposit', 'Note', ''];
const RIGHT = ['Opening cash', 'Counted', 'Vault deposit'];

const ShiftRow: React.FC<{ shift: ShiftLog; showBranch: boolean; onOpen: () => void }> = ({ shift: s, showBranch, onOpen }) => {
  const isOpen = s.status === 'open';
  // the cashier closes a shift; it is only worth a line when somebody else did
  const closedBy = s.closedByName && s.closedByName !== s.cashier ? `${s.forceClosed ? 'Force-closed' : 'Closed'} by ${s.closedByName}` : null;
  return (
    <tr className="border-b border-line align-top last:border-0 hover:bg-canvas transition-colors">
      <td className="py-2.5 pl-4 pr-3">
        <div className="font-medium text-ink-primary">{s.cashier ?? 'Unknown cashier'}</div>
        <div className="text-xs text-ink-muted">{[showBranch && s.branchName, s.terminalName].filter(Boolean).join(', ')}</div>
      </td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-secondary">{formatBusinessDate(s.businessDate) || '-'}</td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-secondary">{formatManilaTime(s.openedAt)}</td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-secondary">
        {isOpen ? <StatusBadge tone="ok">Open</StatusBadge> : formatManilaTime(s.closedAt)}
        {closedBy && <div className="text-xs text-ink-muted">{closedBy}</div>}
      </td>
      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(s.openingFloat)}</td>
      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(s.countedCash)}</td>
      <td className="whitespace-nowrap py-2.5 pr-3">{isOpen ? '-' : <Difference variance={s.cashVariance} />}</td>
      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(s.vaultDeposit)}</td>
      <td className="max-w-[14rem] truncate py-2.5 pr-3 text-ink-secondary" title={s.note ?? undefined}>
        {s.note || '-'}
      </td>
      <td className="py-2.5 pr-4 text-right">
        <button type="button" className={linkButton} onClick={onOpen}>
          Details
        </button>
      </td>
    </tr>
  );
};

/** Every shift: who sold, when, and whether the cash was right. */
const ShiftLogs: React.FC = () => {
  const vm = useShiftLogs();
  const { page } = vm;
  const [opened, setOpened] = useState<ShiftLog | null>(null);

  return (
    <PageLayout
      title="Shift Logs"
      actions={
        <LoadingButton type="button" loading={vm.isExporting} loadingLabel="Exporting..." disabled={page.totalCount === 0} onClick={() => void vm.exportCsv()}>
          Download CSV
        </LoadingButton>
      }
    >
      <ShiftFilterBar vm={vm} />
      {page.error ? (
        <ErrorState message={page.error} onRetry={page.refetch} />
      ) : (
        <div className="rounded-lg border border-line bg-white">
          <ViewportTable>
            <div className="flex-1 overflow-x-auto">
              {page.loading || page.pageLoading ? (
                <SkeletonTable headers={HEADERS} rows={8} />
              ) : page.items.length === 0 ? (
                <TableEmptyState message={vm.isFiltered ? 'No shifts match these filters' : 'No shifts yet. They appear here as soon as a cashier opens one'} />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-ink-muted">
                      {HEADERS.map((h) => (
                        <th key={h} className={`whitespace-nowrap py-3 pr-3 font-semibold first:pl-4 ${RIGHT.includes(h) ? 'text-right' : 'text-left'}`}>
                          {h || <span className="sr-only">Actions</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {page.items.map((s) => (
                      <ShiftRow key={s.id} shift={s} showBranch={vm.showBranch} onOpen={() => setOpened(s)} />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination
              page={page.page}
              totalPages={page.totalPages}
              onPageChange={page.goToPage}
              totalCount={page.totalCount}
              pageStart={page.pageStart}
              pageEnd={page.pageEnd}
              loading={page.pageLoading}
            />
          </ViewportTable>
        </div>
      )}

      {opened && (
        <Modal title={`Shift of ${opened.cashier ?? 'unknown cashier'}`} onClose={() => setOpened(null)} size="lg">
          <ShiftDetails shift={opened} />
        </Modal>
      )}
    </PageLayout>
  );
};

export default ShiftLogs;
