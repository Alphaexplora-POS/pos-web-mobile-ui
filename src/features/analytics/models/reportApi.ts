import { apiRequest } from '../../../shared/models/apiClient';
import type { DateRange, ReportDashboard, Summary } from './reportTypes';

export interface ReportQuery extends DateRange {
  /** Empty = every branch the account may see. The server enforces tenant and branch access either way. */
  branchId: string;
}

const params = (q: ReportQuery, extra: Record<string, string> = {}): string => {
  const p = new URLSearchParams({ date_from: q.from, date_to: q.to, ...extra });
  if (q.branchId) p.set('branch_ids', q.branchId);
  return p.toString();
};

export const fetchReportDashboard = (q: ReportQuery): Promise<ReportDashboard> =>
  apiRequest<ReportDashboard>(`/analytics/report/dashboard?${params(q, { limit: '8' })}`);

/** Just the KPI block, for a single day ("today" card). */
export const fetchReportSummary = (q: ReportQuery): Promise<Summary> =>
  apiRequest<Summary>(`/analytics/report/summary?${params(q)}`);

