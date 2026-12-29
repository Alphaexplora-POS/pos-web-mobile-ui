import { apiRequest } from '../../../shared/models/apiClient';
import type { InvoiceDetails, InvoiceSettings, Terminal } from '../../terminals/models/terminalTypes';

/** Every change to a terminal is logged with a reason, and the owner can read it. */
export interface WithReason {
  reason: string;
}

/** An empty text clears an optional detail. */
export interface TerminalInput extends WithReason {
  name: string;
  /** The BIR details are left out for a business without BIR accreditation. */
  min?: string;
  ptuNumber?: string;
  /** "YYYY-MM-DD", or null for none. */
  ptuIssuedOn?: string | null;
  serialNumber?: string;
}

export interface OrSeriesInput extends WithReason {
  series: string;
  rangeStart: number;
  rangeEnd: number;
  /** Continue numbering from here instead of the first number of the range. */
  nextNumber?: number;
}

/** What is left out stays as it is. */
export type InvoiceDetailsInput = WithReason & { [K in keyof InvoiceDetails]?: string };

/** One-time code typed on the tablet. The server keeps only a hash, so it cannot be shown again. */
export interface PairingCode {
  terminalId: string;
  code: string;
  expiresAt: string;
}

/** A branch with what the super admin manages of it. */
export interface BusinessBranch extends Omit<InvoiceSettings, 'birAccredited'> {
  name: string;
  isActive: boolean;
}

export interface BusinessDetail {
  id: string;
  name: string;
  businessType: string;
  isActive: boolean;
  isClosed: boolean;
  /** Off: its slips are no invoices and leave out every BIR detail. */
  birAccredited: boolean;
  branches: BusinessBranch[];
}

interface RawBranch {
  id: string;
  name: string;
  isActive: boolean;
  orSeries: string | null;
  orRangeStart: number | null;
  orRangeEnd: number | null;
  orNextNumber: number | null;
  registeredName: string | null;
  tin: string | null;
  registeredAddress: string | null;
  invoiceFooter: string | null;
}

interface RawBusiness {
  id: string;
  name: string;
  businessType: string;
  isActive: boolean;
  birAccredited: boolean;
  deletedAt: string | null;
  branches?: RawBranch[];
}

const toBranch = (b: RawBranch): BusinessBranch => {
  const [start, end, next] = [b.orRangeStart, b.orRangeEnd, b.orNextNumber].map(Number);
  return {
    branchId: b.id,
    name: b.name,
    isActive: b.isActive,
    series: b.orSeries ? { series: b.orSeries, rangeStart: start, rangeEnd: end, nextNumber: next, remaining: Math.max(0, end - next + 1) } : null,
    details: { registeredName: b.registeredName, tin: b.tin, registeredAddress: b.registeredAddress, footer: b.invoiceFooter },
  };
};

export const fetchBusinessDetail = async (tenantId: string): Promise<BusinessDetail> => {
  const raw = await apiRequest<RawBusiness>(`/identity/tenants/${tenantId}`);
  return {
    id: raw.id,
    name: raw.name,
    businessType: raw.businessType,
    isActive: raw.isActive,
    isClosed: Boolean(raw.deletedAt),
    birAccredited: raw.birAccredited,
    branches: (raw.branches ?? []).map(toBranch).sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name)),
  };
};

const send = <T>(tenantId: string, path: string, method: 'POST' | 'PUT' | 'PATCH', body: WithReason): Promise<T> =>
  apiRequest<T>(`/identity/tenants/${tenantId}/${path}`, { method, body: JSON.stringify(body) });

/** Every terminal of the business, whatever its branch. */
export const fetchBusinessTerminals = (tenantId: string): Promise<Terminal[]> => apiRequest<Terminal[]>(`/identity/tenants/${tenantId}/terminals`);

export const registerTerminal = (tenantId: string, input: TerminalInput & { branchId: string }) =>
  send<Terminal>(tenantId, 'terminals', 'POST', input);

export const updateTerminal = (tenantId: string, id: string, patch: WithReason & Partial<TerminalInput> & { isActive?: boolean }) =>
  send<Terminal>(tenantId, `terminals/${id}`, 'PATCH', patch);

export const createPairingCode = (tenantId: string, id: string, reason: string) =>
  send<PairingCode>(tenantId, `terminals/${id}/pairing-code`, 'POST', { reason });

/** Signs the tablet out for good; it needs a new code to be used again. */
export const unpairTerminal = (tenantId: string, id: string, reason: string) => send<Terminal>(tenantId, `terminals/${id}/unpair`, 'POST', { reason });

/** Only for older terminals: gives up a terminal's own series. A branch without one takes over what is left of it. */
export const switchToBranchSeries = (tenantId: string, id: string, reason: string) =>
  send<Terminal>(tenantId, `terminals/${id}/use-branch`, 'POST', { reason });

export const saveBranchSeries = (tenantId: string, branchId: string, input: OrSeriesInput) =>
  send<unknown>(tenantId, `branches/${branchId}/or-series`, 'PUT', input);

export const saveInvoiceDetails = (tenantId: string, branchId: string, input: InvoiceDetailsInput) =>
  send<unknown>(tenantId, `branches/${branchId}/invoice-details`, 'PATCH', input);
