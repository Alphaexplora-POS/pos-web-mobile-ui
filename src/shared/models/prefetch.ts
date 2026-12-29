import { queryClient } from './queryClient';
import { fetchBranches } from './branchesApi';
import { REFERENCE_STALE_MS, resourceKey } from '../hooks/useResource';
import { pageKey } from '../hooks/useServerPagination';
import { PRODUCT_PAGE_SIZE, fetchCategories, fetchProductsPage, productListKey } from '../../features/products/models/productsApi';
import { fetchEmployees } from '../../features/branches/models/branchesApi';
import { fetchPaymentMethods, fetchReasonCodes } from '../../features/configuration/models/configApi';

// Page code, loaded on demand. App.tsx builds its lazy routes from these, and the sidebar
// calls them on hover so the code is usually ready before the click.
export const pageLoaders = {
  '/analytics': () => import('../../features/analytics/views/Analytics'),
  '/branches': () => import('../../features/branches/views/Branches'),
  '/products': () => import('../../features/products/views/Products'),
  '/inventory': () => import('../../features/inventory/views/GlobalInventory'),
  '/transactions': () => import('../../features/transactions/views/Transactions'),
  '/terminals': () => import('../../features/terminals/views/Terminals'),
  '/shifts': () => import('../../features/shifts/views/ShiftLogs'),
  '/configuration': () => import('../../features/configuration/views/Configuration'),
  '/super-admin/pending': () => import('../../features/superadmin/views/PendingApprovals'),
  '/super-admin/businesses': () => import('../../features/superadmin/views/Businesses'),
  '/super-admin/analytics-sync': () => import('../../features/superadmin/views/AnalyticsSync'),
} as const;

export type PagePath = keyof typeof pageLoaders;

// Same keys and fetchers as the pages use, so a prefetched list renders instantly.
const RESOURCES = {
  branches: ['/identity/branches', fetchBranches] as const,
  employees: ['/identity/employees', fetchEmployees] as const,
  reasons: ['/reference/reason-codes', fetchReasonCodes] as const,
  payments: ['/reference/payment-methods', fetchPaymentMethods] as const,
  categories: ['/catalog/categories?limit=100', fetchCategories] as const,
};
type ResourceName = keyof typeof RESOURCES;

const prefetchFirstProducts = (branchId: string | null): void => {
  const filters = { status: 'all' } as const;
  void queryClient.prefetchQuery({
    queryKey: pageKey(productListKey(branchId, filters), 0),
    queryFn: () => fetchProductsPage(1, branchId, PRODUCT_PAGE_SIZE, filters),
    staleTime: REFERENCE_STALE_MS,
  });
};

const PAGE_DATA: Partial<Record<PagePath, ResourceName[]>> = {
  '/branches': ['branches', 'employees'],
  '/products': ['categories', 'branches'],
  '/inventory': ['branches', 'reasons', 'employees'],
  '/transactions': ['branches', 'reasons', 'payments'],
  '/shifts': ['branches', 'employees'],
  '/configuration': ['payments', 'reasons'],
};

const prefetchResources = (names: ResourceName[]): void => {
  names.forEach((name) => {
    const [path, fetcher] = RESOURCES[name];
    // Skipped when the cached copy is still fresh, so hovering costs nothing after the first time.
    void queryClient.prefetchQuery({
      queryKey: resourceKey(path),
      queryFn: fetcher as () => Promise<unknown>,
      staleTime: REFERENCE_STALE_MS,
    });
  });
};

/** Warm a page's code and its reference data (called on sidebar hover/focus). */
export const prefetchPage = (path: string, branchId: string | null): void => {
  const loader = pageLoaders[path as PagePath];
  if (!loader) return;
  void loader();
  const names = PAGE_DATA[path as PagePath];
  if (names) prefetchResources(names);
  if (path === '/products') prefetchFirstProducts(branchId);
};

let prefetched = false;

export const resetAppPrefetch = (): void => {
  prefetched = false;
};

/** After sign-in: warm the lists most pages share. */
export const prefetchAppData = (branchId: string | null = null): void => {
  if (prefetched) return;
  prefetched = true;
  prefetchResources(['branches', 'categories', 'reasons']);
  prefetchFirstProducts(branchId);
};
