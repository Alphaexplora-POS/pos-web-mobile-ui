import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingState from '../../../shared/components/LoadingState';
import Modal from '../../../shared/components/Modal';
import Pagination from '../../../shared/components/Pagination';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { SlipButton } from '../../../shared/components/SlipPreview';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatBusinessDate, formatManilaTime, formatMoney } from '../models/readingFormat';
import { zReadingSlip } from '../models/readingSlip';
import type { SlipHeader } from '../models/readingSlip';
import type { ReadingDay } from '../models/readingTypes';
import { useDayActions } from '../viewModels/useDayActions';
import { useReadingDays } from '../viewModels/useReadingDays';
import { useReading } from '../viewModels/useReadings';
import EndOfDayModal from './EndOfDayModal';
import { ZDetails } from './ReadingDetails';
import ReadingFilterBar from './ReadingFilterBar';
import { Difference, linkButton } from './readingParts';
import StatusBadge from './StatusBadge';

const HEADERS = ['Business day', 'Terminal', 'Status', 'Shifts', 'Net sales', 'Over or short', 'Vault deposit'];
const RIGHT = ['Net sales', 'Vault deposit'];

const DayState: React.FC<{ day: ReadingDay }> = ({ day: d }) => {
  if (d.state === 'done') {
    return (
      <>
        <StatusBadge tone="ok">Z-reading #{d.readingNumber}</StatusBadge>
        {d.addsToReadingId && <div className="mt-1 text-xs text-ink-muted">adds to an earlier one</div>}
      </>
    );
  }
  if (d.state === 'overdue') return <StatusBadge tone="bad">Z-reading overdue</StatusBadge>;
  if (d.state === 'awaiting_z') return <StatusBadge tone="warn">Waiting for Z-reading</StatusBadge>;
  return <StatusBadge tone="muted">Day open</StatusBadge>;
};

const DayRow: React.FC<{ day: ReadingDay; showBranch: boolean; onOpen: () => void }> = ({ day: d, showBranch, onOpen }) => (
  <tr className="cursor-pointer border-b border-line align-top last:border-0 hover:bg-canvas transition-colors" onClick={onOpen}>
    <td className="whitespace-nowrap py-2.5 pl-4 pr-3">
      <button type="button" aria-haspopup="dialog" className="font-medium text-ink-primary" onClick={(e) => { e.stopPropagation(); onOpen(); }}>
        {formatBusinessDate(d.businessDate) || 'No date'}
      </button>
    </td>
    <td className="py-2.5 pr-3">
      <div className="whitespace-nowrap text-ink-primary">{d.terminalName ?? '-'}</div>
      {showBranch && <div className="text-xs text-ink-muted">{d.branchName}</div>}
    </td>
    <td className="whitespace-nowrap py-2.5 pr-3"><DayState day={d} /></td>
    <td className="max-w-[14rem] py-2.5 pr-3">
      <div className="text-ink-primary">{d.shiftCount}</div>
      <div className="text-xs text-ink-muted">{d.cashiers.join(', ')}</div>
    </td>
    <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">{formatMoney(d.netSales)}</td>
    <td className="whitespace-nowrap py-2.5 pr-3">
      {d.state === 'done' ? <Difference variance={d.cashVariance} /> : '-'}
      {d.shiftsOff > 0 && <div className="text-xs text-warning">{d.shiftsOff} of {d.shiftCount} {d.shiftCount === 1 ? 'shift' : 'shifts'} off</div>}
    </td>
    <td className="whitespace-nowrap py-2.5 pr-4 text-right tabular-nums">{formatMoney(d.vaultDeposits)}</td>
  </tr>
);

/** A saved Z-reading with the shifts under it. */
const SavedReading: React.FC<{ terminalId: string; readingId: string; header: SlipHeader; focusShift?: string }> = ({ terminalId, readingId, header, focusShift }) => {
  const { data: reading, error, refetch } = useReading(terminalId, readingId);
  if (error) return <ErrorState message={errorMessage(error) ?? 'Could not load this reading'} onRetry={() => void refetch()} />;
  if (!reading) return <LoadingState label="Loading the reading..." />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          {[header.branch, reading.createdAt && `run ${formatManilaTime(reading.createdAt)}${reading.generatedByName ? ` by ${reading.generatedByName}` : ''}`].filter(Boolean).join(', ')}
        </p>
        <SlipButton className={linkButton} title={`Z-reading ${reading.readingNumber} ${header.terminal}`} lines={() => zReadingSlip(reading, header, true)}>
          Preview and print
        </SlipButton>
      </div>
      <ZDetails reading={reading} header={header} focusShift={focusShift} />
    </div>
  );
};

/** Every business day of every terminal. A day opens with its Z-reading and the shift of each cashier. */
const ReadingsTab: React.FC = () => {
  const vm = useReadingDays();
  const actions = useDayActions();
  const { page } = vm;
  const [opened, setOpened] = useState<ReadingDay | null>(null);
  // an alert links to one shift: its day opens by itself, and closing it shows all days again
  const linked = vm.filters.shiftId;
  const shown = opened ?? (linked ? page.items[0] : null) ?? null;
  const close = () => {
    setOpened(null);
    if (linked) vm.setFilter({ shiftId: '' });
  };
  const header: SlipHeader | null = shown && {
    business: actions.businessName, branch: shown.branchName ?? '', terminal: shown.terminalName ?? '', min: shown.min,
    ptuNumber: shown.ptuNumber, ptuIssuedOn: shown.ptuIssuedOn, birAccredited: shown.birAccredited,
  };

  return (
    <>
      <ReadingFilterBar vm={vm} />
      {page.error ? (
        <ErrorState message={page.error} onRetry={page.refetch} />
      ) : (
        <div className="rounded-lg border border-line bg-white">
          <ViewportTable>
            <div className="flex-1 overflow-x-auto">
              {page.loading || page.pageLoading ? (
                <SkeletonTable headers={HEADERS} rows={8} />
              ) : page.items.length === 0 ? (
                <TableEmptyState message={vm.isFiltered ? 'No days match these filters' : 'No readings yet. A day appears here as soon as a cashier opens a shift'} />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-ink-muted">
                      {HEADERS.map((h) => (
                        <th key={h} className={`whitespace-nowrap py-3 pr-3 font-semibold first:pl-4 last:pr-4 ${RIGHT.includes(h) ? 'text-right' : 'text-left'}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {page.items.map((d) => (
                      <DayRow key={d.readingId ?? d.terminalId} day={d} showBranch={vm.showBranch && vm.branches.length > 1} onOpen={() => setOpened(d)} />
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

      {shown && header && (shown.readingId ? (
        <Modal title={`Z-reading #${shown.readingNumber}: ${header.terminal}, ${formatBusinessDate(shown.businessDate)}`} onClose={close} size="xl">
          <SavedReading terminalId={shown.terminalId} readingId={shown.readingId} header={header} focusShift={linked} />
        </Modal>
      ) : (
        <EndOfDayModal terminalId={shown.terminalId} header={header} actions={actions} focusShift={linked} onClose={close} />
      ))}
    </>
  );
};

export default ReadingsTab;
