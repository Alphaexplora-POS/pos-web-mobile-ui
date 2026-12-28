import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../../auth/hooks/useAuth';
import { useRole } from '../../../shared/hooks/useRole';
import { useResource } from '../../../shared/hooks/useResource';
import { fetchBranches } from '../../../shared/models/branchesApi';
import {
  createPairingCode,
  fetchInvoiceSettings,
  fetchShiftReasons,
  fetchTerminals,
  fetchTerminalStatus,
  forceCloseSession,
  registerTerminal,
  saveBranchSeries,
  saveInvoiceDetails,
  saveOrSeries,
  switchToBranchSeries,
  unpairTerminal,
  updateTerminal,
} from '../models/terminalsApi';
import { reopenTerminalDay, runZReading, updateEndOfDaySettings } from '../models/readingsApi';
import type { EndOfDayPatch, ZReading } from '../models/readingTypes';
import type { InvoiceDetailsInput, OrSeriesInput, PairingCode, RegisterTerminalInput, Terminal, TerminalPatch, TerminalStatus } from '../models/terminalTypes';

/** Everything on the Terminals page sits under this key, so one refresh covers it. */
export const TERMINALS_KEY = ['terminals'] as const;

/** One row per terminal: its registration (callflows 1.x) plus what it is doing right now (3.7a). */
export interface TerminalRow {
  terminal: Terminal;
  status: TerminalStatus | null;
}

export const useTerminalsViewModel = () => {
  const { session } = useAuth();
  const { isTenantWide, isOwner } = useRole();
  const queryClient = useQueryClient();

  const branches = useResource('/identity/branches', fetchBranches);
  // A branch manager only ever sees their own branch; owners and area managers pick one. The pick is in
  // the address, so a branch page can link straight to its terminals.
  const [params, setParams] = useSearchParams();
  const picked = branches.data?.find((b) => b.id === params.get('branch')) ?? branches.data?.[0];
  const branchId = (isTenantWide ? picked?.id : session?.branchId) ?? '';

  // Set while the pairing dialog is open, so the page notices when a tablet uses the code.
  const [isPairing, setIsPairing] = useState(false);

  const terminals = useQuery({
    queryKey: [...TERMINALS_KEY, 'list', branchId],
    queryFn: () => fetchTerminals(branchId),
    enabled: branchId !== '',
    staleTime: 15_000,
    refetchInterval: isPairing ? 3_000 : false,
  });
  // Shift state changes while the page is open (a cashier signs in, a shift closes), so keep it fresh.
  const status = useQuery({
    queryKey: [...TERMINALS_KEY, 'status', branchId],
    queryFn: () => fetchTerminalStatus(branchId),
    enabled: branchId !== '',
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
    return (terminals.data ?? []).map((terminal) => ({ terminal, status: byId.get(terminal.id) ?? null }));
  }, [terminals.data, status.data]);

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

  const registerMutation = useMutation({ mutationFn: (input: RegisterTerminalInput) => registerTerminal(input) });
  const seriesMutation = useMutation({ mutationFn: (v: { id: string; input: OrSeriesInput }) => saveOrSeries(v.id, v.input) });
  const updateMutation = useMutation({
    mutationFn: (v: { id: string; patch: TerminalPatch }) => updateTerminal(v.id, v.patch),
  });
  const forceCloseMutation = useMutation({
    mutationFn: (v: { sessionId: string; reasonCodeId: string }) => forceCloseSession(v.sessionId, v.reasonCodeId),
  });

  const unpairMutation = useMutation({ mutationFn: unpairTerminal });

  /** The saved reading, or null when the server refused (the page is refreshed either way: the day may have moved on). */
  const runZ = async (terminalId: string, countedCash?: number): Promise<ZReading | null> => {
    try {
      return await runZReading(terminalId, countedCash);
    } catch {
      return null;
    } finally {
      void refresh();
    }
  };

  const requestPairingCode = async (id: string): Promise<PairingCode | null> => {
    try {
      return await createPairingCode(id);
    } catch {
      return null; // apiRequest already showed the error
    }
  };

  return {
    branches: branches.data ?? [],
    isTenantWide,
    isOwner,
    branchId,
    branchName: branches.data?.find((b) => b.id === branchId)?.name ?? '',
    businessName: session?.tenantName ?? '',
    userName: session ? `${session.firstName} ${session.lastName}`.trim() : '',
    setBranchId: (id: string) => setParams({ branch: id }, { replace: true }),
    rows,
    invoice: invoice.data ?? null,
    invoiceError: invoice.error,
    shiftReasons: reasons.data ?? [],
    isLoading: terminals.isLoading || (branchId === '' && branches.isLoading),
    error: terminals.error ?? status.error ?? branches.error,
    reload: refresh,
    busy:
      registerMutation.isPending || seriesMutation.isPending || updateMutation.isPending || forceCloseMutation.isPending || unpairMutation.isPending,
    register: (input: RegisterTerminalInput) => run(() => registerMutation.mutateAsync(input), 'Terminal registered'),
    saveSeries: (id: string, input: OrSeriesInput) =>
      run(() => seriesMutation.mutateAsync({ id, input }), 'Invoice series saved for this terminal'),
    saveBranchSeries: (input: OrSeriesInput) => run(() => saveBranchSeries(branchId, input), 'Invoice series saved. Tablets switch to it the next time they are online'),
    useBranchSeries: (id: string) => run(() => switchToBranchSeries(id), 'This terminal now uses the branch series'),
    saveInvoiceDetails: (input: InvoiceDetailsInput) => run(() => saveInvoiceDetails(branchId, input), 'Invoice details saved'),
    update: (id: string, patch: TerminalPatch) =>
      run(() => updateMutation.mutateAsync({ id, patch }), 'Terminal updated'),
    runZ,
    reopenDay: (id: string) => run(() => reopenTerminalDay(id), 'Selling reopened. The next shift can start on the tablet'),
    saveEndOfDay: (patch: EndOfDayPatch) => run(() => updateEndOfDaySettings(branchId, patch), 'End-of-day settings saved'),
    setIsPairing,
    requestPairingCode,
    unpair: (id: string) => run(() => unpairMutation.mutateAsync(id), 'Tablet unpaired'),
    forceClose: (sessionId: string, reasonCodeId: string) =>
      run(() => forceCloseMutation.mutateAsync({ sessionId, reasonCodeId }), 'Shift force-closed'),
  };
};
