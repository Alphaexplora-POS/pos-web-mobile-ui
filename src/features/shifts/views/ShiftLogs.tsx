import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import Pagination from '../../../shared/components/Pagination';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { formatBusinessDate, formatManilaTime, formatMoney, openingIsOff } from '../../terminals/models/readingFormat';
import { Difference } from '../../terminals/views/readingParts';
import StatusBadge from '../../terminals/views/StatusBadge';
import type { ShiftLog } from '../models/shiftTypes';
import { useShiftLogs } from '../viewModels/useShiftLogs';
import ShiftDetails from './ShiftDetails';
import ShiftFilterBar from './ShiftFilterBar';

const HEADERS = ['Cashier', 'Business day', 'Opened and closed', 'Opening cash', 'Counted', 'Over or short', 'Vault deposit', 'Note'];
const RIGHT = ['Opening cash', 'Counted', 'Vault deposit'];

const ShiftRow: React.FC<{ shift: ShiftLog; showBranch: boolean; onOpen: () => void }> = ({ shift: s, showBranch, onOpen }) => {
  const isOpen = s.status === 'open';
  // the cashier closes a shift; it is only worth a line when somebody else did
  const closedBy = s.closedByName && s.closedByName !== s.cashier ? `${s.forceClosed ? 'Force-closed' : 'Closed'} by ${s.closedByName}` : null;
  return (
    <tr className="cursor-pointer border-b border-line align-top last:border-0 hover:bg-canvas transition-colors" onClick={onOpen}>
      <td className="py-2.5 pl-4 pr-3">
        <button type="button" aria-haspopup="dialog" className="text-left font-medium text-ink-primary" onClick={(e) => { e.stopPropagation(); onOpen(); }}>
          {s.cashier ?? 'Unknown cashier'}
        </button>
        <div className="max-w-[9rem] text-xs text-ink-muted">{[showBranch && s.branchName, s.terminalName].filter(Boolean).join(', ')}</div>
      </td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-secondary">{formatBusinessDate(s.businessDate) || '-'}</td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-ink-secondary">
        <div>{formatManilaTime(s.openedAt)}</div>
        {isOpen ? <StatusBadge tone="ok">Still open</StatusBadge> : <div>to {formatManilaTime(s.closedAt)}</div>}
        {closedBy && <div className="text-xs text-ink-muted">{closedBy}</div>}
      </td>
      <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">
        {formatMoney(s.openingFloat)}
        {openingIsOff(s.openingCheck) && <div className="text-xs"><Difference variance={s.openingCheck.variance} /></div>}
      </td>
      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(s.countedCash)}</td>
      <td className="whitespace-nowrap py-2.5 pr-3">{isOpen ? '-' : <Difference variance={s.cashVariance} />}</td>
      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(s.vaultDeposit)}</td>
      <td className="max-w-[12rem] truncate py-2.5 pr-4 text-ink-secondary" title={s.note ?? undefined}>
        {s.note || '-'}
      </td>
    </tr>
  );
};

/** Every shift: who sold, when, and whether the cash was right. */
const ShiftLogs: React.FC = () => {
  const vm = useShiftLogs();
  const { page } = vm;
  const [opened, setOpened] = useState<ShiftLog | null>(null);
  // an alert links to one shift: it opens by itself, and closing it shows all shifts again
  const linkedId = vm.filters.id;
  const shown = opened ?? (linkedId ? page.items.find((s) => s.id === linkedId) : null) ?? null;
  const close = () => {
    setOpened(null);
    if (linkedId) vm.setFilter({ id: '' });
  };

  return (
    <>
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
                          {h}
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

      {shown && (
        <Modal title={`Shift of ${shown.cashier ?? 'unknown cashier'}`} onClose={close} size="lg">
          <ShiftDetails shift={shown} />
        </Modal>
      )}
    </>
  );
};

export default ShiftLogs;
