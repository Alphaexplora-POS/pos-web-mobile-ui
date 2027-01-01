// Shapes of GET /analytics/report/* (see pos-backend-v1/docs/analytics-report-api.md). Money is a plain number in PHP.

export interface DateRange {
  from: string;
  to: string;
}

export interface Kpis {
  total_transactions: number;
  gross_sales: number;
  total_discounts: number;
  refunded: number;
  net_sales: number;
  avg_basket: number | null;
  void_count: number;
  void_amount: number;
  refund_count: number;
  gross_profit: number;
  total_cost: number;
  /** null when none of the sales had a cost price. */
  margin_pct: number | null;
  cost_coverage_pct: number | null;
  cost_missing_revenue: number;
  /** false when 1% or more of net sales had no cost, so profit is understated. */
  profit_complete: boolean;
}

export interface Freshness {
  sync_mode: 'realtime' | 'scheduled';
  interval_minutes: number | null;
  last_refreshed_at: string | null;
  as_of: string | null;
}

export interface Summary {
  range: DateRange;
  previous_range: DateRange;
  freshness: Freshness;
  current: Kpis;
  previous: Kpis;
  change_pct: { net_sales: number | null; total_transactions: number | null; gross_profit: number | null };
}

export interface TrendDay {
  day: string;
  net_sales: number;
  total_transactions: number;
}

export interface BranchRow {
  branch_id: string;
  branch_name: string;
  total_transactions: number;
  net_sales: number;
  gross_profit: number;
  profit_complete: boolean;
  /** Net sales on the last day of the range (today, for the default ranges). */
  to_day_net: number;
  avg_basket: number | null;
  discount_pct: number | null;
  low_stock_skus: number;
  month_to_date_net: number;
  month_target: number | null;
  pct_of_target: number | null;
}

/** From its Z-readings plus the running day, so it is live and adds up to the branch. */
export interface TerminalPerformanceRow {
  terminal_id: string;
  terminal_name: string;
  branch_id: string;
  branch_name: string;
  total_transactions: number;
  net_sales: number;
  avg_basket: number | null;
  z_count: number;
  /** Both positive, added up over the Z-readings. */
  cash_short: number;
  cash_over: number;
  shift_count: number;
  /** Shifts whose cash, or opening cash, was not right. */
  shifts_off: number;
  /** The business day that has no Z-reading yet, also when it is outside the selected period. */
  open_day: string | null;
  z_overdue: boolean;
}

export interface PaymentMethodRow {
  method_id: string;
  method_name: string;
  payment_count: number;
  amount: number;
  refunded_amount: number;
  share_pct: number;
}

export interface DiscountTypeRow {
  discount_type: string;
  discount_count: number;
  discount_amount: number;
}

export interface OutlierRow {
  metric: 'discount' | 'void' | 'refund';
  label: string;
  branch_id: string;
  employee_id: string;
  employee_name: string;
  rate_pct: number;
  peer_rate_pct: number;
  transactions: number;
}

export interface ProductRow {
  rank: number;
  product_id: string;
  product_name: string;
  units_sold: number;
  /** Before discounts, like total_cost. */
  revenue: number;
  total_cost: number;
  stock_on_hand: number;
}

export interface RefundApprovalRow {
  id: string;
  branch_id: string;
  branch_name: string;
  status: 'pending_approval' | 'approved';
  refund_amount: number;
  employee_name: string | null;
  initiated_by_name: string | null;
  created_at: string;
}

export interface LowStockRow {
  branch_id: string;
  branch_name: string;
  product_variant_id: string;
  product_name: string;
  variant_label: string | null;
  quantity: number;
  /** Part of `quantity` that cannot be sold any more. */
  expired_quantity?: number;
  reorder_point: number;
  on_order_qty: number;
  suggested_qty: number;
}

/** A shift of the last 7 days whose cash should be looked at. */
export interface CashAlertRow {
  shift_id: string;
  branch_id: string;
  branch_name: string;
  terminal_name: string;
  cashier: string | null;
  opened_at: string;
  /** Opened with another amount than the last shift left. */
  opening: { left: number; left_by: string | null; opened_with: number; difference: number } | null;
  /** Over by exactly the last vault deposit. */
  vault: { amount: number; deposited_by: string | null } | null;
}

export interface ReportDashboard {
  summary: Summary;
  trend: { days: TrendDay[] };
  branches: { target_month: string; branches: BranchRow[] };
  /** Missing on an older server. */
  terminals?: { terminals: TerminalPerformanceRow[] };
  payment_mix: { methods: PaymentMethodRow[] };
  discounts: { by_type: DiscountTypeRow[]; outliers: OutlierRow[] };
  top_products: { products: ProductRow[] };
  approvals: { pending_count: number; awaiting_payout_count: number; refunds: RefundApprovalRow[] };
  low_stock: { count: number; items: LowStockRow[]; reorder_points_unset: { branch_id: string; variants_without_reorder_point: number }[] };
  /** Missing on an older server. */
  cash_alerts?: { shifts: CashAlertRow[] };
}

export type RangePreset = 'today' | 'month' | '14d' | 'custom';

/** The days to report on. A period ends "today", which the server works out for each branch from its cut-off time. */
export type ReportDays = { period: Exclude<RangePreset, 'custom'> } | DateRange;
