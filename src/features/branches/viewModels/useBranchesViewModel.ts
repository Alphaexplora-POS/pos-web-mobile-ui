import { useState, useEffect, useCallback } from 'react';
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
import { notifySuccess } from '../../../shared/utils/notify';

export const useBranchesViewModel = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const [branchData, empData] = await Promise.all([fetchBranches(), fetchEmployees()]);
      setBranches(branchData);
      setEmployees(empData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
