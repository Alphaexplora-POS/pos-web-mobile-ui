import { formatCurrency } from '../../../shared/utils/formatCurrency';
import type {
  CashAlertRow,
  DateRange,
  DiscountTypeRow,
  Kpis,
  LowStockRow,
  RangePreset,
  RefundApprovalRow,
  TrendDay,
} from './reportTypes';

// Pure helpers: no React, no network.

/** The calendar date in Manila, YYYY-MM-DD. No business day is later; which one it is now, only the server knows. */
export const manilaToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;

/** "2026-12-27" -> "Dec 27". A business day has no time zone, so it is never shifted. */
export const shortDay = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-PH', { timeZone: 'UTC', month: 'short', day: 'numeric' });

export const MAX_RANGE_DAYS = 366;

/** Why a custom range can't be used, or null when it can. */
export const rangeError = (r: DateRange, today: string): string | null => {
  if (!r.from || !r.to) return 'Pick both dates.';
  if (r.from > r.to) return 'The start date is after the end date.';
  if (r.to > today) return 'The end date is in the future.';
  if (daysBetween(r.from, r.to) > MAX_RANGE_DAYS) return `Pick at most ${MAX_RANGE_DAYS} days.`;
  return null;
};

export const PRESET_LABELS: Record<RangePreset, string> = {
  today: 'Today',
  month: 'This month',
  '14d': 'Last 14 days',
  custom: 'Custom range',
};

export const rangeLabel = (preset: RangePreset, r: DateRange): string =>
  preset === 'custom' ? `${r.from} to ${r.to}` : PRESET_LABELS[preset];

/** Compare against an equally long period before, so the label says so instead of "last month". */
export const comparisonLabel = (preset: RangePreset): string => (preset === 'today' ? 'yesterday' : 'previous period');

const SC_PWD_TYPES = new Set(['SENIOR_CITIZEN', 'SENIOR', 'PWD']);

export interface DiscountMix {
  total: number;
  scPwd: number;
  other: number;
  /** Shares of the total, 0-100. */
  scPwdPct: number;
  otherPct: number;
  rows: { key: string; label: string; count: number; amount: number; barPct: number }[];
}

const DISCOUNT_LABELS: Record<string, string> = {
  SENIOR_CITIZEN: 'Senior Citizen',
  SENIOR: 'Senior Citizen',
  STUDENT: 'Student',
  PWD: 'PWD',
  PROMOTION: 'Promotions',
  MANUAL: 'Manual discounts',
};

const titleCase = (s: string): string => s.toLowerCase().replace(/(^|[\s_])(\w)/g, (_, a, b) => `${a ? ' ' : ''}${b.toUpperCase()}`);

export const discountMix = (rows: DiscountTypeRow[]): DiscountMix => {
  const total = rows.reduce((s, r) => s + r.discount_amount, 0);
  const scPwd = rows.filter((r) => SC_PWD_TYPES.has(r.discount_type.toUpperCase())).reduce((s, r) => s + r.discount_amount, 0);
  const top = Math.max(0, ...rows.map((r) => r.discount_amount));
  return {
    total,
    scPwd,
    other: total - scPwd,
    scPwdPct: total > 0 ? (scPwd / total) * 100 : 0,
    otherPct: total > 0 ? ((total - scPwd) / total) * 100 : 0,
    rows: rows.map((r) => ({
      key: r.discount_type,
      label: DISCOUNT_LABELS[r.discount_type.toUpperCase()] ?? titleCase(r.discount_type),
      count: r.discount_count,
      amount: r.discount_amount,
      barPct: top > 0 ? (r.discount_amount / top) * 100 : 0,
    })),
  };
};

export const refundRatePct = (k: Kpis): number | null => (k.total_transactions > 0 ? (k.refund_count / k.total_transactions) * 100 : null);

export const discountPctOfGross = (k: Kpis): number | null => (k.gross_sales > 0 ? (k.total_discounts / k.gross_sales) * 100 : null);

