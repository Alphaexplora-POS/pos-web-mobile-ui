import { apiRequest } from '../../../shared/models/apiClient';
import type { OrSeriesInput, PairingCode, RegisterTerminalInput, ShiftReason, Terminal, TerminalStatus } from './terminalTypes';

export const fetchTerminals = (branchId: string): Promise<Terminal[]> =>
  apiRequest<Terminal[]>(`/identity/terminals?branchId=${encodeURIComponent(branchId)}`);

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
  patch: { name?: string; min?: string; isActive?: boolean },
): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });

export const createPairingCode = (id: string): Promise<PairingCode> =>
  apiRequest<PairingCode>(`/identity/terminals/${id}/pairing-code`, { method: 'POST' });

/** Signs the tablet out for good; it needs a new code to be used again. */
export const unpairTerminal = (id: string): Promise<Terminal> =>
  apiRequest<Terminal>(`/identity/terminals/${id}/unpair`, { method: 'POST' });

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
