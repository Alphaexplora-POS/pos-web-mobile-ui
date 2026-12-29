import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { errorMessage } from '../../../shared/hooks/useResource';
import {
  createPairingCode,
  fetchBusinessDetail,
  fetchBusinessTerminals,
  registerTerminal,
  saveBranchSeries,
  saveInvoiceDetails,
  switchToBranchSeries,
  unpairTerminal,
  updateTerminal,
  type InvoiceDetailsInput,
  type OrSeriesInput,
  type PairingCode,
  type TerminalInput,
} from '../models/terminalAdminApi';
import { setBirAccreditation } from '../models/businessesApi';
import { BUSINESS_KEY, useSuperAdminAction } from './useSuperAdminAction';

/** One business and its terminals, for the super admin who sets them up. */
export const useBusinessTerminals = (tenantId: string) => {
  const [params, setParams] = useSearchParams();
  const { run } = useSuperAdminAction();
  // Set while the pairing dialog is open, so the page notices when a tablet uses the code.
  const [isPairing, setIsPairing] = useState(false);

  const business = useQuery({
    queryKey: [BUSINESS_KEY, tenantId, 'detail'],
    queryFn: () => fetchBusinessDetail(tenantId),
    staleTime: 15_000,
  });
  const terminals = useQuery({
    queryKey: [BUSINESS_KEY, tenantId, 'terminals'],
    queryFn: () => fetchBusinessTerminals(tenantId),
    staleTime: 15_000,
    refetchInterval: isPairing ? 3_000 : false,
  });

  const branches = business.data?.branches ?? [];
  const branch = branches.find((b) => b.branchId === params.get('branch')) ?? branches[0] ?? null;
  const branchId = branch?.branchId ?? '';
  const change = (work: () => Promise<unknown>, done: string) => run(tenantId, async () => void (await work()), done);

  const requestPairingCode = async (id: string, reason: string): Promise<PairingCode | null> => {
    let code: PairingCode | null = null;
    await change(async () => {
      code = await createPairingCode(tenantId, id, reason);
    }, 'Pairing code made');
    return code;
  };

  return {
    business: business.data ?? null,
    branch,
    setBranchId: (id: string) => setParams({ business: tenantId, branch: id }, { replace: true }),
    terminals: (terminals.data ?? []).filter((t) => t.branchId === branchId),
    isLoading: business.isPending || terminals.isPending,
    error: errorMessage(business.error ?? terminals.error),
    reload: () => {
      void business.refetch();
      void terminals.refetch();
    },
    setIsPairing,
    requestPairingCode,
    register: (input: TerminalInput) => change(() => registerTerminal(tenantId, { ...input, branchId }), 'Terminal registered'),
    update: (id: string, input: TerminalInput) => change(() => updateTerminal(tenantId, id, input), 'Terminal updated'),
    setActive: (id: string, isActive: boolean, reason: string) =>
      change(() => updateTerminal(tenantId, id, { isActive, reason }), isActive ? 'Terminal activated' : 'Terminal deactivated'),
    unpair: (id: string, reason: string) => change(() => unpairTerminal(tenantId, id, reason), 'Tablet unpaired'),
    useBranchSeries: (id: string, reason: string) => change(() => switchToBranchSeries(tenantId, id, reason), 'This terminal now uses the branch series'),
    saveBranchSeries: (input: OrSeriesInput) => change(() => saveBranchSeries(tenantId, branchId, input), 'Invoice series saved for the branch'),
    setBir: (on: boolean) => change(() => setBirAccreditation(tenantId, on), on ? 'BIR accreditation is on' : 'BIR accreditation is off'),
    saveInvoiceDetails: (input: InvoiceDetailsInput) => change(() => saveInvoiceDetails(tenantId, branchId, input), 'Invoice details saved'),
  };
};
