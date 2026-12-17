export type ViewMode = 'grid' | 'table';

export const parseViewMode = (v: string | null): ViewMode | null =>
  v === 'grid' || v === 'table' ? v : null;

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
}

const btn = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
  }`;

/** Grid / Table switch shared by Product Management and Global Inventory. */
export default function ViewModeToggle({ value, onChange }: ViewModeToggleProps) {
  return (
    <div role="group" aria-label="View as" className="inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
      <button type="button" aria-pressed={value === 'grid'} className={btn(value === 'grid')} onClick={() => onChange('grid')}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
        Grid
      </button>
      <button type="button" aria-pressed={value === 'table'} className={btn(value === 'table')} onClick={() => onChange('table')}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4 w-4">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
        Table
      </button>
    </div>
  );
}
