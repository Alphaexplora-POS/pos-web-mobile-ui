import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../../auth/hooks/useAuth';
import { useRole } from '../../../shared/hooks/useRole';
import { useResource } from '../../../shared/hooks/useResource';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { fetchInvoiceSettings, fetchShiftReasons, fetchTerminals, fetchTerminalStatus, forceCloseSession } from '../models/terminalsApi';
import { reopenTerminalDay, runZReading, updateEndOfDaySettings } from '../models/readingsApi';
import type { EndOfDayPatch, ZReading } from '../models/readingTypes';
import type { Terminal, TerminalStatus } from '../models/terminalTypes';

/** Everything on the Terminals page sits under this key, so one refresh covers it. */
export const TERMINALS_KEY = ['terminals'] as const;

/** One row per terminal: its registration (callflows 1.x) plus what it is doing right now (3.7a). */
export interface TerminalRow {
  terminal: Terminal;
  status: TerminalStatus | null;
  branchName: string;
}

export const useTerminalsViewModel = () => {
  const { session } = useAuth();
  const { isTenantWide, isOwner } = useRole();
  const queryClient = useQueryClient();

  const branches = useResource('/identity/branches', fetchBranches);
  // Owners and area managers see every branch until they pick one ('' = all); the pick is in the address, so a branch
  // page can link straight to its terminals. With one branch, and for a branch manager, there is nothing to pick.
  const [params, setParams] = useSearchParams();
  const hasBranches = isTenantWide && (branches.data?.length ?? 0) > 1;
  const picked = branches.data?.find((b) => b.id === params.get('branch'));
  const only = isTenantWide ? branches.data?.[0]?.id : session?.branchId;
  const branchId = (hasBranches ? picked?.id : only) ?? '';

  const terminals = useQuery({
    queryKey: [...TERMINALS_KEY, 'list', 'all'],
    queryFn: () => fetchTerminals(),
    staleTime: 15_000,
  });
  // Shift state changes while the page is open (a cashier signs in, a shift closes), so keep it fresh.
  const status = useQuery({
    queryKey: [...TERMINALS_KEY, 'status'],
    queryFn: fetchTerminalStatus,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
  const invoice = useQuery({
    queryKey: [...TERMINALS_KEY, 'invoice', branchId],
    queryFn: () => fetchInvoiceSettings(branchId),
    enabled: branchId !== '',
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
  const reasons = useQuery({ queryKey: [...TERMINALS_KEY, 'shift-reasons'], queryFn: fetchShiftReasons, staleTime: 5 * 60_000 });

  const rows: TerminalRow[] = useMemo(() => {
    const byId = new Map((status.data ?? []).map((s) => [s.terminalId, s]));
    const names = new Map((branches.data ?? []).map((b) => [b.id, b.name]));
    return (terminals.data ?? [])
      .filter((t) => !branchId || t.branchId === branchId)
      .map((terminal) => ({ terminal, status: byId.get(terminal.id) ?? null, branchName: names.get(terminal.branchId) ?? '' }))
      .sort((a, b) => a.branchName.localeCompare(b.branchName) || a.terminal.name.localeCompare(b.terminal.name, undefined, { numeric: true }));
  }, [terminals.data, status.data, branches.data, branchId]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: TERMINALS_KEY });

  // apiRequest already toasts API errors for non-GET calls; these return false so the View keeps its dialog open.
  const run = async (work: () => Promise<unknown>, done: string): Promise<boolean> => {
    try {
      await work();
      toast.success(done);
      await refresh();
      return true;
    } catch {
      return false;
    }
  };

  /** The saved reading, or null when the server refused (the page is refreshed either way: the day may have moved on). */
  const runZ = async (terminalId: string, count?: Parameters<typeof runZReading>[1]): Promise<ZReading | null> => {
    try {
      return await runZReading(terminalId, count);
    } catch {
      return null;
    } finally {
      void refresh();
    }
  };

  return {
    branches: branches.data ?? [],
    hasBranches,
    isTenantWide,
    isOwner,
    branchId,
    branchName: branches.data?.find((b) => b.id === branchId)?.name ?? '',
    businessName: session?.tenantName ?? '',
    userName: session ? `${session.firstName} ${session.lastName}`.trim() : '',
    setBranchId: (id: string) => setParams(id ? { branch: id } : {}, { replace: true }),
    /** The Shift Logs tab with only this terminal's shifts; Back returns to the list. */
    openShifts: (terminalId: string) =>
      setParams({ ...(params.has('branch') ? { branch: branchId } : {}), section: 'shifts', terminal: terminalId }),
    rows,
    invoice: invoice.data ?? null,
    invoiceError: invoice.error,
    shiftReasons: reasons.data ?? [],
    isLoading: terminals.isLoading || branches.isLoading,
    error: terminals.error ?? status.error ?? branches.error,
    reload: refresh,
    runZ,
    reopenDay: (id: string) => run(() => reopenTerminalDay(id), 'Selling reopened. The next shift can start on the tablet'),
    saveEndOfDay: (patch: EndOfDayPatch) => run(() => updateEndOfDaySettings(branchId, patch), 'End-of-day settings saved'),
    forceClose: (sessionId: string, reasonCodeId: string) => run(() => forceCloseSession(sessionId, reasonCodeId), 'Shift force-closed'),
  };
};
