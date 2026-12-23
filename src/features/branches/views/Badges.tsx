import type { EmployeeRole } from '../models/branchTypes';

export const ROLE_LABEL: Record<EmployeeRole, string> = {
  branch_manager: 'Branch Manager',
  supervisor: 'Supervisor',
  cashier: 'Cashier',
  staff: 'Staff',
};

const ROLE_CLASS: Record<EmployeeRole, string> = {
  branch_manager: 'bg-brand-light text-brand',
  supervisor: 'bg-info/10 text-info',
  cashier: 'bg-warning/10 text-warning',
  staff: 'bg-surface-hover text-ink-secondary',
};

const PILL = 'inline-block shrink-0 whitespace-nowrap rounded px-2.5 py-0.5 text-sm';

export const RoleBadge: React.FC<{ role: EmployeeRole }> = ({ role }) => (
  <span className={`${PILL} ${ROLE_CLASS[role]}`}>{ROLE_LABEL[role]}</span>
);

export const ActiveBadge: React.FC<{ isActive: boolean }> = ({ isActive }) => (
  <span className={`${PILL} ${isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>
    {isActive ? 'Active' : 'Inactive'}
  </span>
);
