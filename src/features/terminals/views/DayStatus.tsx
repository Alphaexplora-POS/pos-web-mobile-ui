import StatusBadge from './StatusBadge';
import { formatBusinessDate, formatManilaTime } from '../models/readingFormat';
import type { TerminalDay } from '../models/readingTypes';

/** Where a terminal is in its day, with what it is waiting for. */
const DayStatus: React.FC<{ day: TerminalDay }> = ({ day }) => {
  const date = formatBusinessDate(day.businessDate);
  if (day.zOverdue) {
    return (
      <>
        <StatusBadge tone="bad">Z-reading overdue</StatusBadge>
        <div className="mt-1 text-xs text-ink-muted">for {date}</div>
      </>
    );
  }
  if (day.state === 'awaiting_z') {
    return (
      <>
        <StatusBadge tone="warn">Waiting for Z-reading</StatusBadge>
        <div className="mt-1 text-xs text-ink-muted">
          {date}
          {day.endedByName ? `, ended by ${day.endedByName}` : ''}
        </div>
      </>
    );
  }
  if (day.blockedBy === 'DAY_CLOSED') {
    return (
      <>
        <StatusBadge tone="ok">Closed for the day</StatusBadge>
        {day.opensAt && <div className="mt-1 text-xs text-ink-muted">opens {formatManilaTime(day.opensAt)}</div>}
      </>
    );
  }
  return day.businessDate ? (
    <>
      <StatusBadge tone="muted">Day open</StatusBadge>
      <div className="mt-1 text-xs text-ink-muted">{date}</div>
    </>
  ) : (
    <StatusBadge tone="muted">Not started</StatusBadge>
  );
};

export default DayStatus;
