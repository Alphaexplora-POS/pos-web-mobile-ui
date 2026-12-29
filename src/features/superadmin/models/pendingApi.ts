import { apiRequest } from '../../../shared/models/apiClient';
import { toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';

export type OwnerStatus = 'pending' | 'approved' | 'rejected' | 'deactivated';

export interface PendingOwner {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tenantName: string;
  businessType?: string | null;
  /** What the owner chose at sign-up. */
  birAccredited?: boolean | null;
  status: OwnerStatus;
  createdAt: string;
}

export type ApprovalTab = 'pending' | 'approved' | 'rejected';

// An owner who was approved before and then turned off belongs with the approved ones.
const TAB_STATUSES: Record<ApprovalTab, string> = {
  pending: 'pending',
  approved: 'approved,deactivated',
  rejected: 'rejected',
};

export const fetchOwnersPage = async (
  tab: ApprovalTab,
  search: string,
  page: number,
  limit: number,
): Promise<ServerPage<PendingOwner>> => {
  const query = new URLSearchParams({
    status: TAB_STATUSES[tab],
    role: 'owner',
    sortField: 'createdAt',
    sortDirection: 'desc',
    page: String(page),
    limit: String(limit),
    ...(search ? { search } : {}),
  });
  return toServerPage<PendingOwner>(await apiRequest<unknown>(`/identity/profiles?${query}`), 'items');
};

export const approveOwner = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/profiles/${id}/approve`, { method: 'POST' });
};

export const rejectOwner = async (id: string, reason: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/profiles/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
};

export const activateOwner = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/profiles/${id}/activate`, { method: 'POST' });
};
