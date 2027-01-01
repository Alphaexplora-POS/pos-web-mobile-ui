import LoadingButton from '../../../shared/components/LoadingButton';
import Select from '../../../shared/components/Select';
import type { DayFilters } from '../models/shiftTypes';
import type { useReadingDays } from '../viewModels/useReadingDays';

const dateInput = 'rounded-md border border-line bg-white px-3 py-1.5 text-sm text-ink-secondary focus:outline-none focus:border-brand';

const STATUS_OPTIONS: { value: DayFilters['status']; label: string }[] = [
  { value: '', label: 'All days' },
  { value: 'open', label: 'No Z-reading yet' },
  { value: 'done', label: 'With Z-reading' },
];

const named = (all: string, items: { id: string; name: string }[]) => [{ value: '', label: all }, ...items.map((i) => ({ value: i.id, label: i.name }))];

const ReadingFilterBar: React.FC<{ vm: ReturnType<typeof useReadingDays> }> = ({ vm }) => {
  const { filters: f, setFilter } = vm;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-4 text-sm text-ink-secondary">
      <label className="flex items-center gap-2">
        From
        <input type="date" className={dateInput} value={f.dateFrom} max={f.dateTo || undefined} onChange={(e) => setFilter({ dateFrom: e.target.value })} />
      </label>
      <label className="flex items-center gap-2">
        To
        <input type="date" className={dateInput} value={f.dateTo} min={f.dateFrom || undefined} onChange={(e) => setFilter({ dateTo: e.target.value })} />
      </label>
      {vm.showBranch && vm.branches.length > 1 && (
        <Select value={f.branchId} onChange={(branchId) => setFilter({ branchId })} options={named('All branches', vm.branches)} title="Filter by branch" className="w-48" />
      )}
      <Select value={f.terminalId} onChange={(terminalId) => setFilter({ terminalId })} options={named('All terminals', vm.terminals)} title="Filter by terminal" className="w-44" />
      <Select value={f.employeeId} onChange={(employeeId) => setFilter({ employeeId })} options={named('All cashiers', vm.employees)} title="Filter by cashier" className="w-48" />
      <Select value={f.status} onChange={(status) => setFilter({ status })} options={STATUS_OPTIONS} title="Filter by status" className="w-44" />
      {vm.isFiltered && (
        <button type="button" className="font-medium text-brand underline underline-offset-2 hover:text-brand-dark" onClick={vm.clearFilters}>
          Clear filters
        </button>
      )}
      <div className="ml-auto">
        <LoadingButton type="button" loading={vm.isExporting} loadingLabel="Exporting..." disabled={vm.page.totalCount === 0} onClick={() => void vm.exportCsv()}>
          Download CSV
        </LoadingButton>
      </div>
    </div>
  );
};

export default ReadingFilterBar;
