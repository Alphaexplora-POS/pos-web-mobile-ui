import { OR_LOW_THRESHOLD } from '../models/terminalTypes';
import type { BranchSeries, Terminal } from '../models/terminalTypes';
import StatusBadge from './StatusBadge';

/** True when a new range should be asked for now. */
export const isLow = (left: number): boolean => left <= OR_LOW_THRESHOLD;

/** How many invoice numbers are left in a series. */
export const LeftBadge: React.FC<{ left: number }> = ({ left }) => {
  if (left === 0) return <StatusBadge tone="bad">Range used up</StatusBadge>;
  return <StatusBadge tone={isLow(left) ? 'warn' : 'ok'}>{left.toLocaleString()} left</StatusBadge>;
};

/** Where a terminal takes its invoice numbers from. */
const SeriesStatus: React.FC<{ terminal: Terminal; invoice: { series: BranchSeries | null } | null }> = ({ terminal: t, invoice }) => {
  if (t.orSeries) {
    return (
      <>
        <LeftBadge left={t.orRemaining ?? 0} />
        <div className="mt-1 text-xs text-ink-muted">Its own series, {t.orSeries}</div>
      </>
    );
  }
  if (!invoice) return <span className="text-ink-muted">-</span>;
  return invoice.series ? <StatusBadge tone="muted">Branch series</StatusBadge> : <StatusBadge tone="bad">Selling blocked</StatusBadge>;
};

export default SeriesStatus;
