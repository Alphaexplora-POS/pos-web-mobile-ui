import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerPagination, SERVER_PAGE_SIZE } from '../../../shared/hooks/useServerPagination';
import { useResource } from '../../../shared/hooks/useResource';
import { notifySuccess } from '../../../shared/utils/notify';
import { fetchBatchCounts, fetchBatchesPage, removeFromBatch } from '../models/inventoryApi';
import type { BatchStatus, RemoveBatchInput } from '../models/inventoryTypes';

const KEY = 'inventory-batches';

/** How many batches are expired or close to it, for the tab and the filters. */
export const useBatchCounts = (branchId: string, enabled: boolean) =>
  useResource(`/inventory/batches?counts=${branchId}`, () => fetchBatchCounts(branchId || undefined), { staleTime: 60_000, enabled }).data;

/** Stock by expiry date, for one branch or ('') all of them. */
export const useExpiryList = (branchId: string) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<BatchStatus>('all');
  const page = useServerPagination(
    (n) => fetchBatchesPage(n, status, branchId || undefined, SERVER_PAGE_SIZE),
    SERVER_PAGE_SIZE,
    { fetchSize: SERVER_PAGE_SIZE, deps: [status, branchId], queryKey: [KEY, branchId, status], showPendingPage: true },
  );

  const remove = async (input: RemoveBatchInput) => {
    await removeFromBatch(input);
    notifySuccess('Removed from stock');
    await Promise.all([page.reset(), queryClient.invalidateQueries({ queryKey: [KEY] })]);
  };

  return { status, setStatus, page, counts: useBatchCounts(branchId, true), remove };
};