/** Margin on revenue and cost that are both before discounts, or null when no cost is known. */
export const productMarginPct = (revenue: number, cost: number): number | null =>
  revenue > 0 && cost > 0 ? ((revenue - cost) / revenue) * 100 : null;

export interface TrendBar {
  day: string;
  net: number;
  /** Bar height, 0-100 of the best day. */
  heightPct: number;
  isLast: boolean;
}

export interface TrendView {
  bars: TrendBar[];
}

export const trendView = (days: TrendDay[]): TrendView => {
  const top = Math.max(0, ...days.map((d) => d.net_sales));
  return {
    bars: days.map((d, i) => ({
      day: d.day,
      net: d.net_sales,
      heightPct: top > 0 ? Math.max(0, (d.net_sales / top) * 100) : 0,
      isLast: i === days.length - 1,
    })),
  };
};

export interface AlertItem {
  key: string;
  tone: 'warning' | 'info';
  title: string;
  detail: string;
  to: string;
}

/** One alert per problem: a shift can start with the wrong cash and also end over by a deposit. */
const cashAlertItems = (s: CashAlertRow): AlertItem[] => {
  const where = [s.cashier ?? 'Unknown cashier', s.terminal_name, s.branch_name].join(', ');
  const to = `/terminals?section=readings&shift=${s.shift_id}`;
  return [
    ...(s.opening
      ? [{
          key: `opening-${s.shift_id}`, tone: 'warning' as const, to,
          title: `Opening cash ${s.opening.difference < 0 ? 'short' : 'over'} ${formatCurrency(Math.abs(s.opening.difference))}`,
          detail: `${where}. ${s.opening.left_by ?? 'The last shift'} left ${formatCurrency(s.opening.left)}, this shift opened with ${formatCurrency(s.opening.opened_with)}`,
        }]
      : []),
    ...(s.vault
      ? [{
          key: `vault-${s.shift_id}`, tone: 'warning' as const, to,
          title: `Drawer over ${formatCurrency(s.vault.amount)}, same as the last vault deposit`,
          detail: `${where}. Check if the deposit${s.vault.deposited_by ? ` of ${s.vault.deposited_by}` : ''} is really in the vault`,
        }]
      : []),
  ];
};

/** Bell items, built only from live queues the API really has. */
export const buildAlerts = (lowStock: LowStockRow[], lowStockCount: number, refunds: RefundApprovalRow[], cash: CashAlertRow[] = []): AlertItem[] => {
  const alerts: AlertItem[] = cash.flatMap(cashAlertItems);
  if (lowStockCount > 0) {
    const branches = new Set(lowStock.map((i) => i.branch_name)).size;
    alerts.push({
      key: 'low-stock',
      tone: 'warning',
      title: `${lowStockCount} SKU${lowStockCount === 1 ? '' : 's'} to reorder`,
      detail: branches > 1 ? (lowStockCount > lowStock.length ? 'Across several branches' : `Across ${branches} branches`) : lowStock[0]?.branch_name ?? '',
      to: '/inventory?section=orders',
    });
  }
  const pending = refunds.filter((r) => r.status === 'pending_approval').length;
  const payout = refunds.filter((r) => r.status === 'approved').length;
  if (pending > 0) {
    alerts.push({ key: 'pending', tone: 'info', title: `${pending} refund${pending === 1 ? '' : 's'} awaiting approval`, detail: 'Review in Transactions', to: '/transactions?tab=refunds' });
  }
  if (payout > 0) {
    alerts.push({ key: 'payout', tone: 'info', title: `${payout} approved refund${payout === 1 ? '' : 's'} awaiting payout`, detail: 'Review in Transactions', to: '/transactions?tab=refunds' });
  }
  return alerts;
};

/** Percent change, or null when there is nothing to compare against. */
export const pctChange = (current: number | null, previous: number | null): number | null =>
  current === null || previous === null || previous === 0 ? null : ((current - previous) / Math.abs(previous)) * 100;

export const formatPct = (n: number | null, digits = 1): string => (n === null ? '—' : `${n.toFixed(digits)}%`);
