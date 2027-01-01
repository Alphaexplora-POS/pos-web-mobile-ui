import { formatCurrency } from '../../../shared/utils/formatCurrency';
import type { OpeningCheck } from './readingTypes';

const ZONE = 'Asia/Manila';

/** "2026-12-22" -> "Dec 22, 2026". A business date has no time zone, so it is never shifted. */
export const formatBusinessDate = (date: string | null | undefined): string => {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString('en-PH', { timeZone: 'UTC', dateStyle: 'medium' });
};

/** A moment in Manila time, wherever the back office is opened. */
export const formatManilaTime = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-PH', { timeZone: ZONE, dateStyle: 'medium', timeStyle: 'short' });
};

/** "05:00" -> "5:00 AM" */
export const formatCutoff = (time: string): string => {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const formatMoney = (amount: number | null | undefined): string => (amount === null || amount === undefined ? '-' : formatCurrency(amount));

export const overShortLabel = (variance: number | null): 'Not counted' | 'Balanced' | 'Short' | 'Over' => {
  if (variance === null) return 'Not counted';
  if (Math.abs(variance) < 0.005) return 'Balanced';
  return variance < 0 ? 'Short' : 'Over';
};

/** Only worth showing when the drawer was opened with another amount than the last shift left. */
export const openingIsOff = (check: OpeningCheck | null | undefined): check is OpeningCheck => !!check && overShortLabel(check.variance) !== 'Balanced';

/** Old readings kept a total of net sales, and it is never rewritten. So that total says it is net. */
export const sinceOpeningTitle = ({ accumulatedBasis }: { accumulatedBasis: 'gross' | 'net' }): string =>
  accumulatedBasis === 'gross' ? 'Total since opening' : 'Total since opening (net)';

const minutesText = (minutes: number): string => {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h > 0 && `${h} hr`, m > 0 && `${m} min`].filter(Boolean).join(' ');
};

/** "32 min late", "1 hr 5 min early", "on time", or nothing when there are no opening hours. */
export const lateText = (minutes: number | null | undefined): string => {
  if (minutes === null || minutes === undefined) return '';
  if (minutes === 0) return 'on time';
  return `${minutesText(Math.abs(minutes))} ${minutes > 0 ? 'late' : 'early'}`;
};
