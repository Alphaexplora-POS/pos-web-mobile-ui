import PageLayout from '../../../shared/components/PageLayout';
import { AnalyticsSkeleton } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Select from '../../../shared/components/Select';
import { useRole } from '../../../shared/hooks/useRole';
import { useAnalyticsViewModel } from '../viewModels/useAnalyticsViewModel';
import { PRESET_LABELS } from '../models/reportDerive';
import type { Freshness, RangePreset } from '../models/reportTypes';
import AlertsMenu from './AlertsMenu';
import BranchTable from './BranchTable';
import DiscountPanel from './DiscountPanel';
import KpiCards from './KpiCards';
import PaymentMixPanel from './PaymentMixPanel';
import ProductsPanel from './ProductsPanel';
import QueuesPanel from './QueuesPanel';
import TerminalPerformance from './TerminalPerformance';
import TrendPanel from './TrendPanel';

const PRESET_OPTIONS = (Object.keys(PRESET_LABELS) as RangePreset[]).map((value) => ({ value, label: PRESET_LABELS[value] }));

const freshnessText = (f: Freshness): string => {
  if (f.sync_mode === 'realtime') return 'Live: updates with every sale';
  if (!f.as_of) return 'Scheduled refresh: not refreshed yet';
  return `Last refreshed ${new Date(f.as_of).toLocaleString()}${f.interval_minutes ? `, then every ${f.interval_minutes} minutes` : ''}`;
};

const download = (filename: string, content: string): void => {
  const url = URL.createObjectURL(new Blob([`﻿${content}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const dateInput = 'rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary';

const Analytics: React.FC = () => {
  // Owner and area manager see every branch; a branch manager is limited to theirs by the server.
  const { isTenantWide } = useRole();
  const vm = useAnalyticsViewModel(isTenantWide);
  const title = isTenantWide ? 'Centralized Analytics' : 'Branch Analytics';
  const { data } = vm;

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      {isTenantWide && (
        <div className="w-44">
          <span className="sr-only">Branch</span>
          <Select value={vm.branchId} onChange={vm.setBranchId} options={vm.branchOptions} placeholder="All branches" />
        </div>
      )}
      <div className="w-40">
        <span className="sr-only">Date range</span>
        <Select value={vm.preset} onChange={vm.setPreset} options={PRESET_OPTIONS} />
      </div>
      <AlertsMenu alerts={vm.alerts ?? []} />
      <button
        type="button"
        disabled={!data}
        onClick={() => {
          const file = vm.exportCsv();
          if (file) download(file.filename, file.content);
        }}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
      >
        Export report
      </button>
    </div>
  );

  if (vm.error && !data) {
    return (
      <PageLayout title={title}>
        <ErrorState message={vm.error} onRetry={vm.refresh} />
      </PageLayout>
    );
  }
  if (vm.isLoading || (!data && !vm.rangeProblem)) return <AnalyticsSkeleton title={title} owner={isTenantWide} />;

  return (
    <PageLayout title={title} actions={actions}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-muted" aria-live="polite">
            {data ? freshnessText(data.summary.freshness) : ''}
            {vm.isFetching && ' · updating…'}
          </p>
          {vm.preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-ink-secondary">
                <span className="sr-only">From</span>
                <input type="date" className={dateInput} value={vm.custom.from} max={vm.custom.to || undefined} onChange={(e) => vm.setCustom({ ...vm.custom, from: e.target.value })} />
              </label>
              <span className="text-sm text-ink-muted">to</span>
              <label className="text-sm text-ink-secondary">
                <span className="sr-only">To</span>
                <input type="date" className={dateInput} value={vm.custom.to} min={vm.custom.from || undefined} onChange={(e) => vm.setCustom({ ...vm.custom, to: e.target.value })} />
              </label>
            </div>
          )}
        </div>

        {vm.rangeProblem && (
          <p role="alert" className="rounded-lg border border-mango bg-mango-light px-4 py-2.5 text-sm text-gold-ink">
            {vm.rangeProblem}
          </p>
        )}
        {vm.error && data && <ErrorState message={vm.error} onRetry={vm.refresh} />}

        {data && vm.discounts && vm.trend && !vm.rangeProblem && (
          <>
            <KpiCards summary={data.summary} today={vm.today} mix={vm.discounts} rangeText={vm.rangeText} comparedTo={vm.comparedTo} />

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
              <TrendPanel trend={vm.trend} rangeText={vm.rangeText} />
              <PaymentMixPanel methods={data.payment_mix.methods} transactions={data.summary.current.total_transactions} rangeText={vm.rangeText} />
            </div>

            <BranchTable
              branches={data.branches.branches}
              lastDayLabel={vm.preset !== 'custom' ? 'Today' : data.summary.range.to}
            />

            {data.terminals && <TerminalPerformance terminals={data.terminals.terminals} />}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[3fr_2fr]">
              <ProductsPanel products={data.top_products.products} rangeText={vm.rangeText} />
              <DiscountPanel mix={vm.discounts} outliers={data.discounts.outliers} />
            </div>

            <QueuesPanel low={data.low_stock} approvals={data.approvals} />
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default Analytics;
