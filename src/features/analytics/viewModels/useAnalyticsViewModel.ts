import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { fetchReportDashboard, fetchReportSummary } from '../models/reportApi';
import {
  buildAlerts,
  comparisonLabel,
  discountMix,
  manilaToday,
  rangeError,
  rangeLabel,
  trendView,
} from '../models/reportDerive';
import { buildReportCsv } from '../models/reportExport';
import type { DateRange, RangePreset, ReportDashboard, ReportDays, Summary } from '../models/reportTypes';

const messageOf = (err: unknown, fallback: string): string => (err instanceof Error ? err.message : fallback);

/**
 * Backoffice dashboard state. `tenantWide` accounts (owner, area manager) can narrow to one branch;
 * a branch manager is always limited to their own branch by the server, so no filter is offered.
 */
export const useAnalyticsViewModel = (tenantWide: boolean) => {
  const [preset, setPreset] = useState<RangePreset>('month');
  const [custom, setCustom] = useState<DateRange>({ from: '', to: '' });
  const [branchId, setBranchId] = useState('');

  const days: ReportDays = preset === 'custom' ? custom : { period: preset };
  const rangeProblem = preset === 'custom' ? rangeError(custom, manilaToday()) : null;
  const ready = rangeProblem === null;

  const branches = useQuery({
    queryKey: ['analytics', 'branches'],
    queryFn: fetchBranches,
    enabled: tenantWide,
    staleTime: 5 * 60_000,
  });

  const dashboard = useQuery<ReportDashboard>({
    queryKey: ['analytics', 'dashboard', days, branchId],
    queryFn: () => fetchReportDashboard({ days, branchId }),
    enabled: ready,
    staleTime: 30_000,
    refetchInterval: 90_000,
    placeholderData: (prev) => prev,
  });

  // The "today" card is always today, whatever range is selected.
  const todayQuery = useQuery<Summary>({
    queryKey: ['analytics', 'today', branchId],
    queryFn: () => fetchReportSummary({ days: { period: 'today' }, branchId }),
    staleTime: 30_000,
    refetchInterval: 90_000,
    placeholderData: (prev) => prev,
  });

  const data = dashboard.data ?? null;

  const derived = useMemo(() => {
    if (!data) return null;
    return {
      trend: trendView(data.trend.days),
      discounts: discountMix(data.discounts.by_type),
      alerts: buildAlerts(data.low_stock.items, data.low_stock.count, data.approvals.refunds, data.cash_alerts?.shifts),
    };
  }, [data]);

  const label = rangeLabel(preset, custom);

  return {
    data,
    today: todayQuery.data ?? null,
    isLoading: ready && dashboard.isLoading,
    isFetching: dashboard.isFetching || todayQuery.isFetching,
    error: dashboard.isError ? messageOf(dashboard.error, 'Failed to load analytics') : null,
    refresh: () => {
      void dashboard.refetch();
      void todayQuery.refetch();
    },
    ...derived,
    preset,
    setPreset,
    custom,
    setCustom,
    rangeProblem,
    rangeText: label,
    comparedTo: comparisonLabel(preset),
    branchId,
    setBranchId,
    branchOptions: [
      { value: '', label: 'All branches' },
      ...(branches.data ?? []).filter((b) => b.isActive).map((b) => ({ value: b.id, label: b.name })),
    ],
    exportCsv: (): { filename: string; content: string } | null =>
      data ? { filename: `analytics_${data.summary.range.from}_${data.summary.range.to}.csv`, content: buildReportCsv(data, label) } : null,
  };
};
