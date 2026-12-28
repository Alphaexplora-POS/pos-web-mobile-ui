import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useResource } from '../../../shared/hooks/useResource';
import { useRole } from '../../../shared/hooks/useRole';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { downloadTextFile } from '../../../shared/utils/downloadFile';
import { notifyError, notifySuccess } from '../../../shared/utils/notify';
import { fetchEmployees } from '../../branches/models/branchesApi';
import { fetchTerminals } from '../../terminals/models/terminalsApi';
import { TERMINALS_KEY } from '../../terminals/viewModels/useTerminalsViewModel';
import { EXPORT_MAX_ROWS, exportRangeError } from '../../transactions/models/transactionsCsv';
import { shiftsFileName, shiftsToCsv } from '../models/shiftsCsv';
import { fetchAllShifts, fetchCashMovements, fetchShiftsPage } from '../models/shiftsApi';
import { NO_FILTERS, type ShiftFilters } from '../models/shiftTypes';

const PAGE_SIZE = 20;

export const useShiftLogs = () => {
  const { isTenantWide } = useRole();
  const [filters, setFilters] = useState<ShiftFilters>(NO_FILTERS);
  const [isExporting, setIsExporting] = useState(false);

  const page = useServerPagination((p) => fetchShiftsPage(filters, p, PAGE_SIZE), PAGE_SIZE, {
    fetchSize: PAGE_SIZE,
    deps: Object.values(filters),
    queryKey: ['shift-logs', ...Object.values(filters)],
    refetchInterval: 60_000, // open shifts close while the page is open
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

  return {
    page,
    filters,
    isFiltered: Object.values(filters).some(Boolean),
    /** Another branch has other terminals and people, so those two filters start again. */
    setFilter: (patch: Partial<ShiftFilters>) =>
      setFilters((old) => ({ ...old, ...(patch.branchId === undefined ? {} : { terminalId: '', employeeId: '' }), ...patch })),
    clearFilters: () => setFilters(NO_FILTERS),
    showBranch: isTenantWide,
    branches,
    terminals: terminals.filter(inBranch),
    employees: employees.filter(inBranch),
    isExporting,
    exportCsv,
  };
};

export const useCashMovements = (shiftId: string) =>
  useQuery({ queryKey: ['shift-logs', 'movements', shiftId], queryFn: () => fetchCashMovements(shiftId), staleTime: 30_000 });
