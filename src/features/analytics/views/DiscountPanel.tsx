import type { DiscountMix } from '../models/reportDerive';
import type { OutlierRow } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const DiscountPanel: React.FC<{ mix: DiscountMix; outliers: OutlierRow[] }> = ({ mix, outliers }) => {
  const worst = outliers[0];
  return (
    <section className="rounded-[20px] border border-line bg-white p-5" aria-label="Discount mix">
      <h3 className="text-[15px] font-semibold text-ink-primary">Discount mix</h3>
      {mix.rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">No discounts in this period</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {mix.rows.map((r) => (
            <li key={r.key}>
              <div className="mb-1 flex justify-between gap-3 text-[13px]">
                <span className="text-ink-primary">{r.label}</span>
                <span className="font-semibold tabular-nums text-ink-primary">
                  {formatAmount(r.amount)} · {r.count} {r.count === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-parchment-200" aria-hidden="true">
                <div className="h-full rounded-full bg-lagoon" style={{ width: `${r.barPct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 border-t border-line pt-3 text-xs text-ink-secondary">
        <span className="font-semibold text-ink-primary">Outlier watch: </span>
        {worst ? (
          <>
            {worst.employee_name}: {worst.label.toLowerCase()} {worst.rate_pct.toFixed(0)}% over {worst.transactions} transactions, against {worst.peer_rate_pct.toFixed(0)}% for peers
            {outliers.length > 1 && ` (+${outliers.length - 1} more)`}.
          </>
        ) : (
          'No cashier stands out from their peers.'
        )}
      </div>
    </section>
  );
};

export default DiscountPanel;
