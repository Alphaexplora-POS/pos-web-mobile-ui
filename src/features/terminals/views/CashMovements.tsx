import ErrorState from '../../../shared/components/ErrorState';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatManilaTime, formatMoney } from '../models/readingFormat';
import { MOVEMENT_LABELS } from '../models/shiftTypes';
import { useCashMovements } from '../viewModels/useReadings';

/** Cash in, cash out and deposits of one shift. */
const CashMovements: React.FC<{ shiftId: string }> = ({ shiftId }) => {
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

export default CashMovements;
