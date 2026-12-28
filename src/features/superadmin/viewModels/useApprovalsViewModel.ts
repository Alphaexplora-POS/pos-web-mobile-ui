import { useState } from 'react';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { SERVER_PAGE_SIZE, useServerPagination } from '../../../shared/hooks/useServerPagination';
import { activateOwner, approveOwner, fetchOwnersPage, rejectOwner, type ApprovalTab, type PendingOwner } from '../models/pendingApi';
import { useSuperAdminAction } from './useSuperAdminAction';

export const useApprovalsViewModel = () => {
  const [tab, setTab] = useState<ApprovalTab>('pending');
  const [search, setSearch] = useState('');
  const query = useDebounced(search.trim());
  const page = useServerPagination((p) => fetchOwnersPage(tab, query, p, SERVER_PAGE_SIZE), SERVER_PAGE_SIZE, {
    deps: [tab, query],
    queryKey: ['owner-approvals', tab, query],
  });
  const { busyId, run } = useSuperAdminAction();

  return {
    tab,
    setTab,
    search,
    setSearch,
    page,
    busyId,
    approve: (owner: PendingOwner) => run(owner.id, () => approveOwner(owner.id), 'Registration approved. The owner can now sign in. Set up its terminals under Businesses.'),
    reject: (owner: PendingOwner, reason: string) => run(owner.id, () => rejectOwner(owner.id, reason), 'Registration rejected.'),
    activate: (owner: PendingOwner) => run(owner.id, () => activateOwner(owner.id), 'Account activated.'),
  };
};
