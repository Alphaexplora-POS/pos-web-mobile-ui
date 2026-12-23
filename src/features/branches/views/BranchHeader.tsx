import { Link } from 'react-router-dom';
import type { Branch } from '../models/branchTypes';
import { ActiveBadge } from './Badges';

interface BranchHeaderProps {
  branch: Branch;
  terminals: number | null;
  /** Only the owner changes a branch. */
  canEdit: boolean;
  onBack: () => void;
  onEdit: () => void;
  onToggle: () => void;
}

const BUTTON = 'rounded-md border border-line px-4 py-2 text-sm text-ink-primary transition-colors hover:border-brand hover:bg-brand-light';

const BranchHeader: React.FC<BranchHeaderProps> = ({ branch: b, terminals, canEdit, onBack, onEdit, onToggle }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line bg-white p-6">
    <div className="min-w-0">
      <button type="button" onClick={onBack} className="mb-3 block text-sm font-medium text-ink-secondary hover:text-ink-primary hover:underline">
        ← All branches
      </button>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-ink-primary">{b.name}</h2>
        <ActiveBadge isActive={b.isActive} />
      </div>
      <p className="mt-1 text-sm text-ink-secondary">{b.address || 'No address yet'}</p>
      <p className="text-sm text-ink-muted">{b.contact}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Link to={`/terminals?branch=${b.id}`} className={BUTTON}>
        Terminals{terminals === null ? '' : ` (${terminals})`}
      </Link>
      {canEdit && <button type="button" className={BUTTON} onClick={onEdit}>Edit branch</button>}
      {canEdit && (
        <button
          type="button"
          className={`rounded-md px-4 py-2 text-sm text-white transition-colors hover:opacity-90 ${b.isActive ? 'bg-error' : 'bg-success'}`}
          onClick={onToggle}
        >
          {b.isActive ? 'Deactivate' : 'Reactivate'}
        </button>
      )}
    </div>
  </div>
);

export default BranchHeader;
