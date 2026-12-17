import type { PaymentMethodRow } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

// Steward palette hexes (navy, lagoon, pandan, mango, ember, gold), in order. Shape + legend carry the meaning, not colour alone.
const COLORS = ['#1F2B44', '#2D7DD2', '#2F9E6A', '#F5B83D', '#E2553A', '#B8913A'];

const conic = (methods: PaymentMethodRow[]): string => {
  let at = 0;
  const stops = methods.map((m, i) => {
    const from = at;
    at += m.share_pct;
    return `${COLORS[i % COLORS.length]} ${from}% ${at}%`;
  });
  return `conic-gradient(${stops.join(', ')})`;
};

const PaymentMixPanel: React.FC<{ methods: PaymentMethodRow[]; transactions: number; rangeText: string }> = ({ methods, transactions, rangeText }) => (
  <section className="min-w-0 rounded-[20px] border border-line bg-white p-5" aria-label="Payment mix">
    <h3 className="text-[15px] font-semibold text-ink-primary">Payment mix: {rangeText.toLowerCase()}</h3>
    {methods.length === 0 ? (
      <p className="py-16 text-center text-sm text-ink-muted">No payments in this period</p>
    ) : (
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <div className="relative h-[120px] w-[120px] shrink-0 rounded-full" style={{ background: conic(methods) }} role="img" aria-label="Payment method shares">
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-lg font-bold tabular-nums text-ink-primary">{transactions.toLocaleString()}</span>
            <span className="text-[10.5px] text-ink-muted">transactions</span>
          </div>
        </div>
        <ul className="min-w-[160px] flex-1 space-y-2.5">
          {methods.map((m, i) => (
            <li key={m.method_id} className="flex items-center gap-2 text-[13px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
              <span className="flex-1 truncate text-ink-primary">{m.method_name}</span>
              <span className="text-ink-muted tabular-nums">{formatAmount(m.amount)}</span>
              <span className="w-10 text-right font-semibold tabular-nums text-ink-primary">{m.share_pct.toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </div>
    )}
    <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">Cash is counted net of change given.</p>
  </section>
);

export default PaymentMixPanel;
