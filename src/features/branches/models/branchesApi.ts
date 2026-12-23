export { fetchBranches } from '../../../shared/models/branchesApi';

import type { CreateBranchInput, CreateEmployeeInput, Employee, EmployeeRole } from './branchTypes';
import type { Branch } from '../../../shared/models/branchTypes';
import { toBranch, type RawBranch, invalidateBranchesCache } from '../../../shared/models/branchesApi';
import { apiRequest, invalidateCache } from '../../../shared/models/apiClient';

const CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 60_000 };

export const invalidateEmployeesCache = (): void => {
  invalidateCache('GET /identity/employees');
};

interface RawEmployee {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const toBackendRole = (role: EmployeeRole): string => (role === 'branch_manager' ? 'manager' : role);

const toRole = (role: string): EmployeeRole => (role === 'manager' ? 'branch_manager' : (role as EmployeeRole));

// People added with one name have it saved as both the first and the last name.
const fullName = ({ firstName, lastName }: RawEmployee): string =>
  !lastName || lastName === firstName ? firstName : `${firstName} ${lastName}`;

const toEmployee = (raw: RawEmployee): Employee => ({
  id: raw.id,
  name: fullName(raw),
  firstName: raw.firstName,
  lastName: raw.lastName,
  email: raw.email ?? '',
  role: toRole(raw.role),
  branchId: raw.branchId,
  isActive: raw.isActive,
  createdAt: raw.createdAt,
});

export const createBranch = async (input: CreateBranchInput): Promise<Branch> => {
  const data = await apiRequest<RawBranch>('/identity/branches', {
    method: 'POST',
    body: JSON.stringify({ name: input.name, address: input.address, contactNumber: input.contact }),
  });
  invalidateBranchesCache();
  return toBranch(data);
};

export const updateBranch = async (id: string, input: Partial<CreateBranchInput>): Promise<Branch> => {
  const data = await apiRequest<RawBranch>(`/identity/branches/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: input.name, address: input.address, contactNumber: input.contact }),
  });
  invalidateBranchesCache();
  return toBranch(data);
};

export const deactivateBranch = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/branches/${id}/deactivate`, { method: 'POST' });
  invalidateBranchesCache();
};

export const activateBranch = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/branches/${id}/activate`, { method: 'POST' });
  invalidateBranchesCache();
};

export const fetchEmployees = async (): Promise<Employee[]> => {
  const data = await apiRequest<{ employees: RawEmployee[] }>('/identity/employees?limit=100', CACHE_OPTIONS);
  return (data.employees ?? []).map(toEmployee);
};

export const createEmployee = async (input: CreateEmployeeInput): Promise<Employee> => {
  const role = toBackendRole(input.role);
  const data = await apiRequest<RawEmployee>('/identity/employees', {
    method: 'POST',
    body: JSON.stringify({
      branchId: input.branchId,
      firstName: input.firstName,
      lastName: input.lastName,
      role,
      pin: input.pin,
      ...(role === 'manager' ? { email: input.email, password: input.password } : {}),
    }),
  });
  invalidateEmployeesCache();
  return toEmployee(data);
};

export const updateEmployee = async (id: string, input: CreateEmployeeInput): Promise<Employee> => {
  const role = toBackendRole(input.role);
  const data = await apiRequest<RawEmployee>(`/identity/employees/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      branchId: input.branchId,
      firstName: input.firstName,
      lastName: input.lastName,
      role,
      ...(input.pin ? { pin: input.pin } : {}),
    }),
  });
  invalidateEmployeesCache();
  return toEmployee(data);
};

// WEB-03 / POS-BE-05: move an employee to another branch (Owner / Area Manager only).
// pin is optional; it is only needed when the current PIN is already used in the target branch.
export const reassignEmployeeBranch = async (id: string, branchId: string, pin?: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/employees/${id}/branch`, {
    method: 'PATCH',
    body: JSON.stringify({ branchId, ...(pin ? { pin } : {}) }),
  });
  invalidateEmployeesCache();
};

export const deactivateEmployee = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/employees/${id}/deactivate`, { method: 'POST' });
  invalidateEmployeesCache();
};

export const activateEmployee = async (id: string): Promise<void> => {
  await apiRequest<unknown>(`/identity/employees/${id}/activate`, { method: 'POST' });
  invalidateEmployeesCache();
};