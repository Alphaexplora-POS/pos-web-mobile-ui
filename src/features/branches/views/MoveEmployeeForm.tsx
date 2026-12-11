import { useState } from 'react';
import { toast } from 'sonner';
import Select from '../../../shared/components/Select';
import LoadingButton from '../../../shared/components/LoadingButton';
import { sanitizeInteger } from '../../../shared/utils/numeric';
import type { Branch, Employee } from '../models/branchTypes';

// WEB-03: move an employee to another branch (calls PATCH /api/identity/employees/:id/branch).
interface MoveEmployeeFormProps {
  employee: Employee;
  branches: Branch[];
  onSubmit: (branchId: string, pin?: string) => Promise<void>;
  onCancel: () => void;
}

const MoveEmployeeForm: React.FC<MoveEmployeeFormProps> = ({ employee, branches, onSubmit, onCancel }) => {
  const currentBranch = branches.find((b) => b.id === employee.branchId);
  const targets = branches.filter((b) => b.isActive && b.id !== employee.branchId);
  const [branchId, setBranchId] = useState<string>(targets[0]?.id ?? '');
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) {
      setError('Select the branch to move this employee to.');
      return;
    }
    if (pin && pin.length !== 4) {
      setError('New PIN must be exactly 4 digits, or leave it empty to keep the current PIN.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(branchId, pin || undefined);
    } catch (err) {
      // e.g. 409 "Employee has an open POS session" or "PIN already in use in the target branch"
      const message = err instanceof Error ? err.message : 'Failed to move employee';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      {error && <p className="text-sm text-error">{error}</p>}
      <div>
        <span className="block text-sm text-ink-secondary">Employee</span>
        <p className="mt-1 font-medium text-ink-primary">{employee.name}</p>
      </div>
      <div>
        <span className="block text-sm text-ink-secondary">Current branch</span>
        <p className="mt-1 text-ink-primary">{currentBranch?.name ?? '-'}</p>
      </div>
      <div>
        <label className="block text-sm text-ink-secondary">Move to</label>
        <Select
          value={branchId}
          onChange={(v) => setBranchId(v)}
          options={targets.map((b) => ({ value: b.id, label: b.name }))}
          placeholder={targets.length === 0 ? 'No other active branch' : 'Select branch'}
          className="mt-1 w-full"
          disabled={targets.length === 0}
        />
      </div>
      <div>
        <label className="block text-sm text-ink-secondary">New PIN (optional)</label>
        <input
          value={pin}
          onChange={(e) => setPin(sanitizeInteger(e.target.value).slice(0, 4))}
          maxLength={4}
          inputMode="numeric"
          placeholder="Keep current PIN"
          className="mt-1 w-full rounded border border-line px-3 py-2"
        />
        <p className="text-xs text-ink-muted mt-1">
          Only needed if the current PIN is already used by someone in the new branch.
        </p>
      </div>
      <p className="text-xs text-ink-muted">
        The employee must not have an open POS session. Past sales stay with the old branch.
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
        >
          Cancel
        </button>
        <LoadingButton loading={submitting} loadingLabel="Moving...">
          Move Employee
        </LoadingButton>
      </div>
    </form>
  );
};

export default MoveEmployeeForm;
