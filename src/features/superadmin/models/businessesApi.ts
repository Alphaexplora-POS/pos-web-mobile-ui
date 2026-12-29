import { apiRequest } from '../../../shared/models/apiClient';
import { toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import { terminalActionText } from '../../terminals/models/terminalChanges';
import { businessTypeLabel, type BusinessType } from '../../../shared/models/businessTypes';

export type BusinessStatus = 'active' | 'pending' | 'rejected' | 'suspended' | 'closed';

export interface Business {
  id: string;
  name: string;
  businessType: string;
  birAccredited: boolean;
  status: BusinessStatus;
  owner: { id: string; name: string; email: string } | null;
  _count?: { branches: number };
  createdAt: string;
}

export const BUSINESS_STATUS_LABELS: Record<BusinessStatus, string> = {
  active: 'Active',
  pending: 'Waiting for approval',
  rejected: 'Rejected',
  suspended: 'Suspended',
  closed: 'Closed by owner',
};

export interface ActivityEntry {
  id: string;
  action: string;
  actorName: string | null;
  tenantName: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export const fetchBusinessesPage = async (
  filter: { search: string; status: BusinessStatus | '' },
  page: number,
  limit: number,
): Promise<ServerPage<Business>> => {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    ...(filter.search ? { search: filter.search } : {}),
    ...(filter.status ? { status: filter.status } : {}),
  });
  return toServerPage<Business>(await apiRequest<unknown>(`/identity/tenants?${query}`), 'items');
};

export const suspendBusiness = async (id: string, reason: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/tenants/${id}/deactivate`, { method: 'POST', body: JSON.stringify({ reason }) });
};

export const reactivateBusiness = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/tenants/${id}/activate`, { method: 'POST' });
};

export const changeBusinessType = async (id: string, businessType: BusinessType): Promise<void> => {
  await apiRequest<unknown>(`/identity/tenants/${id}`, { method: 'PATCH', body: JSON.stringify({ businessType }) });
};

export const setBirAccreditation = async (id: string, birAccredited: boolean): Promise<void> => {
  await apiRequest<unknown>(`/identity/tenants/${id}`, { method: 'PATCH', body: JSON.stringify({ birAccredited }) });
};

export const fetchActivityPage = async (page: number, limit: number): Promise<ServerPage<ActivityEntry>> =>
  toServerPage<ActivityEntry>(await apiRequest<unknown>(`/identity/tenants/activity?page=${page}&limit=${limit}`), 'items');

const change = <T = string,>(value: unknown): { from: T; to: T } | null =>
  value && typeof value === 'object' && 'from' in value && 'to' in value ? (value as { from: T; to: T }) : null;

/** One log row in plain words. */
export const describeActivity = ({ action, metadata }: ActivityEntry): string => {
  const who = typeof metadata?.name === 'string' && metadata.name ? metadata.name : 'the owner';
  switch (action) {
    case 'owner.approved':
      return `Approved the sign-up of ${who}`;
    case 'owner.rejected':
      return `Rejected the sign-up of ${who}`;
    case 'account.activated':
      return `Turned on the account of ${who}`;
    case 'account.deactivated':
      return `Turned off the account of ${who}`;
    case 'tenant.suspended':
      return 'Suspended the business';
    case 'tenant.reactivated':
      return metadata?.wasClosed ? 'Opened the closed business again' : 'Reactivated the business';
    case 'tenant.updated': {
      const bir = change<boolean>(metadata?.birAccredited);
      if (bir) return `Turned ${bir.to ? 'on' : 'off'} BIR accreditation`;
      const type = change(metadata?.businessType);
      const name = change(metadata?.name);
      const parts = [
        type && `type from ${businessTypeLabel(type.from)} to ${businessTypeLabel(type.to)}`,
        name && `name from ${name.from} to ${name.to}`,
      ].filter(Boolean);
      return parts.length ? `Changed the ${parts.join(' and the ')}` : 'Changed the business details';
    }
    case 'analytics.sync_changed':
      return 'Changed how its reports update';
    case 'analytics.refresh_run':
      return 'Refreshed its reports';
    default:
      return terminalActionText(action) ?? action;
  }
};

export const activityReason = ({ metadata }: ActivityEntry): string =>
  typeof metadata?.reason === 'string' ? metadata.reason : '';
