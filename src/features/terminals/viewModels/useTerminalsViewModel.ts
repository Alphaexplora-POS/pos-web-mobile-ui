import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../../auth/hooks/useAuth';
import { useRole } from '../../../shared/hooks/useRole';
import { useResource } from '../../../shared/hooks/useResource';
import { fetchBranches } from '../../../shared/models/branchesApi';
import {
  fetchShiftReasons,
  fetchTerminals,
  fetchTerminalStatus,
  forceCloseSession,
  registerTerminal,
  saveOrSeries,
  updateTerminal,
} from '../models/terminalsApi';
import type { OrSeriesInput, RegisterTerminalInput, Terminal, TerminalStatus } from '../models/terminalTypes';

const KEY = ['terminals'] as const;

/** One row per terminal: its registration (callflows 1.x) plus what it is doing right now (3.7a). */
export interface TerminalRow {
  terminal: Terminal;
  status: TerminalStatus | null;
}

export const useTerminalsViewModel = () => {
  const { session } = useAuth();
  const { isTenantWide } = useRole();
  const queryClient = useQueryClient();

  const branches = useResource('/identity/branches', fetchBranches);
  // A branch manager only ever sees their own branch; owners and area managers pick one.
  const [pickedBranchId, setPickedBranchId] = useState<string>('');
  const branchId = isTenantWide ? pickedBranchId : (session?.branchId ?? '');

  useEffect(() => {
    if (isTenantWide && !pickedBranchId && branches.data?.length) setPickedBranchId(branches.data[0].id);
  }, [isTenantWide, pickedBranchId, branches.data]);

  const terminals = useQuery({
    queryKey: [...KEY, 'list', branchId],
    queryFn: () => fetchTerminals(branchId),
    enabled: branchId !== '',
    staleTime: 15_000,
  });
  // Shift state changes while the page is open (a cashier signs in, a shift closes), so keep it fresh.
  const status = useQuery({
    queryKey: [...KEY, 'status', branchId],
    queryFn: () => fetchTerminalStatus(branchId),
    enabled: branchId !== '',
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
  const reasons = useQuery({ queryKey: [...KEY, 'shift-reasons'], queryFn: fetchShiftReasons, staleTime: 5 * 60_000 });

  const rows: TerminalRow[] = useMemo(() => {
    const byId = new Map((status.data ?? []).map((s) => [s.terminalId, s]));
    return (terminals.data ?? []).map((terminal) => ({ terminal, status: byId.get(terminal.id) ?? null }));
  }, [terminals.data, status.data]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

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
    mutationFn: (v: { id: string; patch: { name?: string; min?: string; isActive?: boolean } }) => updateTerminal(v.id, v.patch),
  });
  const forceCloseMutation = useMutation({
    mutationFn: (v: { sessionId: string; reasonCodeId: string }) => forceCloseSession(v.sessionId, v.reasonCodeId),
  });

  return {
    branches: branches.data ?? [],
    isTenantWide,
    branchId,
    setBranchId: setPickedBranchId,
    rows,
    shiftReasons: reasons.data ?? [],
    isLoading: terminals.isLoading || (branchId === '' && branches.isLoading),
    error: terminals.error ?? status.error ?? branches.error,
    reload: refresh,
    busy:
      registerMutation.isPending || seriesMutation.isPending || updateMutation.isPending || forceCloseMutation.isPending,
    register: (input: RegisterTerminalInput) => run(() => registerMutation.mutateAsync(input), 'Terminal registered'),
    saveSeries: (id: string, input: OrSeriesInput) =>
      run(() => seriesMutation.mutateAsync({ id, input }), 'OR series saved. The terminal is active on the new range'),
    update: (id: string, patch: { name?: string; min?: string; isActive?: boolean }) =>
      run(() => updateMutation.mutateAsync({ id, patch }), 'Terminal updated'),
    forceClose: (sessionId: string, reasonCodeId: string) =>
      run(() => forceCloseMutation.mutateAsync({ sessionId, reasonCodeId }), 'Shift force-closed'),
  };
};
