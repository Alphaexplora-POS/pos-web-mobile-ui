import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AnalyticsData, TopProduct } from '../models/analyticsTypes';
import { fetchCompanyAnalytics, fetchBranchAnalytics } from '../models/analyticsApi';

export interface BranchBar {
  branchId: string;
  branchName: string;
  salesToday: number;
  salesMonthly: number;
  /** Monthly sales as a share of the best branch, 0–100, for bar widths. */
  share: number;
}

const EMPTY_PRODUCTS: TopProduct[] = [];

export const useAnalyticsViewModel = (isOwner: boolean, branchId: string | null = null) => {
  const query = useQuery<AnalyticsData>({
    queryKey: ['analytics', isOwner, branchId ?? ''],
    queryFn: () => (isOwner ? fetchCompanyAnalytics() : fetchBranchAnalytics(branchId ?? '')),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchInterval: 90_000,
  });
  const data = query.data ?? null;

  // Owner / area manager can narrow top products and sales to one branch ('' = all branches).
  const [selectedBranch, setSelectedBranch] = useState<string>('');

  const derived = useMemo(() => {
    const branches = data?.branchComparison ?? [];
    const selected = branches.find((b) => b.branchId === selectedBranch) ?? null;
    const best = Math.max(0, ...branches.map((b) => b.salesMonthly));
    return {
      branchOptions: [{ value: '', label: 'All branches' }, ...branches.map((b) => ({ value: b.branchId, label: b.branchName }))],
      topProducts: (selected ? selected.topProducts : data?.topProducts) ?? EMPTY_PRODUCTS,
      branchSales: selected ? { today: selected.salesToday, monthly: selected.salesMonthly } : null,
      branchBars: [...branches]
        .sort((a, b) => b.salesMonthly - a.salesMonthly)
        .map<BranchBar>((b) => ({
          branchId: b.branchId,
          branchName: b.branchName,
          salesToday: b.salesToday,
          salesMonthly: b.salesMonthly,
          share: best > 0 ? Math.max(0, (b.salesMonthly / best) * 100) : 0,
        })),
    };
  }, [data, selectedBranch]);

  return {
    data,
    isLoading: query.isLoading,
    refresh: () => query.refetch(),
    error: query.isError ? (query.error instanceof Error ? query.error.message : 'Failed to load analytics') : null,
    selectedBranch,
    setSelectedBranch,
    ...derived,
  };
};
