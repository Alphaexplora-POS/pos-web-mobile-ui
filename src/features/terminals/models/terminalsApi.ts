import { apiRequest } from '../../../shared/models/apiClient';
import type { InvoiceSettings, ShiftReason, Terminal, TerminalStatus } from './terminalTypes';

// Reading only. Registering, pairing and invoice numbers belong to the super admin (superadmin/models/terminalAdminApi).

/** The terminals of one branch, or of every branch the user may see. */
export const fetchTerminals = (branchId?: string): Promise<Terminal[]> =>
  apiRequest<Terminal[]>(`/identity/terminals${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`);

export const fetchTerminalStatus = async (branchId: string): Promise<TerminalStatus[]> => {
  const data = await apiRequest<{ terminals: TerminalStatus[] }>(
    `/identity/terminals/status?branchId=${encodeURIComponent(branchId)}`,
  );
  return data.terminals ?? [];
};

export const fetchInvoiceSettings = (branchId: string): Promise<InvoiceSettings> =>
  apiRequest<InvoiceSettings>(`/identity/branches/${branchId}/invoice-settings`);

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
