/** Same format the server prints on an invoice: the series followed by the number padded to 8 digits. */
export const formatOrNumber = (series: string, n: number): string => `${series}${String(n).padStart(8, '0')}`;

/** Numbers print with 8 digits. */
export const MAX_INVOICE_NUMBER = 99_999_999;

/** "TEST-A" and "test-a" are the same series, as on the server. */
export const sameSeries = (a: string, b: string): boolean => a.trim().toUpperCase() === b.trim().toUpperCase();

export interface OrPreview {
  first: string;
  next: string;
  last: string;
  count: number;
}

/** What a range will look like on invoices, or null while the form is incomplete or invalid. */
export const previewOrRange = (series: string, start: number | null, end: number | null, next: number | null): OrPreview | null => {
  if (!/^[A-Za-z0-9-]{1,20}$/.test(series.trim())) return null;
  if (!start || !end || start < 1 || end < start || end > MAX_INVOICE_NUMBER) return null;
  const nextNumber = next ?? start;
  if (nextNumber < start || nextNumber > end) return null;
  return {
    first: formatOrNumber(series.trim(), start),
    next: formatOrNumber(series.trim(), nextNumber),
    last: formatOrNumber(series.trim(), end),
    count: end - nextNumber + 1,
  };
};
