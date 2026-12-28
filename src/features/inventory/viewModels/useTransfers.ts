import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { errorMessage, useResource } from '../../../shared/hooks/useResource';
import { SERVER_PAGE_SIZE, useServerPagination } from '../../../shared/hooks/useServerPagination';
import { queryClient } from '../../../shared/models/queryClient';
import { notifyError, notifySuccess } from '../../../shared/utils/notify';
import {
  TRANSFERS_KEY,
  cancelTransfer,
  fetchTransfer,
  fetchTransferBranches,
  fetchTransfersPage,
  receiveTransfer,
  saveTransfer,
  sendTransfer,
} from '../models/transfersApi';
import type { TransferInput, TransferStatus } from '../models/transferTypes';

export const useTransfers = () => {
  const [status, setStatus] = useState<TransferStatus | ''>('');
  const [branchId, setBranchId] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const page = useServerPagination(
    (n) => fetchTransfersPage(n, { status: status || undefined, branchId: branchId || undefined }),
    SERVER_PAGE_SIZE,
    { deps: [status, branchId], queryKey: [TRANSFERS_KEY, 'list', status, branchId], refetchInterval: 90_000, showPendingPage: true },
  );
  const branches = useResource('/inventory/transfers/branches', fetchTransferBranches);
  const detail = useQuery({
    queryKey: [TRANSFERS_KEY, 'detail', openId],
    queryFn: () => fetchTransfer(openId as string),
    enabled: Boolean(openId),
    staleTime: 0, // the other branch may have acted on it
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: [TRANSFERS_KEY] });

  // After a refused action the transfer is read again: most likely the other branch was first.
  const act = async (action: () => Promise<void>, done: string) => {
    try {
      await action();
      notifySuccess(done);
    } catch (err) {
      // fetch throws a TypeError when it cannot reach the server; other errors were shown already
      if (err instanceof TypeError) notifyError(new Error('No connection to the server. Please try again.'));
      throw err;
    } finally {
      await refresh();
    }
  };

  return {
    status, setStatus, branchId, setBranchId, page,
    branches: branches.data ?? [],
    openId, setOpenId,
    detail: detail.data,
    detailError: detail.data ? null : errorMessage(detail.error),
    retryDetail: () => void detail.refetch(),
    save: (input: TransferInput, id?: string) =>
      act(async () => setOpenId((await saveTransfer(input, id)).id), 'Draft saved. Next: send it.'),
    send: (id: string) => act(() => sendTransfer(id), 'Sent. The stock left the branch.'),
    receive: (id: string, items: { id: string; receivedQty: number }[], note?: string) =>
      act(() => receiveTransfer(id, items, note), 'Received. The stock is in the branch.'),
    cancel: (id: string) => act(() => cancelTransfer(id), 'Transfer cancelled'),
  };
};
