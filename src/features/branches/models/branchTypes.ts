export type { Branch } from '../../../shared/models/branchTypes';

export type EmployeeRole = 'branch_manager' | 'supervisor' | 'cashier' | 'staff';

export interface Employee {
  id: string;
  /** First and last name together. */
  name: string;
  firstName: string;
  lastName: string;
  /** The back office login; empty for people who only sign in with a PIN on the tablet. */
  email: string;
  role: EmployeeRole;
  branchId: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateBranchInput {
  name: string;
  address: string;
  contact: string;
}

export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  role: EmployeeRole;
  branchId: string;
  email?: string;
  password?: string;
  pin: string;
}
