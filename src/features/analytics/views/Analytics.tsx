import { motion } from 'framer-motion';
import { useAnalyticsViewModel } from '../viewModels/useAnalyticsViewModel';
import type { BranchBar } from '../viewModels/useAnalyticsViewModel';
import type { SalesMetrics } from '../models/analyticsTypes';
import TopProductsChart from './TopProductsChart';
import CountUp from './CountUp';
import PageLayout from '../../../shared/components/PageLayout';
import { AnalyticsSkeleton } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import Select from '../../../shared/components/Select';
import { formatAmount } from '../../../shared/utils/formatCurrency';

// Chart colours, in order: Navy, Lagoon, Ember, Pandan, Mango (Steward palette).
const BAR_COLORS = ['bg-navy', 'bg-lagoon', 'bg-ember', 'bg-pandan', 'bg-mango'];

// POS-BE-10: net sales are shown as-is; this note explains a negative figure.
const RefundNote: React.FC<{ show?: boolean }> = ({ show }) =>
  show ? <p className="mt-2 text-xs text-mango">Refunds were higher than sales for this period, so net sales is negative.</p> : null;

/** Navy "today" panel: today's net sales large, the month beside it. */
const TodayPanel: React.FC<{ metrics: SalesMetrics; subtitle: string }> = ({ metrics, subtitle }) => (
  <section aria-label="Sales summary" className="relative overflow-hidden rounded-[28px] bg-navy p-6 text-parchment sm:p-8">
    <svg viewBox="0 0 200 120" className="pointer-events-none absolute -right-10 -top-6 h-48 w-80 opacity-10" aria-hidden="true">
      <path d="M20 110 L100 20 L180 110" fill="none" stroke="#F6F1E7" strokeWidth="14" />
    </svg>
    <p className="relative text-sm font-medium text-navy-300">{subtitle}</p>
    <div className="relative mt-4 grid gap-6 sm:grid-cols-[1.4fr_1fr] sm:items-end">
      <div>
        <h2 className="text-sm font-semibold text-mango">Sales today</h2>
        <CountUp value={metrics.salesToday} format={formatAmount} className="mt-1 block text-[clamp(36px,6vw,56px)] font-bold leading-none tracking-tight tabular-nums" />
        <p className="mt-2 text-sm text-parchment/80">{metrics.transactionCountToday} transactions</p>
        <RefundNote show={metrics.refundsExceededToday} />
      </div>
      <div className="border-t border-white/15 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
        <h2 className="text-sm font-semibold text-navy-300">This month</h2>
        <CountUp value={metrics.salesMonthly} format={formatAmount} className="mt-1 block text-2xl font-bold tabular-nums sm:text-3xl" />
        <p className="mt-1 text-sm text-parchment/80">{metrics.transactionCountMonthly} transactions</p>
        <RefundNote show={metrics.refundsExceededMonthly} />
      </div>
    </div>
  </section>
);

const BranchBars: React.FC<{ bars: BranchBar[] }> = ({ bars }) =>
  bars.length === 0 ? (
    <p className="py-8 text-center text-sm text-ink-muted">No branch data available</p>
  ) : (
    <ul className="space-y-4">
      {bars.map((b, i) => (
        <li key={b.branchId}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-ink-primary">{b.branchName}</span>
            <span className="shrink-0 font-semibold tabular-nums text-ink-primary">{formatAmount(b.salesMonthly)}</span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-parchment-200">
            <motion.div
              className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`}
              initial={{ width: 0 }}
              animate={{ width: `${b.share}%` }}
              transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="mt-1 text-xs text-ink-muted">Today {formatAmount(b.salesToday)}</p>
        </li>
      ))}
    </ul>
  );

const Analytics: React.FC = () => {
  // Owner and area manager both get the all-branches view.
  const { isTenantWide: isOwner } = useRole();
  const { session } = useAuth();
  const vm = useAnalyticsViewModel(isOwner, session?.branchId ?? null);
  const { data } = vm;

  if (vm.error) return <ErrorState message={vm.error} onRetry={() => { void vm.refresh(); }} />;
  if (vm.isLoading || !data) return <AnalyticsSkeleton title={isOwner ? 'Centralized Analytics' : 'Branch Analytics'} owner={isOwner} />;

  if (!isOwner) {
    return (
      <PageLayout title="Branch Analytics">
        <TodayPanel metrics={data.metrics} subtitle={`Your branch · ${data.branchName ?? '—'}`} />
        <section className="mt-6 rounded-[20px] border border-line bg-white p-6">
          <h3 className="mb-4 text-base font-semibold text-ink-primary">Top products</h3>
          <TopProductsChart topProducts={data.topProducts} />
        </section>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Centralized Analytics">
      <TodayPanel metrics={data.metrics} subtitle="All branches" />

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-[20px] border border-line bg-white p-6 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-ink-primary">Top products</h3>
              <p className="text-xs text-ink-muted">
                {vm.selectedBranch ? 'Best sellers for the selected branch' : 'Best sellers across all branches'}
              </p>
            </div>
            <div className="w-56">
              <span className="sr-only">Branch</span>
              <Select value={vm.selectedBranch} onChange={vm.setSelectedBranch} options={vm.branchOptions} placeholder="All branches" />
            </div>
          </div>
          {vm.branchSales && (
            <div className="mb-4 grid grid-cols-2 gap-4 rounded-2xl bg-lagoon-light p-4">
              <div>
                <p className="text-xs font-medium text-lagoon-ink">Branch sales today</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-ink-primary">{formatAmount(vm.branchSales.today)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-lagoon-ink">Branch sales this month</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-ink-primary">{formatAmount(vm.branchSales.monthly)}</p>
              </div>
            </div>
          )}
          <TopProductsChart topProducts={vm.topProducts} />
        </section>

        <section className="rounded-[20px] border border-line bg-white p-6">
          <h3 className="text-base font-semibold text-ink-primary">Branch performance</h3>
          <p className="mb-5 text-xs text-ink-muted">Sales this month, by branch</p>
          <BranchBars bars={vm.branchBars} />
        </section>
      </div>
    </PageLayout>
  );
};

export default Analytics;
