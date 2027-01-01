import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useResource } from '../../../shared/hooks/useResource';
import { useRole } from '../../../shared/hooks/useRole';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { downloadTextFile } from '../../../shared/utils/downloadFile';
import { notifyError, notifySuccess } from '../../../shared/utils/notify';
import { fetchEmployees } from '../../branches/models/branchesApi';
import { fetchTerminals } from '../models/terminalsApi';
import { EXPORT_MAX_ROWS, exportRangeError } from '../../transactions/models/transactionsCsv';
import { shiftsFileName, shiftsToCsv } from '../models/shiftsCsv';
import { fetchAllShifts } from '../models/shiftsApi';
import { NO_FILTERS, type DayFilters } from '../models/shiftTypes';
import { fetchReadingDays } from '../models/readingsApi';
import { TERMINALS_KEY } from './useDayActions';

const PAGE_SIZE = 20;

/** The Readings tab: a row per terminal and business day. */
export const useReadingDays = () => {
  const { isTenantWide } = useRole();
  // The branch and the terminal are in the address: the Terminals tab uses the same branch and links to one terminal.
  // So is a single shift, which the dashboard's alerts link to.
  const [params, setParams] = useSearchParams();
  const [others, setOthers] = useState<DayFilters>(NO_FILTERS);
  const filters: DayFilters = { ...others, shiftId: params.get('shift') ?? '', branchId: params.get('branch') ?? '', terminalId: params.get('terminal') ?? '' };
  const [isExporting, setIsExporting] = useState(false);

  const page = useServerPagination((p) => fetchReadingDays(filters, p, PAGE_SIZE), PAGE_SIZE, {
    fetchSize: PAGE_SIZE,
    deps: Object.values(filters),
    queryKey: [...TERMINALS_KEY, 'reading-days', ...Object.values(filters)],
    refetchInterval: 60_000, // days end while the page is open
    showPendingPage: true,
  });

  const branches = useResource('/identity/branches', fetchBranches).data ?? [];
  const employees = useResource('/identity/employees', fetchEmployees).data ?? [];
  const terminals = useQuery({ queryKey: [...TERMINALS_KEY, 'list', 'all'], queryFn: () => fetchTerminals(), staleTime: 60_000 }).data ?? [];
  const inBranch = (x: { branchId: string }) => !filters.branchId || x.branchId === filters.branchId;

  const exportCsv = async () => {
    const rangeError = exportRangeError({ range: 'custom', startDate: filters.dateFrom, endDate: filters.dateTo, branchId: filters.branchId });
    if (rangeError) return void notifyError(new Error(rangeError));
    setIsExporting(true);
    try {
      const shifts = await fetchAllShifts(filters, EXPORT_MAX_ROWS);
      if (shifts.length === 0) return void notifyError(new Error('There are no shifts to export.'));
      downloadTextFile(shiftsToCsv(shifts), shiftsFileName(filters, branches.find((b) => b.id === filters.branchId)?.name));
      notifySuccess(`Exported ${shifts.length.toLocaleString()} ${shifts.length === 1 ? 'shift' : 'shifts'}`);
    } catch (err) {
      notifyError(err);
    } finally {
      setIsExporting(false);
    }
  };

  const applyFilters = (next: DayFilters) => {
    setOthers(next);
    if (next.shiftId === filters.shiftId && next.branchId === filters.branchId && next.terminalId === filters.terminalId) return;
    setParams((old) => {
      const updated = new URLSearchParams(old);
      for (const [key, id] of [['shift', next.shiftId], ['branch', next.branchId], ['terminal', next.terminalId]]) {
        if (id) updated.set(key, id);
        else updated.delete(key);
      }
      return updated;
    }, { replace: true });
  };

  return {
    page,
    filters,
    isFiltered: Object.values(filters).some(Boolean),
    /** Another branch has other terminals and people, so those two filters start again. */
    setFilter: (patch: Partial<DayFilters>) =>
      applyFilters({ ...filters, shiftId: '', ...(patch.branchId === undefined ? {} : { terminalId: '', employeeId: '' }), ...patch }),
    clearFilters: () => applyFilters(NO_FILTERS),
    showBranch: isTenantWide,
    branches,
    // many branches have a "Counter 1", so the name alone does not tell which one
    terminals: terminals.filter(inBranch).map((t) => ({
      id: t.id,
      name: branches.length > 1 && !filters.branchId ? `${t.name}, ${branches.find((b) => b.id === t.branchId)?.name ?? ''}` : t.name,
    })),
    employees: employees.filter(inBranch),
    isExporting,
    exportCsv,
  };
};
