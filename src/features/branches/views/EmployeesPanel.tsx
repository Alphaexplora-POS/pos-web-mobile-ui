import { useState } from 'react';
import type { Branch, Employee, EmployeeRole } from '../models/branchTypes';
import Select from '../../../shared/components/Select';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import Pagination from '../../../shared/components/Pagination';
import ViewportTable from '../../../shared/components/ViewportTable';
import { usePagination } from '../../../shared/hooks/usePagination';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import { ActiveBadge, ROLE_LABEL, RoleBadge } from './Badges';

interface EmployeesPanelProps {
  employees: Employee[];
  branches: Branch[];
  /** Off when every row is of the same branch. */
  showBranch?: boolean;
  canManage: boolean;
  onAdd: () => void;
  onOpen: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onMove: (employee: Employee) => void;
  onToggle: (employee: Employee) => void;
}

const HEAD = 'py-3 pr-4 text-left font-semibold text-ink-muted';
const ACTION = 'text-sm px-3 py-1.5 rounded-lg border border-line text-ink-primary hover:border-brand hover:bg-brand-light hover:text-brand transition-colors';

const EmployeesPanel: React.FC<EmployeesPanelProps> = ({
  employees, branches, showBranch = false, canManage, onAdd, onOpen, onEdit, onMove, onToggle,
}) => {
  const [roleFilter, setRoleFilter] = useState<EmployeeRole | 'all'>('all');
  const [tableHeight, setTableHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);
  const shown = roleFilter === 'all' ? employees : employees.filter((e) => e.role === roleFilter);
  const pagination = usePagination(shown, useResponsivePageSize(tableHeight, rowHeight));

  return (
    <div className="bg-white rounded-lg border border-line p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-ink-primary">Employees</h2>
          <span className="text-xs text-ink-muted">
            {shown.length === employees.length ? `${employees.length} in total, ${employees.filter((e) => e.isActive).length} active` : `${shown.length} of ${employees.length} shown`}. Click one to see the details.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={roleFilter}
            onChange={(v) => setRoleFilter(v as EmployeeRole | 'all')}
            options={[
              { value: 'all', label: 'All roles' },
              ...Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label })),
            ]}
            className="w-40 shrink-0 sm:w-48"
          />
          {canManage && (
            <button className="shrink-0 whitespace-nowrap bg-brand text-white px-4 py-2 rounded-md hover:bg-brand-dark transition-colors" onClick={onAdd}>
              Add Employee
            </button>
          )}
        </div>
      </div>
      <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          {shown.length === 0 ? (
            <TableEmptyState message={employees.length === 0 ? 'No employees here yet' : 'No employees match this role'} />
          ) : (
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className={`${HEAD} pl-4`}>Name</th>
                  <th className={HEAD}>Role</th>
                  {showBranch && <th className={HEAD}>Branch</th>}
                  <th className={HEAD}>Status</th>
                  {canManage && <th className={HEAD}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {pagination.pageItems.map((e) => (
                  <tr key={e.id} className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas transition-colors" onClick={() => onOpen(e)}>
                    <td className="py-2.5 pl-4 pr-4">
                      <button type="button" className="text-left font-medium text-ink-primary hover:underline">{e.name}</button>
                      <div className="text-sm text-ink-muted">{e.email || 'PIN only'}</div>
                    </td>
                    <td className="py-2.5 pr-4"><RoleBadge role={e.role} /></td>
                    {showBranch && <td className="py-2.5 pr-4">{branches.find((b) => b.id === e.branchId)?.name ?? '-'}</td>}
                    <td className="py-2.5 pr-4"><ActiveBadge isActive={e.isActive} /></td>
                    {canManage && (
                      <td className="py-2.5 pr-4 whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <button className={ACTION} onClick={() => onEdit(e)}>Edit</button>
                          {branches.some((b) => b.isActive && b.id !== e.branchId) && (
                            <button className={ACTION} onClick={() => onMove(e)} title="Move to another branch">Move</button>
                          )}
                          <button
                            className={`text-sm px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition-colors ${e.isActive ? 'bg-error' : 'bg-success'}`}
                            onClick={() => onToggle(e)}
                          >
                            {e.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {pagination.totalCount > 0 && (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.goToPage}
            totalCount={pagination.totalCount}
            pageStart={pagination.pageStart}
            pageEnd={pagination.pageEnd}
          />
        )}
      </ViewportTable>
    </div>
  );
};

export default EmployeesPanel;
