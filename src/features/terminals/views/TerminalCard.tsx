import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import type { InvoiceSettings } from '../models/terminalTypes';
import { formatManilaTime } from '../models/readingFormat';
import DayStatus from './DayStatus';
import SeriesStatus from './SeriesStatus';
import StatusBadge from './StatusBadge';

interface TerminalCardProps {
  row: TerminalRow;
  invoice: InvoiceSettings | null;
  onOpen: () => void;
  onEndOfDay: () => void;
}

const Line: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[5.5rem_1fr] gap-2">
    <dt className="pt-0.5 text-ink-muted">{label}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

/** One terminal at a glance. The whole card opens its actions; a waiting Z-reading gets its own button. */
const TerminalCard: React.FC<TerminalCardProps> = ({ row: { terminal: t, status: s }, invoice, onOpen, onEndOfDay }) => (
  <li className="relative flex flex-col rounded-lg border border-line bg-white p-5 text-sm transition hover:border-brand hover:shadow-md">
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${t.name}`}
      className="absolute inset-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
    />
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="break-words text-lg font-semibold text-ink-primary">{t.name}</h3>
        {invoice?.birAccredited !== false && <p className="font-mono text-xs text-ink-muted">MIN {t.min ?? 'not set'}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {!t.isActive && <StatusBadge tone="bad">Deactivated</StatusBadge>}
        {t.isPaired ? <StatusBadge tone="ok">Tablet paired</StatusBadge> : <StatusBadge tone="warn">No tablet paired</StatusBadge>}
      </div>
    </div>
    <dl className="mt-4 space-y-3 border-t border-line pt-4">
      <Line label="Shift">
        {s?.status === 'open' ? (
          <>
            <StatusBadge tone="ok">Open</StatusBadge>
            <div className="mt-1 text-xs text-ink-muted">{s.cashier}, since {formatManilaTime(s.shiftStartedAt)}</div>
          </>
        ) : s ? (
          <StatusBadge tone="muted">No open shift</StatusBadge>
        ) : (
          <span className="text-ink-muted">-</span>
        )}
      </Line>
      <Line label="End of day">{s?.day ? <DayStatus day={s.day} /> : <span className="text-ink-muted">-</span>}</Line>
      <Line label="Invoices"><SeriesStatus terminal={t} invoice={invoice} /></Line>
    </dl>
    {s?.day?.state === 'awaiting_z' && s.day.businessDate && (
      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={onEndOfDay}
          className="relative w-full rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark"
        >
          Run the Z-reading
        </button>
      </div>
    )}
  </li>
);

export default TerminalCard;
