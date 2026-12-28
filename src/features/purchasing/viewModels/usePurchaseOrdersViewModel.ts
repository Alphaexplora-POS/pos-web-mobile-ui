import { useState } from 'react';
import { useServerPagination, SERVER_PAGE_SIZE } from '../../../shared/hooks/useServerPagination';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { useQuery } from '@tanstack/react-query';
import { useResource } from '../../../shared/hooks/useResource';
import {
  PURCHASE_ORDERS_KEY,
  addDeliveryPapers,
  createPurchaseOrder,
  fetchPurchaseOrder,
  fetchPurchaseOrdersPage,
  fetchVariantOptions,
  receivePurchaseOrder,
} from '../models/purchaseOrdersApi';
import type { CreatePurchaseOrderInput, DeliveryPapers, PurchaseOrderFilters, ReceiveInput } from '../models/purchaseOrderTypes';
import { notifySuccess } from '../../../shared/utils/notify';

export const usePurchaseOrdersViewModel = (managerBranchId?: string | null) => {
  const [view, setView] = useState<PurchaseOrderFilters['view']>('open');
  const [branchId, setBranchId] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const filters: PurchaseOrderFilters = { view, branchId: branchId || undefined };

  const orders = useServerPagination(
    (page) => fetchPurchaseOrdersPage(page, filters, SERVER_PAGE_SIZE),
    SERVER_PAGE_SIZE,
    {
      fetchSize: SERVER_PAGE_SIZE,
      deps: [view, branchId],
      queryKey: [PURCHASE_ORDERS_KEY, 'list', view, branchId],
    },
  );

  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const branches = (branchesQuery.data ?? []).filter((b) => b.isActive);

  const optionsQuery = useQuery({ queryKey: [PURCHASE_ORDERS_KEY, 'options'], queryFn: fetchVariantOptions, staleTime: 60_000 });

  const detailQuery = useQuery({
    queryKey: [PURCHASE_ORDERS_KEY, 'detail', selectedId],
    queryFn: () => fetchPurchaseOrder(selectedId as string),
    enabled: Boolean(selectedId),
  });

  const create = async (input: CreatePurchaseOrderInput) => {
    await createPurchaseOrder(input);
    notifySuccess('Purchase order saved as pending');
    void optionsQuery.refetch(); // a new item may now have its default variant
    await orders.reset();
  };

  const receive = async (id: string, input: ReceiveInput) => {
    const result = await receivePurchaseOrder(id, input);
    notifySuccess(result.status === 'received' ? 'Order fully received. Stock and cost updated' : 'Partial delivery recorded. The order stays open');
    await orders.reset();
    await detailQuery.refetch();
    return result;
  };

  const addPapers = async (id: string, receiptId: string, papers: DeliveryPapers) => {
    await addDeliveryPapers(id, receiptId, papers);
    notifySuccess('Papers added to the delivery');
    await detailQuery.refetch();
  };

  return {
    view,
    setView,
    branchId,
    setBranchId,
    branches,
    managerBranchId: managerBranchId ?? null,
    orders,
    selectedId,
    setSelectedId,
    detail: detailQuery.data,
    detailLoading: detailQuery.isLoading,
    detailError: detailQuery.isError && !detailQuery.data ? (detailQuery.error instanceof Error ? detailQuery.error.message : 'Failed to load order') : null,
    options: optionsQuery.data ?? [],
    optionsLoading: optionsQuery.isLoading,
    create,
    receive,
    addPapers,
    reloadDetail: () => void detailQuery.refetch(),
  };
};
