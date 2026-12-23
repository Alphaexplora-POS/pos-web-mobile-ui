import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useBranchesViewModel } from '../viewModels/useBranchesViewModel';
import BranchForm from './BranchForm';
import BranchCards from './BranchCards';
import BranchHeader from './BranchHeader';
import EmployeeForm from './EmployeeForm';
import EmployeeDetails from './EmployeeDetails';
import EmployeesPanel from './EmployeesPanel';
import MoveEmployeeForm from './MoveEmployeeForm';
import type { Branch, Employee } from '../models/branchTypes';
import PageLayout from '../../../shared/components/PageLayout';
import { BranchesSkeleton } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';

type Dialog =
  | { kind: 'addBranch' }
  | { kind: 'editBranch'; branch: Branch }
  | { kind: 'toggleBranch'; branch: Branch }
  | { kind: 'addEmployee' }
  | { kind: 'employee'; employee: Employee }
  | { kind: 'editEmployee'; employee: Employee }
  | { kind: 'moveEmployee'; employee: Employee }
  | { kind: 'toggleEmployee'; employee: Employee };

const Branches: React.FC = () => {
  const vm = useBranchesViewModel();
  // Area managers see and manage every branch's employees; creating and editing branches is owner-only.
  const { isTenantWide, isOwner } = useRole();
  const { session } = useAuth();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  if (vm.isLoading) return <BranchesSkeleton isOwner={isTenantWide} />;
  if (vm.error) return <ErrorState message={vm.error} onRetry={() => { void vm.refresh(); }} />;

  const branches = session?.tenantId
    ? vm.branches.filter((b) => !b.tenantId || b.tenantId === session.tenantId)
    : vm.branches;
  const hiddenBranches = vm.branches.length - branches.length;
  // A branch manager only ever sees their own branch.
  const ownBranch = isTenantWide
    ? null
    : branches.find((b) => b.id === session?.branchId) ?? branches.find((b) => b.isActive) ?? branches[0] ?? null;

  // The open tab and branch are in the address, so refresh and the browser's Back button work.
  const section = isTenantWide && params.get('section') !== 'employees' ? 'branches' : 'employees';
  const openBranch = section === 'branches' ? branches.find((b) => b.id === params.get('branch')) ?? null : null;
  const listedBranch = openBranch ?? ownBranch;

  const terminalsOf = (branchId: string) => vm.terminals?.filter((t) => t.branchId === branchId && t.isActive).length ?? null;
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? '-';

  const tab = (value: 'branches' | 'employees', label: string) => (
    <button
      className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
        section === value ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
      }`}
      onClick={() => setParams(value === 'employees' ? { section: 'employees' } : {})}
    >
      {label}
    </button>
  );

  const employeesPanel = (
    <EmployeesPanel
      key={listedBranch?.id ?? 'all'}
      employees={isTenantWide && !listedBranch ? vm.employees : vm.employees.filter((e) => e.branchId === listedBranch?.id)}
      branches={branches}
      showBranch={!listedBranch}
      canManage={isTenantWide}
      onAdd={() => setDialog({ kind: 'addEmployee' })}
      onOpen={(employee) => setDialog({ kind: 'employee', employee })}
      onEdit={(employee) => setDialog({ kind: 'editEmployee', employee })}
      onMove={(employee) => setDialog({ kind: 'moveEmployee', employee })}
      onToggle={(employee) => setDialog({ kind: 'toggleEmployee', employee })}
    />
  );

  return (
    <PageLayout title={isTenantWide ? 'Branch and Employees' : 'Employees'}>
      {session && !openBranch && (
        <div className="mb-6 bg-white rounded-lg border border-line p-4 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm text-ink-secondary">Workspace:</span>
          <span className="text-sm font-semibold text-ink-primary">{session.tenantName || '—'}</span>
          {!isTenantWide && (
            <>
              <span className="text-sm text-ink-secondary">Your branch:</span>
              <span className="text-sm font-semibold text-ink-primary">{ownBranch?.name ?? '—'}</span>
            </>
          )}
        </div>
      )}

      {isTenantWide && !openBranch && (
        <div className="mb-6 inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
          {tab('branches', 'Branches')}
          {tab('employees', 'All employees')}
        </div>
      )}

      {section === 'employees' ? (
        employeesPanel
      ) : openBranch ? (
        <>
          <BranchHeader
            branch={openBranch}
            terminals={terminalsOf(openBranch.id)}
            canEdit={isOwner}
            onBack={() => setParams({})}
            onEdit={() => setDialog({ kind: 'editBranch', branch: openBranch })}
            onToggle={() => setDialog({ kind: 'toggleBranch', branch: openBranch })}
          />
          {employeesPanel}
        </>
      ) : (
        <>
          {hiddenBranches > 0 && (
            <p className="mb-4 text-xs text-warning">
              {hiddenBranches} branch(es) belong to a different workspace and are hidden.
              Sign in with the account that owns them to see their employees.
            </p>
          )}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">Click a branch to see its employees.</p>
            {isOwner && (
              <button
                className="bg-brand text-white px-4 py-2 rounded-md hover:bg-brand-dark transition-colors"
                onClick={() => setDialog({ kind: 'addBranch' })}
              >
                Add Branch
              </button>
            )}
          </div>
          {branches.length === 0 ? (
            <TableEmptyState message="No branches yet" />
          ) : (
            <BranchCards
              branches={branches}
              countsOf={(id) => ({
                employees: vm.employees.filter((e) => e.branchId === id && e.isActive).length,
                terminals: terminalsOf(id),
              })}
              onOpen={(id) => setParams({ branch: id })}
            />
          )}
        </>
      )}

      {(dialog?.kind === 'addBranch' || dialog?.kind === 'editBranch') && (
        <Modal title={dialog.kind === 'editBranch' ? 'Edit Branch' : 'Add Branch'} onClose={close}>
          <BranchForm
            isOwner={isOwner}
            initial={dialog.kind === 'editBranch' ? dialog.branch : undefined}
            onSubmit={async (data) => {
              if (dialog.kind === 'editBranch') await vm.updateBranch(dialog.branch.id, data);
              else await vm.createBranch(data);
              close();
            }}
          />
        </Modal>
      )}
      {dialog?.kind === 'employee' && (
        <Modal title={dialog.employee.name} onClose={close}>
          <EmployeeDetails employee={dialog.employee} branchName={branchName(dialog.employee.branchId)} />
        </Modal>
      )}
      {(dialog?.kind === 'addEmployee' || dialog?.kind === 'editEmployee') && (
        <Modal title={dialog.kind === 'editEmployee' ? 'Edit Employee' : 'Add Employee'} onClose={close}>
          <EmployeeForm
            branches={branches}
            isOwner={isTenantWide}
            initial={dialog.kind === 'editEmployee' ? dialog.employee : undefined}
            defaultBranchId={openBranch?.id}
            onSubmit={async (data) => {
              if (dialog.kind === 'editEmployee') await vm.updateEmployee(dialog.employee.id, data);
              else await vm.createEmployee(data);
              close();
            }}
          />
        </Modal>
      )}
      {dialog?.kind === 'moveEmployee' && (
        <Modal title="Move Employee to Another Branch" onClose={close}>
          <MoveEmployeeForm
            employee={dialog.employee}
            branches={branches}
            onCancel={close}
            onSubmit={async (branchId, pin) => {
              await vm.moveEmployee(dialog.employee.id, branchId, pin);
              close();
            }}
          />
        </Modal>
      )}
      {dialog?.kind === 'toggleBranch' && (
        <ConfirmModal
          title={dialog.branch.isActive ? 'Deactivate Branch' : 'Reactivate Branch'}
          message={`${dialog.branch.isActive ? 'Deactivate' : 'Reactivate'} branch "${dialog.branch.name}"?`}
          confirmLabel={dialog.branch.isActive ? 'Deactivate' : 'Reactivate'}
          onClose={close}
          onConfirm={async () => {
            await (dialog.branch.isActive ? vm.deactivateBranch : vm.activateBranch)(dialog.branch.id);
            close();
          }}
        />
      )}
      {dialog?.kind === 'toggleEmployee' && (
        <ConfirmModal
          title={dialog.employee.isActive ? 'Deactivate Employee' : 'Reactivate Employee'}
          message={`${dialog.employee.isActive ? 'Deactivate' : 'Reactivate'} employee "${dialog.employee.name}"?`}
          confirmLabel={dialog.employee.isActive ? 'Deactivate' : 'Reactivate'}
          onClose={close}
          onConfirm={async () => {
            await (dialog.employee.isActive ? vm.deactivateEmployee : vm.activateEmployee)(dialog.employee.id);
            close();
          }}
        />
      )}
    </PageLayout>
  );
};

export default Branches;
