import { useState, useEffect, useCallback } from 'react';
import type { InventoryBulkAdjustInput } from '../models/inventoryTypes';
import { bulkAdjustInventory } from '../models/inventoryApi';
import { fetchBranches } from '../../../shared/models/branchesApi';
import type { Branch } from '../../../shared/models/branchTypes';
import type { ReasonCode } from '../../configuration/models/configTypes';
import { fetchReasonCodes } from '../../configuration/models/configApi';
import type { Employee } from '../../branches/models/branchTypes';
import { fetchEmployees } from '../../branches/models/branchesApi';
import { notifySuccess } from '../../../shared/utils/notify';

/** Reference data for Global Inventory (branches, reasons, employees) and the bulk adjust action. */
export const useInventoryViewModel = (isOwner: boolean, managerBranchId?: string | null) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [reasonCodes, setReasonCodes] = useState<ReasonCode[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadReference = useCallback(async () => {
    setError(null);
    const [b, r, e] = await Promise.allSettled([fetchBranches(), fetchReasonCodes(), fetchEmployees()]);
    setBranches(b.status === 'fulfilled' ? b.value : []);
    setReasonCodes(r.status === 'fulfilled' ? r.value : []);
    setEmployees(e.status === 'fulfilled' ? e.value : []);
    if (b.status === 'rejected') {
      setError(b.reason instanceof Error ? b.reason.message : 'Failed to load branches');
    }
  }, []);

  useEffect(() => {
    void loadReference();
  }, [loadReference]);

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

  return {
    branches,
    selectedBranchId,
    setSelectedBranchId,
    reasonCodes,
    employees,
    error,
    refresh: loadReference,
    bulkAdjust,
  };
};
