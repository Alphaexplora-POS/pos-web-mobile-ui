import ErrorState from '../../../shared/components/ErrorState';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatBusinessDate, formatManilaTime, formatMoney, openingIsOff } from '../../terminals/models/readingFormat';
import { Difference, OpeningRows, Row } from '../../terminals/views/readingParts';
import { closedHow, MOVEMENT_LABELS, type ShiftLog } from '../models/shiftTypes';
import { useCashMovements } from '../viewModels/useShiftLogs';

const Movements: React.FC<{ shiftId: string }> = ({ shiftId }) => {
  const { data: movements, error, refetch } = useCashMovements(shiftId);
  if (error) return <ErrorState message={errorMessage(error) ?? 'Could not load the cash movements'} onRetry={() => void refetch()} />;
  if (!movements) return <p className="text-sm text-ink-muted">Loading...</p>;
  if (movements.length === 0) return <p className="text-sm text-ink-muted">No cash was put in or taken out during this shift.</p>;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line">
      {movements.map((m) => (
        <li key={m.id} className="flex items-start justify-between gap-4 px-3 py-2 text-sm">
          <div className="min-w-0">
            <div className="font-medium text-ink-primary">
              {MOVEMENT_LABELS[m.type] ?? m.type}
              {m.reasonLabel && <span className="font-normal text-ink-secondary">, {m.reasonLabel}</span>}
            </div>
            {m.notes && <div className="text-ink-secondary [overflow-wrap:anywhere]">{m.notes}</div>}
            <div className="text-xs text-ink-muted">{[formatManilaTime(m.createdAt), m.performedByName].filter(Boolean).join(', ')}</div>
          </div>
          <span className="shrink-0 tabular-nums text-ink-primary">{formatMoney(m.type === 'addition' ? m.amount : -m.amount)}</span>
        </li>
      ))}
    </ul>
  );
};

const ShiftDetails: React.FC<{ shift: ShiftLog }> = ({ shift: s }) => (
  <div className="space-y-5">
    <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      <dl>
        <Row label="Branch" value={s.branchName ?? '-'} />
        <Row label="Terminal" value={s.terminalName ?? '-'} />
        <Row label="Business day" value={formatBusinessDate(s.businessDate) || '-'} />
        <Row label="Opened" value={formatManilaTime(s.openedAt)} />
        <Row label="Closed" value={s.closedAt ? formatManilaTime(s.closedAt) : 'Still open'} />
        {s.status === 'closed' && <Row label="How it ended" value={closedHow(s)} />}
        {s.closedByName && <Row label="Closed by" value={s.closedByName} />}
        {s.forceCloseReason && <Row label="Reason" value={s.forceCloseReason} />}
      </dl>
      <dl>
        <Row label="Opening cash" value={formatMoney(s.openingFloat)} />
        {s.status === 'closed' && (
          <>
            <Row label="Sales recorded" value={s.saleCount === null ? '-' : String(s.saleCount)} />
            <Row label="Net sales" value={formatMoney(s.netSales)} />
            <Row label="Expected cash" value={formatMoney(s.expectedCash)} />
            <Row label="Counted cash" value={s.countedCash === null ? 'Not counted' : formatMoney(s.countedCash)} strong />
            {!!s.vaultDeposit && <Row label="Put in the vault" value={formatMoney(s.vaultDeposit)} />}
            {!!s.vaultDeposit && s.countedCash !== null && <Row label="Left in the drawer" value={formatMoney(s.countedCash - s.vaultDeposit)} />}
          </>
        )}
      </dl>
    </div>
    {s.status === 'closed' && (
      <div className="space-y-1 text-sm text-ink-secondary">
        <p>
          <Difference variance={s.cashVariance} />
          {s.countAttempts > 0 && ` after ${s.countAttempts} ${s.countAttempts === 1 ? 'count' : 'counts'} that did not match`}
        </p>
        {s.note && <p className="[overflow-wrap:anywhere]">Note: {s.note}</p>}
      </div>
    )}
    {openingIsOff(s.openingCheck) && (
      <section>
        <h3 className="mb-1 text-sm font-semibold text-ink-primary">Opening cash</h3>
        <OpeningRows check={s.openingCheck} openingCash={s.openingFloat} />
      </section>
    )}
    <section>
      <h3 className="mb-2 text-sm font-semibold text-ink-primary">Cash in, cash out and deposits</h3>
      <Movements shiftId={s.id} />
    </section>
  </div>
);

export default ShiftDetails;
