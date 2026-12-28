import { useState } from 'react';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { SKUS_KEY, fetchSkusPage } from '../models/productsApi';
import type { SkuFilters } from '../models/productTypes';

const PAGE_SIZE = 20;

/** One row per SKU. A branch manager sees the stock of their own branch only. */
export const useSkuList = (lockedBranchId: string | null) => {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<SkuFilters['status']>('all');
  const [chosenBranchId, setBranchId] = useState('');
  const branchId = lockedBranchId ?? chosenBranchId;
  const text = useDebounced(search.trim());

  const page = useServerPagination(
    (n) => fetchSkusPage(n, { search: text, categoryId, status, branchId }, PAGE_SIZE),
    PAGE_SIZE,
    {
      fetchSize: PAGE_SIZE,
      deps: [text, categoryId, status, branchId],
      queryKey: [SKUS_KEY, 'list', text, categoryId, status, branchId],
      refetchInterval: 90_000,
      showPendingPage: true,
    },
  );

  return {
    search, setSearch, categoryId, setCategoryId, status, setStatus, branchId, setBranchId, page,
    filtered: Boolean(text || categoryId || status !== 'all'),
  };
};
