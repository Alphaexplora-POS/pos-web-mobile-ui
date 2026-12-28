import type { DiscountMix } from '../models/reportDerive';
import { discountPctOfGross, formatPct, pctChange, refundRatePct } from '../models/reportDerive';
import type { Summary } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const Change: React.FC<{ value: number | null; suffix: string; invert?: boolean }> = ({ value, suffix, invert = false }) => {
  if (value === null) return <span className="text-ink-muted">No earlier data to compare</span>;
  const up = value >= 0;
  const good = invert ? !up : up;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${good ? 'text-pandan-ink' : 'text-ember-ink'}`}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={up ? '' : 'rotate-180'}>
        <path d="M5 1l4 7H1z" fill="currentColor" />
      </svg>
      <span className="sr-only">{up ? 'Up' : 'Down'}</span>
      {Math.abs(value).toFixed(0)}% vs. {suffix}
    </span>
  );
};

const Card: React.FC<{ label: string; value: string; children: React.ReactNode }> = ({ label, value, children }) => (
  <div className="rounded-[20px] border border-line bg-white p-5">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
    <p className="mt-1.5 text-[28px] font-bold leading-tight tabular-nums text-ink-primary">{value}</p>
    <p className="mt-1.5 text-[12.5px] text-ink-secondary">{children}</p>
  </div>
);

interface KpiCardsProps {
  summary: Summary;
  today: Summary | null;
  mix: DiscountMix;
  rangeText: string;
  comparedTo: string;
}

const KpiCards: React.FC<KpiCardsProps> = ({ summary, today, mix, rangeText, comparedTo }) => {
  const k = summary.current;
  const prev = summary.previous;
  const t = today?.current ?? null;
  const refundRate = refundRatePct(k);
  const discountShare = discountPctOfGross(k);

  return (
    <section aria-label="Key figures" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Card label="Net sales: today" value={t ? formatAmount(t.net_sales) : '—'}>
        {today && t ? (
          <>
            <Change value={today.change_pct.net_sales} suffix="yesterday" /> · {t.total_transactions} transactions
          </>
        ) : (
          'Loading'
        )}
      </Card>

      <Card label={`Net sales: ${rangeText.toLowerCase()}`} value={formatAmount(k.net_sales)}>
        <Change value={summary.change_pct.net_sales} suffix={comparedTo} /> · {k.total_transactions} transactions
      </Card>

      <Card label={`Gross profit: ${rangeText.toLowerCase()}`} value={k.margin_pct === null ? '—' : formatAmount(k.gross_profit)}>
        {k.margin_pct === null ? (
          'No cost prices were recorded on these sales, so profit can not be worked out yet.'
        ) : (
          <>
            {formatPct(k.margin_pct)} margin · cost frozen at sale
            {!k.profit_complete && (
              <span className="mt-1 block text-gold-ink">
                Incomplete: costs are known for {formatPct(k.cost_coverage_pct, 0)} of net sales, so profit is understated.
              </span>
            )}
          </>
        )}
      </Card>

      <Card label="Average basket" value={k.avg_basket === null ? '—' : formatAmount(k.avg_basket)}>
        <Change value={pctChange(k.avg_basket, prev.avg_basket)} suffix={comparedTo} />
      </Card>

      <Card label={`Discounts given: ${rangeText.toLowerCase()}`} value={formatAmount(k.total_discounts)}>
        {formatPct(discountShare)} of gross sales
        {mix.total > 0 && ` · SC/PWD ${mix.scPwdPct.toFixed(0)}% · Other ${mix.otherPct.toFixed(0)}%`}
      </Card>

      <Card label={`Refund rate: ${rangeText.toLowerCase()}`} value={formatPct(refundRate)}>
        {k.refund_count} {k.refund_count === 1 ? 'refund' : 'refunds'} / {k.total_transactions} transactions
      </Card>
    </section>
  );
};

export default KpiCards;
