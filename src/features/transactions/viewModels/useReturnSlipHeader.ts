import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { useAuth } from '../../auth/hooks/useAuth';
import { fetchInvoiceSettings, fetchTerminals } from '../../terminals/models/terminalsApi';
import type { ReturnSlipHeader } from '../models/returnSlip';
import type { Refund } from '../models/transactionTypes';

/** The business details at the top of a return slip, the same as on the branch's invoices. */
export const useReturnSlipHeader = ({ branchId, terminalId }: Refund) => {
  const { session } = useAuth();
  const branches = useResource('/identity/branches', fetchBranches);
  const settings = useResource(`/identity/branches/${branchId}/invoice-settings`, () => fetchInvoiceSettings(branchId));
  const terminals = useResource(`/identity/terminals?branchId=${branchId}`, () => fetchTerminals(branchId));
  const queries = [branches, settings, terminals];

  const terminal = terminals.data?.find((t) => t.id === terminalId);
  const header: ReturnSlipHeader | null =
    branches.data && settings.data && terminals.data
      ? {
          business: settings.data.details.registeredName || session?.tenantName || '',
          branch: branches.data.find((b) => b.id === branchId)?.name ?? '',
          address: settings.data.details.registeredAddress,
          tin: settings.data.details.tin,
          terminal: terminal?.name ?? null,
          min: terminal?.min ?? null,
          serialNumber: terminal?.serialNumber ?? null,
          ptuNumber: terminal?.ptuNumber ?? null,
          ptuIssuedOn: terminal?.ptuIssuedOn ?? null,
          birAccredited: settings.data.birAccredited,
        }
      : null;

  return {
    header,
    error: header ? null : errorMessage(queries.find((q) => q.error)?.error),
    retry: () => queries.forEach((q) => q.error && void q.refetch()),
  };
};
