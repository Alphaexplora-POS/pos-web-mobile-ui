import type { Branch } from '../models/branchTypes';
import { ActiveBadge } from './Badges';

/** Only the active ones are counted. */
export interface BranchCounts {
  employees: number;
  /** Null while the terminals are loading or could not be loaded. */
  terminals: number | null;
}

interface BranchCardsProps {
  branches: Branch[];
  countsOf: (branchId: string) => BranchCounts;
  onOpen: (branchId: string) => void;
}

const count = (n: number, noun: string) => `${n} active ${noun}${n === 1 ? '' : 's'}`;

const BranchCards: React.FC<BranchCardsProps> = ({ branches, countsOf, onOpen }) => (
  <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {branches.map((b) => {
      const counts = countsOf(b.id);
      return (
        <li key={b.id}>
          <button
            type="button"
            onClick={() => onOpen(b.id)}
            className="flex h-full w-full flex-col rounded-lg border border-line bg-white p-5 text-left transition hover:border-brand hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span className="flex w-full items-start justify-between gap-3">
              <span className="min-w-0 break-words text-lg font-semibold text-ink-primary">{b.name}</span>
              <ActiveBadge isActive={b.isActive} />
            </span>
            <span className="mt-1 text-sm text-ink-secondary">{b.address || 'No address yet'}</span>
            <span className="mb-4 text-sm text-ink-muted">{b.contact}</span>
            <span className="mt-auto flex w-full flex-wrap gap-x-4 border-t border-line pt-3 text-sm text-ink-secondary">
              <span>{count(counts.employees, 'employee')}</span>
              {counts.terminals !== null && <span>{count(counts.terminals, 'terminal')}</span>}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

export default BranchCards;
