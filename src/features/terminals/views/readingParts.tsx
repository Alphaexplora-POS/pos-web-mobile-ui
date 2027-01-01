import { formatMoney, openingIsOff, overShortLabel } from '../models/readingFormat';
import type { OpeningCheck } from '../models/readingTypes';

export const linkButton = 'text-sm font-medium text-brand underline underline-offset-2 hover:text-brand-dark';

export const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong = false }) => (
  <div className={`flex justify-between gap-4 py-1 text-sm ${strong ? 'font-semibold text-ink-primary' : 'text-ink-secondary'}`}>
    <dt>{label}</dt>
    <dd className="text-right tabular-nums">{value}</dd>
  </div>
);

/** The opening cash next to what the last shift left. Nothing when they are the same. */
export const OpeningRows: React.FC<{ check: OpeningCheck | null | undefined; openingCash: number | null }> = ({ check, openingCash }) =>
  openingIsOff(check) ? (
    <div className="text-sm">
      <dl>
        <Row label={`Left by ${check.leftBy ?? 'the last shift'}`} value={formatMoney(check.expected)} />
        <Row label="Opened with" value={formatMoney(openingCash)} />
      </dl>
      <p><Difference variance={check.variance} /> at the start of the shift</p>
      {check.note && <p className="text-ink-secondary [overflow-wrap:anywhere]">Note: {check.note}</p>}
    </div>
  ) : null;

/** Over / short, coloured so a problem stands out in a list. */
export const Difference: React.FC<{ variance: number | null }> = ({ variance }) => {
  const label = overShortLabel(variance);
  if (variance === null || label === 'Balanced') return <span className="text-ink-muted">{label}</span>;
  return (
    <span className={`tabular-nums ${label === 'Short' ? 'text-error' : 'text-warning'}`}>
      {label} {formatMoney(Math.abs(variance))}
    </span>
  );
};
