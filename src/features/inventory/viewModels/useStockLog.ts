import { useState } from 'react';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { downloadTextFile } from '../../../shared/utils/downloadFile';
import { notifyError, notifySuccess } from '../../../shared/utils/notify';
import { EXPORT_MAX_ROWS, exportRangeError } from '../../transactions/models/transactionsCsv';
import { fetchAllAuditLogs, fetchInventoryAuditLogsPage } from '../models/inventoryApi';
import type { AuditLogType, InventoryFilters } from '../models/inventoryTypes';
import { stockLogFileName, stockLogToCsv } from '../models/stockLogCsv';

export const LOG_TYPES: { value: AuditLogType; label: string; empty: string }[] = [
  { value: 'manual', label: 'Manual changes', empty: 'No manual stock changes yet' },
  { value: 'sales', label: 'Sales and refunds', empty: 'No stock changes from sales yet' },
  { value: 'all', label: 'All', empty: 'No stock changes yet' },
];

const manilaToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' });

/** The stock log of one branch or ('') all of them, by days, with a file of everything on screen. */
export const useStockLog = (branchId: string, branchName?: string) => {
  const [type, setType] = useUrlSection<AuditLogType>('log', 'manual', (v) => LOG_TYPES.find((t) => t.value === v)?.value ?? null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState(false);
  const [tableHeight, setTableHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);
  const pageSize = useResponsivePageSize(tableHeight, rowHeight);

  const dateError = dateFrom && dateTo && dateFrom > dateTo ? 'The first day must be before the last day.' : null;
  const filters: InventoryFilters = {
    type,
    branchId: branchId || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };
  const page = useServerPagination(
    async (n) => (dateError ? { items: [], total: 0 } : fetchInventoryAuditLogsPage(n, filters, pageSize)),
    pageSize,
    {
      fetchSize: pageSize,
      deps: [branchId, type, dateFrom, dateTo, pageSize],
      queryKey: ['inventory-audit', branchId, type, dateFrom, dateTo, String(pageSize)],
      refetchInterval: 90_000,
    },
  );

  const download = async () => {
    const lastDay = dateTo || manilaToday();
    const problem = !dateFrom
      ? 'Choose the first day. One file holds up to 2 months.'
      : dateFrom > lastDay
        ? 'The first day must be before the last day.'
        : exportRangeError({ range: 'custom', startDate: dateFrom, endDate: lastDay, branchId });
    if (problem) return void notifyError(new Error(problem));
    setExporting(true);
    try {
      const logs = await fetchAllAuditLogs({ ...filters, dateTo: lastDay }, EXPORT_MAX_ROWS);
      if (logs.length === 0) return void notifyError(new Error('No stock changes in these days'));
      downloadTextFile(stockLogToCsv(logs), stockLogFileName(type, dateFrom, lastDay, branchName));
      notifySuccess(`Downloaded ${logs.length.toLocaleString()} stock change${logs.length === 1 ? '' : 's'}`);
    } catch (err) {
      notifyError(err, 'Download failed');
    } finally {
      setExporting(false);
    }
  };

  return {
    type, setType,
    dateFrom, setDateFrom, dateTo, setDateTo, dateError,
    page, pageSize, setTableHeight, setRowHeight,
    exporting, download,
  };
};
