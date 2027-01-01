import { Link } from 'react-router-dom';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import { shortDay } from '../models/reportDerive';
import type { TerminalPerformanceRow } from '../models/reportTypes';

const th = 'sticky top-0 bg-white py-2.5 pr-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted';

/** Short and over apart: together they could cancel out and hide a counter that is often wrong. */
const CashResult: React.FC<{ t: TerminalPerformanceRow }> = ({ t }) => (
  <>
    {t.cash_short > 0 && <div className="text-error">Short {formatAmount(t.cash_short)}</div>}
    {t.cash_over > 0 && <div className="text-warning">Over {formatAmount(t.cash_over)}</div>}
    {t.cash_short === 0 && t.cash_over === 0 && <div className="text-ink-muted">{t.z_count > 0 ? 'Balanced' : '—'}</div>}
    {t.shifts_off > 0 && (
      <div className="text-xs text-warning">
        {t.shifts_off} of {t.shift_count} {t.shift_count === 1 ? 'shift' : 'shifts'} off
      </div>
    )}
  </>
);

const ZState: React.FC<{ t: TerminalPerformanceRow }> = ({ t }) => {
  if (t.open_day && t.z_overdue) return <span className="font-medium text-error">Missing for {shortDay(t.open_day)}</span>;
  if (t.open_day) return <span className="text-ink-secondary">Day open</span>;
  return <span className="text-ink-muted">{t.z_count > 0 ? 'Done' : '—'}</span>;
};

const TerminalPerformance: React.FC<{ terminals: TerminalPerformanceRow[] }> = ({ terminals }) => {
  // Lowest first, like the branches above it.
  const rows = [...terminals].sort((a, b) => a.net_sales - b.net_sales);
  const manyBranches = new Set(rows.map((t) => t.branch_id)).size > 1;

  return (
    <section className="rounded-[20px] border border-line bg-white p-5" aria-label="Terminal performance">
      <h3 className="text-[15px] font-semibold text-ink-primary">Terminal performance</h3>
      <p className="mb-3 text-[12.5px] text-ink-muted">
        Sorted by net sales in the selected period, lowest first. Click a terminal to see its readings
      </p>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">No terminals to show</p>
      ) : (
        <div className="max-h-[26rem] overflow-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={`${th} pl-1`}>Terminal</th>
                <th className={th}>Net sales</th>
                <th className={th}>Transactions</th>
                <th className={th}>Avg basket</th>
                <th className={th}>Cash over or short</th>
                <th className={th}>Z-reading</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.terminal_id} className="border-b border-line align-top last:border-0">
                  <td className="py-3 pl-1 pr-3">
                    <Link
                      to={`/terminals?section=readings&terminal=${t.terminal_id}`}
                      className="font-semibold text-ink-primary underline-offset-2 hover:underline"
                    >
                      {t.terminal_name}
                    </Link>
                    {manyBranches && <div className="text-xs text-ink-muted">{t.branch_name}</div>}
                  </td>
                  <td className="py-3 pr-3 font-medium tabular-nums text-ink-primary">{formatAmount(t.net_sales)}</td>
                  <td className="py-3 pr-3 tabular-nums text-ink-secondary">{t.total_transactions.toLocaleString()}</td>
                  <td className="py-3 pr-3 tabular-nums text-ink-secondary">{t.avg_basket === null ? '—' : formatAmount(t.avg_basket)}</td>
                  <td className="whitespace-nowrap py-3 pr-3 tabular-nums"><CashResult t={t} /></td>
                  <td className="whitespace-nowrap py-3 pr-3"><ZState t={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default TerminalPerformance;
