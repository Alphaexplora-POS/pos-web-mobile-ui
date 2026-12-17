import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  fetchAnalyticsSync,
  fetchAnalyticsSyncLog,
  refreshAnalytics,
  updateAnalyticsSync,
  type AnalyticsSyncOverview,
  type RefreshRun,
  type SyncMode,
} from '../models/analyticsSyncApi';

const KEY = ['analytics-sync'] as const;

export const INTERVAL_OPTIONS: { value: number; label: string }[] = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 180, label: '3 hours' },
  { value: 360, label: '6 hours' },
  { value: 720, label: '12 hours' },
  { value: 1440, label: '24 hours' },
];

const messageOf = (err: unknown, fallback: string): string => (err instanceof Error ? err.message : fallback);

export const useAnalyticsSyncViewModel = () => {
  const queryClient = useQueryClient();

  const overview = useQuery<AnalyticsSyncOverview>({
    queryKey: KEY,
    queryFn: fetchAnalyticsSync,
    staleTime: 15_000,
    refetchInterval: 60_000,
  });

  // UI state that drives a business query: which tenant's refresh history is open.
  const [historyTenantId, setHistoryTenantId] = useState<string | null>(null);
  const history = useQuery<RefreshRun[]>({
    queryKey: [...KEY, 'log', historyTenantId],
    queryFn: () => fetchAnalyticsSyncLog(historyTenantId as string),
    enabled: historyTenantId !== null,
  });

  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);

  const changeSyncMutation = useMutation({
    mutationFn: (v: { tenantId: string; syncMode: SyncMode; intervalMinutes?: number }) =>
      updateAnalyticsSync(v.tenantId, { syncMode: v.syncMode, intervalMinutes: v.intervalMinutes }),
  });
  const refreshMutation = useMutation({ mutationFn: (tenantId: string) => refreshAnalytics(tenantId) });

  // apiRequest already toasts API errors for non-GET calls; these return false so the View can keep its dialog state.
  const changeSync = async (tenantId: string, syncMode: SyncMode, intervalMinutes?: number): Promise<boolean> => {
    setBusyTenantId(tenantId);
    try {
      const result = await changeSyncMutation.mutateAsync({ tenantId, syncMode, intervalMinutes });
      toast.success(
        syncMode === 'realtime'
          ? result.refreshed
            ? 'Back to real-time. Caught up the sales made while it was scheduled.'
            : 'Analytics now update in real time.'
          : `Analytics will refresh every ${result.settings.interval_minutes} minutes.`,
      );
      await queryClient.invalidateQueries({ queryKey: KEY });
      return true;
    } catch {
      return false;
    } finally {
      setBusyTenantId(null);
    }
  };

  const refreshNow = async (tenantId: string): Promise<boolean> => {
    setBusyTenantId(tenantId);
    try {
      const { run } = await refreshMutation.mutateAsync(tenantId);
      toast.success(
        run.drift_net === 0 && run.drift_tx === 0
          ? 'Refreshed. The numbers were already exact.'
          : `Refreshed. Corrected net sales by ₱${run.drift_net.toLocaleString()} (${run.drift_tx} transactions).`,
      );
      await queryClient.invalidateQueries({ queryKey: KEY });
      return true;
    } catch {
      return false;
    } finally {
      setBusyTenantId(null);
    }
  };

  return {
    tenants: overview.data?.tenants ?? [],
    scheduler: overview.data?.scheduler ?? null,
    isLoading: overview.isLoading,
    error: overview.isError ? messageOf(overview.error, 'Failed to load analytics sync settings') : null,
    reload: () => overview.refetch(),
    busyTenantId,
    changeSync,
    refreshNow,
    historyTenantId,
    openHistory: (tenantId: string) => setHistoryTenantId(tenantId),
    closeHistory: () => setHistoryTenantId(null),
    history: history.data ?? [],
    isHistoryLoading: history.isLoading,
    historyError: history.isError ? messageOf(history.error, 'Failed to load refresh history') : null,
  };
};
