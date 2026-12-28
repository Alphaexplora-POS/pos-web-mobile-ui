import { apiRequest } from '../../../shared/models/apiClient';
import { toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';
import { formatBusinessDate, formatManilaTime } from './readingFormat';

type Values = Record<string, unknown>;

/** One change to a terminal, or to the series and invoice details of its branch. */
export interface TerminalChange {
  id: string;
  action: string;
  at: string;
  byName: string | null;
  byRole: string | null;
  reason: string | null;
  before: Values | null;
  after: Values | null;
}

export const CHANGES_PAGE_SIZE = 10;

/** `tenantId` is for the super admin, who works outside any business. */
export const fetchTerminalChanges = async (terminalId: string, page: number, tenantId?: string): Promise<ServerPage<TerminalChange>> => {
  const prefix = tenantId ? `/identity/tenants/${tenantId}` : '/identity';
  return toServerPage<TerminalChange>(
    await apiRequest<unknown>(`${prefix}/terminals/${terminalId}/changes?page=${page}&limit=${CHANGES_PAGE_SIZE}`),
    'changes',
  );
};

const ACTIONS: Record<string, string> = {
  'terminal.create': 'Registered the terminal',
  'terminal.update': 'Changed the terminal details',
  'terminal.pairing_code': 'Made a pairing code',
  'terminal.paired': 'Paired a tablet',
  'terminal.unpaired': 'Unpaired the tablet',
  'terminal.or_series': 'Set its own invoice series',
  'terminal.use_branch_series': 'Switched it to the branch invoice series',
  'terminal.day_reopened': 'Reopened the day',
  'terminal.z_reading': 'Ran the Z-reading',
  'branch.or_series': 'Set the invoice series of the branch',
  'branch.invoice_details': 'Changed the invoice details of the branch',
  'branch.end_of_day_settings': 'Changed the end-of-day settings of the branch',
};

/** A logged action in plain words, or null when it is not about terminals. */
export const terminalActionText = (action: string): string | null => ACTIONS[action] ?? null;

const FIELDS: Record<string, string> = {
  name: 'Name',
  min: 'MIN',
  ptuNumber: 'Permit to Use no.',
  ptuIssuedOn: 'Permit issued on',
  serialNumber: 'Serial number',
  isActive: 'Active',
  deviceId: 'Tablet ID',
  isPaired: 'Tablet paired',
  pairedAt: 'Paired on',
  pairedByName: 'Paired by',
  expiresAt: 'Code expires',
  series: 'Series',
  orSeries: 'Series',
  rangeStart: 'First number',
  orRangeStart: 'First number',
  rangeEnd: 'Last number',
  orRangeEnd: 'Last number',
  nextNumber: 'Next number',
  next: 'Next number',
  orNextNumber: 'Next number',
  registeredName: 'Registered name',
  tin: 'TIN',
  registeredAddress: 'Registered address',
  footer: 'Lines at the bottom',
};

/** "someNewField" -> "Some new field", so a field added later is still readable. */
const fieldLabel = (key: string): string => {
  const words = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
  return FIELDS[key] ?? words.charAt(0).toUpperCase() + words.slice(1);
};

const valueText = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return 'none';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return formatBusinessDate(text);
  return /^\d{4}-\d{2}-\d{2}T/.test(text) ? formatManilaTime(text) : text;
};

/** Ids and leftovers of old log rows. They say nothing to a reader. */
const HIDDEN = ['id', 'branchId', 'tenantId', 'movedFromTerminalId', 'replacedTablet', 'remaining'];

export interface FieldChange {
  label: string;
  from: string;
  to: string;
}

/** Only what is different. */
export const changedFields = ({ before, after }: TerminalChange): FieldChange[] => {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter((k) => !HIDDEN.includes(k));
  return keys
    .map((k) => ({ label: fieldLabel(k), from: valueText(before?.[k]), to: valueText(after?.[k]) }))
    .filter(({ from, to }) => from !== to);
};
