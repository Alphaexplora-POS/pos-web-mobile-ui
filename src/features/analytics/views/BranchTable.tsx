import { formatPct } from '../models/reportDerive';
import type { BranchRow } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const th = 'py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted';

const BranchTable: React.FC<{ branches: BranchRow[]; lastDayLabel: string }> = ({ branches, lastDayLabel }) => {
  // Lowest first, so the branch that needs attention is on top.
  const rows = [...branches].sort((a, b) => a.net_sales - b.net_sales);

  return (
    <section className="rounded-[20px] border border-line bg-white p-5" aria-label="Branch performance">
      <h3 className="text-[15px] font-semibold text-ink-primary">Branch performance</h3>
      <p className="mb-3 text-[12.5px] text-ink-muted">Sorted by net sales in the selected period, lowest first</p>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">No branches to show</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={`${th} pl-1`}>Branch</th>
                <th className={th}>{lastDayLabel}</th>
                <th className={th}>Net sales</th>
                <th className={th}>Avg basket</th>
                <th className={th}>Discount %</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.branch_id} className="border-b border-line last:border-0">
                  <td className="py-3 pl-1 font-semibold text-ink-primary">{b.branch_name}</td>
                  <td className="py-3 tabular-nums text-ink-secondary">{formatAmount(b.to_day_net)}</td>
                  <td className="py-3 font-medium tabular-nums text-ink-primary">{formatAmount(b.net_sales)}</td>
                  <td className="py-3 tabular-nums text-ink-secondary">{b.avg_basket === null ? '—' : formatAmount(b.avg_basket)}</td>
                  <td className="py-3 tabular-nums text-ink-secondary">{formatPct(b.discount_pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default BranchTable;
