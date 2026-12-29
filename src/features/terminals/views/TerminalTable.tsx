import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import { formatManilaTime } from '../models/readingFormat';
import DayStatus from './DayStatus';
import SeriesStatus, { LeftBadge } from './SeriesStatus';
import StatusBadge from './StatusBadge';

interface TerminalTableProps {
  rows: TerminalRow[];
  showBranch: boolean;
  onOpen: (row: TerminalRow) => void;
  onEndOfDay: (row: TerminalRow) => void;
}

export const terminalHeaders = (showBranch: boolean): string[] => [...(showBranch ? ['Branch'] : []), 'Terminal', 'Tablet', 'Shift', 'End of day', 'Invoice numbers'];

const CELL = 'py-3 pr-4 first:pl-4';
const UNKNOWN = <span className="text-ink-muted">-</span>;

const Row: React.FC<Omit<TerminalTableProps, 'rows'> & { row: TerminalRow }> = ({ row, showBranch, onOpen, onEndOfDay }) => {
  const { terminal: t, status: s, branchName } = row;
  const waitsForZ = s?.day?.state === 'awaiting_z' && Boolean(s.day.businessDate);
  return (
    <tr className="cursor-pointer border-b border-line align-top transition-colors last:border-0 hover:bg-canvas" onClick={() => onOpen(row)}>
      {showBranch && <td className={`${CELL} min-w-[8rem] text-ink-secondary`}>{branchName}</td>}
      <td className={`${CELL} min-w-[9rem]`}>
        <button
          type="button"
          aria-haspopup="dialog"
          className="text-left font-medium text-ink-primary"
          onClick={(e) => { e.stopPropagation(); onOpen(row); }}
        >
          {t.name}
        </button>
        {s?.birAccredited !== false && <div className="font-mono text-xs text-ink-muted">MIN {t.min ?? 'not set'}</div>}
        {!t.isActive && <StatusBadge tone="bad">Deactivated</StatusBadge>}
      </td>
      <td className={`${CELL} whitespace-nowrap`}>
        {t.isPaired ? <StatusBadge tone="ok">Paired</StatusBadge> : <StatusBadge tone="warn">Not paired</StatusBadge>}
      </td>
      <td className={CELL}>
        {s?.status === 'open' ? (
          <>
            <StatusBadge tone="ok">Open</StatusBadge>
            <div className="mt-1 text-xs text-ink-muted">{s.cashier}, since {formatManilaTime(s.shiftStartedAt)}</div>
          </>
        ) : s ? (
          <StatusBadge tone="muted">No open shift</StatusBadge>
        ) : UNKNOWN}
      </td>
      <td className={CELL}>
        {s?.day ? <DayStatus day={s.day} /> : UNKNOWN}
        {waitsForZ && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEndOfDay(row); }}
            className="mt-2 block whitespace-nowrap rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-dark"
          >
            Run the Z-reading
          </button>
        )}
      </td>
      <td className={CELL}>
        {s?.branchSeries && !t.orSeries ? (
          <>
            <LeftBadge left={s.branchSeries.remaining} />
            <div className="mt-1 text-xs text-ink-muted">Branch series, {s.branchSeries.series}</div>
          </>
        ) : (
          <SeriesStatus terminal={t} invoice={s && { series: s.branchSeries }} />
        )}
      </td>
    </tr>
  );
};

/** One row per terminal. A row opens what can be done with it; a waiting Z-reading gets its own button. */
const TerminalTable: React.FC<TerminalTableProps> = ({ rows, ...actions }) => (
  <div className="overflow-x-auto rounded-lg border border-line bg-white">
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-line bg-canvas text-left text-ink-muted">
          {terminalHeaders(actions.showBranch).map((h) => (
            <th key={h} className="whitespace-nowrap py-3 pr-4 font-semibold first:pl-4">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => <Row key={row.terminal.id} row={row} {...actions} />)}
      </tbody>
    </table>
  </div>
);

export default TerminalTable;
