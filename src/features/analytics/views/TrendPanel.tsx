import type { TrendView } from '../models/reportDerive';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const shortDay = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const TrendPanel: React.FC<{ trend: TrendView; rangeText: string }> = ({ trend, rangeText }) => {
  const { bars } = trend;
  const crowded = bars.length > 31;
  const labelAt = bars.length <= 1 ? [0] : [0, Math.floor((bars.length - 1) / 2), bars.length - 1];
  const total = bars.reduce((s, b) => s + b.net, 0);

  return (
    <section className="min-w-0 rounded-[20px] border border-line bg-white p-5" aria-label="Net sales trend">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-ink-primary">Net sales by day: {rangeText.toLowerCase()}</h3>
      </div>

      {bars.length === 0 || total === 0 ? (
        <p className="py-16 text-center text-sm text-ink-muted">No sales in this period</p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Bar chart of daily net sales, ${bars.length} days, total ${formatAmount(total)}`}
            className={`relative mt-5 flex h-44 items-end border-b border-l border-line px-1 ${crowded ? 'gap-px' : 'gap-1.5'}`}
          >
            {bars.map((b) => (
              <div
                key={b.day}
                title={`${shortDay(b.day)}: ${formatAmount(b.net)}`}
                className={`flex-1 rounded-t ${b.isLast ? 'bg-lagoon' : 'bg-navy'}`}
                style={{ height: `${b.heightPct}%`, minHeight: b.net > 0 ? 2 : 0 }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-ink-muted" aria-hidden="true">
            {labelAt.map((i) => (
              <span key={i}>{shortDay(bars[i].day)}</span>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default TrendPanel;
