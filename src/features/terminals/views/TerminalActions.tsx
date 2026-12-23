import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import { formatManilaTime } from '../models/readingFormat';

/** What can be done with one terminal. Each opens its own dialog. */
export type TerminalAction = 'day' | 'history' | 'force' | 'pair' | 'unpair' | 'edit' | 'series' | 'useBranch' | 'toggle';

interface TerminalActionsProps {
  row: TerminalRow;
  isTenantWide: boolean;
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

const TerminalActions: React.FC<TerminalActionsProps> = ({ row: { terminal: t, status: s }, isTenantWide, onPick }) => {
  const shiftOpen = s?.status === 'open' && Boolean(s.sessionId);
  const groups: { title: string; items: (Item | false)[] }[] = [
    {
      title: 'Daily',
      items: [
        Boolean(s?.day?.businessDate) && {
          action: 'day', label: 'End of day', hint: 'See the totals and run the Z-reading',
          tone: s?.day.state === 'awaiting_z' ? 'primary' : undefined,
        },
        { action: 'history', label: 'Readings', hint: `See and reprint past readings (${t.zCounter} so far)` },
        shiftOpen && { action: 'force', label: 'Force-close shift', hint: `Close the shift of ${s?.cashier ?? 'the cashier'}`, tone: 'danger' },
      ],
    },
    {
      title: 'Tablet',
      items: [
        t.isActive && {
          action: 'pair', label: t.isPaired ? 'Pair another tablet' : 'Pair tablet',
          hint: t.isPaired ? 'Replaces the current tablet' : 'Get a one-time code for the tablet',
        },
        t.isPaired && { action: 'unpair', label: 'Unpair', hint: 'Sign the tablet out right away', tone: 'danger' },
      ],
    },
    {
      title: 'Settings',
      items: [
        { action: 'edit', label: 'Edit details', hint: 'Name, MIN, permit and serial number' },
        {
          action: 'series', label: t.orSeries ? 'Renew own series' : 'Set own series',
          hint: t.orSeries ? `Now at ${t.orNextNumber?.toLocaleString()} of ${t.orRangeEnd?.toLocaleString()}` : 'Only if it must count by itself',
        },
        Boolean(t.orSeries) && isTenantWide && { action: 'useBranch', label: 'Use branch series', hint: 'Share the numbers of the branch' },
        t.isActive
          ? { action: 'toggle', label: 'Deactivate', hint: 'Stop it from selling', tone: 'danger' }
          : { action: 'toggle', label: 'Activate', hint: 'Let it sell again' },
      ],
    },
  ];

  return (
    <div className="space-y-5">
      <div className="text-sm text-ink-secondary">
        <p>
          MIN <span className="font-mono">{t.min ?? 'not set'}</span>
          {t.serialNumber && <>, serial number <span className="font-mono">{t.serialNumber}</span></>}
        </p>
        <p>
          {t.isPaired
            ? `Tablet paired ${formatManilaTime(t.pairedAt)}${t.pairedByName ? ` by ${t.pairedByName}` : ''}`
            : 'No tablet is paired yet'}
        </p>
      </div>
      {groups.map(({ title, items }) => {
        const shown = items.filter((i) => i !== false);
        return shown.length > 0 && (
          <section key={title}>
            <h3 className="mb-2 text-sm font-semibold text-ink-muted">{title}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {shown.map(({ action, label, hint, tone }) => (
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
          </section>
        );
      })}
    </div>
  );
};

export default TerminalActions;
