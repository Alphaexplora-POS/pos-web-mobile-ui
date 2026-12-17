import { apiRequest } from '../../../shared/models/apiClient';

export type SyncMode = 'realtime' | 'scheduled';

export interface TenantSync {
  tenant_id: string;
  tenant_name: string;
  is_active: boolean;
  sync_mode: SyncMode;
  interval_minutes: number;
  last_refreshed_at: string | null;
  last_run_kind: string | null;
  last_run_at: string | null;
  last_run_ms: number | null;
  last_run_from: string | null;
  last_run_to: string | null;
  /** Net sales the roll-ups were off by before that refresh corrected them (0 = they were exact). */
  last_run_drift_net: number | null;
  last_run_drift_tx: number | null;
}

export interface SchedulerStatus {
  /** false when pg_cron is not available on this database. */
  available: boolean;
  active: boolean;
  jobs: { jobname: string; schedule: string; active: boolean }[];
  note: string;
}

export interface AnalyticsSyncOverview {
  tenants: TenantSync[];
  scheduler: SchedulerStatus;
}

export interface RefreshRun {
  kind: string;
  from_date: string;
  to_date: string;
  ran_at: string;
  duration_ms: number;
  net_sales_before: number;
  net_sales_after: number;
  transactions_before: number;
  transactions_after: number;
  drift_net: number;
  drift_tx: number;
}

export interface UpdateSyncResult {
  settings: { sync_mode: SyncMode; interval_minutes: number; last_refreshed_at: string | null };
  /** Present when switching back to realtime caught up the sales made while scheduled. */
  refreshed: RefreshRun | null;
}

export const fetchAnalyticsSync = (): Promise<AnalyticsSyncOverview> =>
  apiRequest<AnalyticsSyncOverview>('/analytics/admin/sync');

export const updateAnalyticsSync = (
  tenantId: string,
  body: { syncMode: SyncMode; intervalMinutes?: number },
): Promise<UpdateSyncResult> =>
  apiRequest<UpdateSyncResult>(`/analytics/admin/sync/${tenantId}`, { method: 'PUT', body: JSON.stringify(body) });

export const refreshAnalytics = (
  tenantId: string,
  range: { dateFrom?: string; dateTo?: string } = {},
): Promise<{ run: RefreshRun }> =>
  apiRequest<{ run: RefreshRun }>(`/analytics/admin/sync/${tenantId}/refresh`, {
    method: 'POST',
    body: JSON.stringify(range),
  });

export const fetchAnalyticsSyncLog = async (tenantId: string): Promise<RefreshRun[]> => {
  const data = await apiRequest<{ log: RefreshRun[] }>(`/analytics/admin/sync/${tenantId}/log?limit=20`);
  return data.log;
};
