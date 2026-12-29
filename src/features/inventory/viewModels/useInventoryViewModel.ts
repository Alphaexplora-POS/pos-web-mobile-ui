import { useState, useEffect, useCallback } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import type { InventoryBulkAdjustInput, ReorderPointsInput } from '../models/inventoryTypes';
import { bulkAdjustInventory, saveReorderPoints } from '../models/inventoryApi';
import { fetchBranches } from '../../../shared/models/branchesApi';
import type { Branch } from '../../../shared/models/branchTypes';
import type { ReasonCode } from '../../configuration/models/configTypes';
import { fetchReasonCodes } from '../../configuration/models/configApi';
import { notifySuccess } from '../../../shared/utils/notify';

/** Reference data for Global Inventory (branches, reasons) and the bulk adjust action. */
export const useInventoryViewModel = (isOwner: boolean, managerBranchId?: string | null) => {
  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const reasonsQuery = useResource('/reference/reason-codes', fetchReasonCodes);
  const branches: Branch[] = branchesQuery.data ?? [];
  const reasonCodes: ReasonCode[] = reasonsQuery.data ?? [];
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const error = errorMessage(branchesQuery.error);
  const { refetch: refetchBranches } = branchesQuery;
  const { refetch: refetchReasons } = reasonsQuery;

  const loadReference = useCallback(async () => {
    await Promise.all([refetchBranches(), refetchReasons()]);
  }, [refetchBranches, refetchReasons]);

  // Branch-scoped users always work on their own branch.
  useEffect(() => {
    if (!isOwner && selectedBranchId === null && branches.length > 0) {
      const first = managerBranchId ? branches.find((b) => b.id === managerBranchId) : undefined;
      const target = first ?? branches.find((b) => b.isActive) ?? branches[0];
      if (target) setSelectedBranchId(target.id);
    }
  }, [isOwner, selectedBranchId, branches, managerBranchId]);

  const bulkAdjust = useCallback(async (input: InventoryBulkAdjustInput) => {
    await bulkAdjustInventory(input);
    notifySuccess(input.items.length === 1 ? 'Stock adjusted' : `Stock adjusted for ${input.items.length} variants`);
  }, []);

  const setReorderPoints = useCallback(async (input: ReorderPointsInput) => {
    await saveReorderPoints(input);
    notifySuccess(input.items.length === 1 ? 'Reorder point saved' : `${input.items.length} reorder points saved`);
  }, []);

  return {
    branches,
    selectedBranchId,
    setSelectedBranchId,
    reasonCodes,
    error,
    refresh: loadReference,
    bulkAdjust,
    setReorderPoints,
  };
};
