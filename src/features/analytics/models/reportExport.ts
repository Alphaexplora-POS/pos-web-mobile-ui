import type { ReportDashboard } from './reportTypes';

const cell = (v: string | number | null): string => {
  if (v === null) return '';
  const s = String(v);
  // Quote anything with a delimiter, quote or newline; neutralise spreadsheet formulas in text.
  const safe = typeof v === 'string' && /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

const row = (...values: (string | number | null)[]): string => values.map(cell).join(',');

/** One CSV with the numbers the dashboard shows: totals, branches, terminals, products, discounts, payments. */
export const buildReportCsv = (d: ReportDashboard, label: string): string => {
  const k = d.summary.current;
  const lines: string[] = [
    row('Alpha POS analytics', label, `${d.summary.range.from} to ${d.summary.range.to}`),
    '',
    row('Totals'),
    row('Net sales', k.net_sales),
    row('Gross sales', k.gross_sales),
    row('Discounts', k.total_discounts),
    row('Refunded', k.refunded),
    row('Transactions', k.total_transactions),
    row('Average basket', k.avg_basket),
    row('Gross profit', k.gross_profit),
    row('Margin %', k.margin_pct),
    row('Cost coverage %', k.cost_coverage_pct),
    '',
    row('Branch', 'Transactions', 'Net sales', 'Avg basket', 'Discount %'),
    ...d.branches.branches.map((b) =>
      row(b.branch_name, b.total_transactions, b.net_sales, b.avg_basket, b.discount_pct),
    ),
    '',
    ...(d.terminals
      ? [
          row('Terminal', 'Branch', 'Transactions', 'Net sales', 'Avg basket', 'Cash short', 'Cash over', 'Shifts', 'Shifts off', 'Day without Z-reading'),
          ...d.terminals.terminals.map((t) =>
            row(t.terminal_name, t.branch_name, t.total_transactions, t.net_sales, t.avg_basket, t.cash_short, t.cash_over, t.shift_count, t.shifts_off, t.open_day),
          ),
          '',
        ]
      : []),
    row('Product', 'Units sold', 'Revenue (before discounts)', 'Cost', 'Stock on hand'),
    ...d.top_products.products.map((p) => row(p.product_name, p.units_sold, p.revenue, p.total_cost, p.stock_on_hand)),
    '',
    row('Discount type', 'Count', 'Amount'),
    ...d.discounts.by_type.map((x) => row(x.discount_type, x.discount_count, x.discount_amount)),
    '',
    row('Payment method', 'Payments', 'Amount', 'Share %'),
    ...d.payment_mix.methods.map((m) => row(m.method_name, m.payment_count, m.amount, m.share_pct)),
  ];
  return `${lines.join('\r\n')}\r\n`;
};
