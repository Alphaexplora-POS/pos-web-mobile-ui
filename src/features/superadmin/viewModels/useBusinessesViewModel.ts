import { useState } from 'react';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { SERVER_PAGE_SIZE, useServerPagination } from '../../../shared/hooks/useServerPagination';
import type { BusinessType } from '../../../shared/models/businessTypes';
import {
  changeBusinessType,
  fetchActivityPage,
  fetchBusinessesPage,
  reactivateBusiness,
  suspendBusiness,
  type Business,
  type BusinessStatus,
} from '../models/businessesApi';
import { useSuperAdminAction } from './useSuperAdminAction';

export const useBusinessesViewModel = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<BusinessStatus | ''>('');
  const query = useDebounced(search.trim());
  const page = useServerPagination((p) => fetchBusinessesPage({ search: query, status }, p, SERVER_PAGE_SIZE), SERVER_PAGE_SIZE, {
    deps: [query, status],
    queryKey: ['businesses', query, status],
  });
  const { busyId, run } = useSuperAdminAction();

  return {
    search,
    setSearch,
    status,
    setStatus,
    page,
    busyId,
    suspend: (b: Business, reason: string) => run(b.id, () => suspendBusiness(b.id, reason), `${b.name} is suspended.`),
    reactivate: (b: Business) => run(b.id, () => reactivateBusiness(b.id), `${b.name} is active again.`),
    changeType: (b: Business, type: BusinessType) => run(b.id, () => changeBusinessType(b.id, type), 'Business type changed.'),
  };
};

export const useActivityViewModel = () =>
  useServerPagination((p) => fetchActivityPage(p, SERVER_PAGE_SIZE), SERVER_PAGE_SIZE, {
    queryKey: ['superadmin-activity'],
  });
