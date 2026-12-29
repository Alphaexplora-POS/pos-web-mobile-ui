import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import { formatBusinessDate, formatManilaTime } from '../models/readingFormat';

/** What can be done with one terminal. Each opens its own dialog, except the shifts, which have their own tab. */
export type TerminalAction = 'day' | 'shifts' | 'history' | 'changes' | 'force';

interface TerminalActionsProps {
  row: TerminalRow;
  /** Without it there is no MIN and no permit to show. */
  birAccredited: boolean;
  onPick: (action: TerminalAction) => void;
}

interface Item {
  action: TerminalAction;
  label: string;
  hint: string;
  tone?: 'primary' | 'danger';
}

const TONE = {
  primary: { box: 'border-brand bg-brand hover:bg-brand-dark', label: 'text-white', hint: 'text-white/80' },
  danger: { box: 'border-line hover:border-error hover:bg-error/5', label: 'text-error', hint: 'text-ink-muted' },
  plain: { box: 'border-line hover:border-brand hover:bg-canvas', label: 'text-ink-primary', hint: 'text-ink-muted' },
};

const TerminalActions: React.FC<TerminalActionsProps> = ({ row: { terminal: t, status: s }, birAccredited, onPick }) => {
  const shiftOpen = s?.status === 'open' && Boolean(s.sessionId);
  const items: (Item | false)[] = [
    Boolean(s?.day?.businessDate) && {
      action: 'day', label: 'End of day', hint: 'See the totals and run the Z-reading',
      tone: s?.day.state === 'awaiting_z' ? 'primary' : undefined,
    },
    { action: 'shifts', label: 'Shifts', hint: 'Who used this terminal, and if the cash was right' },
    { action: 'history', label: 'Readings', hint: `See and reprint past readings (${t.zCounter} so far)` },
    { action: 'changes', label: 'Changes', hint: 'What changed on this terminal, who did it and why' },
    shiftOpen && { action: 'force', label: 'Force-close shift', hint: `Close the shift of ${s?.cashier ?? 'the cashier'}`, tone: 'danger' },
  ];

  return (
    <div className="space-y-5">
      <div className="text-sm text-ink-secondary">
        {birAccredited && (
          <>
            <p>
              MIN <span className="font-mono">{t.min ?? 'not set'}</span>
              {t.serialNumber && <>, serial number <span className="font-mono">{t.serialNumber}</span></>}
            </p>
            <p>
              Permit to Use <span className="font-mono">{t.ptuNumber ?? 'not set'}</span>
              {t.ptuNumber && t.ptuIssuedOn && `, issued ${formatBusinessDate(t.ptuIssuedOn)}`}
            </p>
          </>
        )}
        <p>
          {t.isPaired
            ? `Tablet paired ${formatManilaTime(t.pairedAt)}${t.pairedByName ? ` by ${t.pairedByName}` : ''}`
            : 'No tablet is paired yet'}
        </p>
        {t.orSeries && (
          <p>
            Its own invoice series <span className="font-mono">{t.orSeries}</span>, next {t.orNextNumber?.toLocaleString()} of {t.orRangeEnd?.toLocaleString()}
          </p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items
          .filter((i) => i !== false)
          .map(({ action, label, hint, tone }) => (
            <button
              key={action}
              type="button"
              onClick={() => onPick(action)}
              className={`flex flex-col items-start rounded-lg border px-4 py-3 text-left transition-colors ${TONE[tone ?? 'plain'].box}`}
            >
              <span className={`block font-medium ${TONE[tone ?? 'plain'].label}`}>{label}</span>
              <span className={`block text-xs ${TONE[tone ?? 'plain'].hint}`}>{hint}</span>
            </button>
          ))}
      </div>
    </div>
  );
};

export default TerminalActions;
