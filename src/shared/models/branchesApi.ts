import type { Branch } from './branchTypes';
import { apiRequest, invalidateCache } from './apiClient';

export const CACHE_KEY_BRANCHES = 'GET /identity/branches';
export const BRANCHES_CACHE_PREFIX = 'GET /identity/branches';

export const invalidateBranchesCache = (): void => invalidateCache(BRANCHES_CACHE_PREFIX);

const CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 5 * 60_000 };

export interface RawBranch {
  id: string;
  tenantId?: string;
  name: string;
  address: string | null;
  contactNumber: string | null;
  isActive: boolean;
}

export const toBranch = (raw: RawBranch): Branch => ({
  id: raw.id,
  tenantId: raw.tenantId,
  name: raw.name,
  address: raw.address ?? '',
  contact: raw.contactNumber ?? '',
  isActive: raw.isActive,
});

/** Every branch. The API sends at most 100 at a time. */
export const fetchBranches = async (): Promise<Branch[]> => {
  const branches: RawBranch[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page += 1) {
    const data = await apiRequest<{ branches: RawBranch[]; pagination?: { totalPages: number } }>(
      `/identity/branches?limit=100&page=${page}`,
      CACHE_OPTIONS,
    );
    branches.push(...(data.branches ?? []));
    totalPages = data.pagination?.totalPages ?? 1;
  }
  return branches.map(toBranch);
};