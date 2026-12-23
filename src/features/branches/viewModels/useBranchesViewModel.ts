import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import type { Branch, CreateBranchInput, CreateEmployeeInput, Employee } from '../models/branchTypes';
import {
  fetchBranches,
  createBranch,
  updateBranch,
  deactivateBranch,
  activateBranch,
  fetchEmployees,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  activateEmployee,
  reassignEmployeeBranch,
} from '../models/branchesApi';
import { fetchTerminals } from '../../terminals/models/terminalsApi';
import { TERMINALS_KEY } from '../../terminals/viewModels/useTerminalsViewModel';
import { useRole } from '../../../shared/hooks/useRole';
import { notifySuccess } from '../../../shared/utils/notify';

export const useBranchesViewModel = () => {
  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const employeesQuery = useResource('/identity/employees', fetchEmployees);
  // Only for the counts on the branch cards, so the page does not wait for it.
  const { isTenantWide } = useRole();
  const terminalsQuery = useQuery({
    queryKey: [...TERMINALS_KEY, 'list', 'all'],
    queryFn: () => fetchTerminals(),
    enabled: isTenantWide,
    staleTime: 15_000,
  });
  const branches: Branch[] = branchesQuery.data ?? [];
  const employees: Employee[] = employeesQuery.data ?? [];
  const isLoading = branchesQuery.isPending || employeesQuery.isPending;
  const error = errorMessage(branchesQuery.error ?? employeesQuery.error);
  const { refetch: refetchBranches } = branchesQuery;
  const { refetch: refetchEmployees } = employeesQuery;

  // Saves already clear the API cache; refetch so the page shows the change before resolving.
  const load = useCallback(async () => {
    await Promise.all([refetchBranches(), refetchEmployees()]);
  }, [refetchBranches, refetchEmployees]);

  const handleCreateBranch = async (input: CreateBranchInput) => {
    await createBranch(input);
    notifySuccess('Branch created');
    await load();
  };

  const handleUpdateBranch = async (id: string, input: Partial<CreateBranchInput>) => {
    await updateBranch(id, input);
    notifySuccess('Branch updated');
    await load();
  };

  const handleDeactivateBranch = async (id: string) => {
    await deactivateBranch(id);
    notifySuccess('Branch deactivated');
    await load();
  };

  const handleActivateBranch = async (id: string) => {
    await activateBranch(id);
    notifySuccess('Branch reactivated');
    await load();
  };

  const handleCreateEmployee = async (input: CreateEmployeeInput) => {
    await createEmployee(input);
    notifySuccess('Employee added');
    await load();
  };

  const handleUpdateEmployee = async (id: string, input: CreateEmployeeInput) => {
    await updateEmployee(id, input);
    notifySuccess('Employee updated');
    await load();
  };

  // WEB-03: move an employee to another branch
  const handleMoveEmployee = async (id: string, branchId: string, pin?: string) => {
    await reassignEmployeeBranch(id, branchId, pin);
    notifySuccess('Employee moved to the new branch');
    await load();
  };

  const handleDeactivateEmployee = async (id: string) => {
    await deactivateEmployee(id);
    notifySuccess('Employee deactivated');
    await load();
  };

  const handleActivateEmployee = async (id: string) => {
    await activateEmployee(id);
    notifySuccess('Employee reactivated');
    await load();
  };

  return {
    branches,
    employees,
    terminals: terminalsQuery.data ?? null,
    isLoading,
    error,
    refresh: load,
    createBranch: handleCreateBranch,
    updateBranch: handleUpdateBranch,
    deactivateBranch: handleDeactivateBranch,
    activateBranch: handleActivateBranch,
    createEmployee: handleCreateEmployee,
    updateEmployee: handleUpdateEmployee,
    moveEmployee: handleMoveEmployee,
    deactivateEmployee: handleDeactivateEmployee,
    activateEmployee: handleActivateEmployee,
  };
};
