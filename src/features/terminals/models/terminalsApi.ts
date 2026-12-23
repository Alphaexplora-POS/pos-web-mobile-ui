import { apiRequest } from '../../../shared/models/apiClient';
import type {
  InvoiceDetailsInput,
  InvoiceSettings,
  OrSeriesInput,
  PairingCode,
  RegisterTerminalInput,
  ShiftReason,
  Terminal,
  TerminalPatch,
  TerminalStatus,
} from './terminalTypes';

/** The terminals of one branch, or of every branch the user may see. */
export const fetchTerminals = (branchId?: string): Promise<Terminal[]> =>
  apiRequest<Terminal[]>(`/identity/terminals${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`);

export const fetchTerminalStatus = async (branchId: string): Promise<TerminalStatus[]> => {
  const data = await apiRequest<{ terminals: TerminalStatus[] }>(
    `/identity/terminals/status?branchId=${encodeURIComponent(branchId)}`,
  );
  return data.terminals ?? [];
};

/** Callflow 1.1 */
export const registerTerminal = (input: RegisterTerminalInput): Promise<Terminal> =>
  apiRequest<Terminal>('/identity/terminals', { method: 'POST', body: JSON.stringify(input) });

export const updateTerminal = (
  id: string,
  patch: TerminalPatch,
): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });

export const createPairingCode = (id: string): Promise<PairingCode> =>
  apiRequest<PairingCode>(`/identity/terminals/${id}/pairing-code`, { method: 'POST' });

/** Signs the tablet out for good; it needs a new code to be used again. */
export const unpairTerminal = (id: string): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}/unpair`, { method: 'POST' });

export const fetchInvoiceSettings = (branchId: string): Promise<InvoiceSettings> =>
  apiRequest<InvoiceSettings>(`/identity/branches/${branchId}/invoice-settings`);

export const saveBranchSeries = (branchId: string, input: OrSeriesInput): Promise<unknown> =>
  apiRequest(`/identity/branches/${branchId}/or-series`, { method: 'PUT', body: JSON.stringify(input) });

export const saveInvoiceDetails = (branchId: string, input: InvoiceDetailsInput): Promise<unknown> =>
  apiRequest(`/identity/branches/${branchId}/invoice-details`, { method: 'PATCH', body: JSON.stringify(input) });

/** Gives up a terminal's own series. A branch without one takes over what is left of it. */
export const switchToBranchSeries = (id: string): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}/or-series/use-branch`, { method: 'POST' });

/** Callflow 1.2 */
export const saveOrSeries = (id: string, input: OrSeriesInput): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}/or-series`, { method: 'PUT', body: JSON.stringify(input) });

interface RawReason {
  id: string;
  label: string;
  isActive: boolean;
}

export const fetchShiftReasons = async (): Promise<ShiftReason[]> => {
  const data = await apiRequest<{ reasonCodes: RawReason[] }>('/reference/reason-codes?type=shift&limit=100&sortDirection=asc');
  return (data.reasonCodes ?? []).filter((r) => r.isActive).map((r) => ({ id: r.id, label: r.label }));
};

/** Callflow 3.7b: manager / owner force-closes a shift that was left open. No cash entry is made. */
export const forceCloseSession = (sessionId: string, reasonCodeId: string): Promise<unknown> =>
  apiRequest(`/identity/sessions/${sessionId}/force-close`, { method: 'PATCH', body: JSON.stringify({ reasonCodeId }) });
