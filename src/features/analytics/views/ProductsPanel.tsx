import { formatPct, productMarginPct } from '../models/reportDerive';
import type { ProductRow } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const th = 'py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted';

const ProductsPanel: React.FC<{ products: ProductRow[]; rangeText: string }> = ({ products, rangeText }) => {
  const top = Math.max(0, ...products.map((p) => p.revenue));
  return (
    <section className="min-w-0 rounded-[20px] border border-line bg-white p-5" aria-label="Top products">
      <h3 className="text-[15px] font-semibold text-ink-primary">Top products: {rangeText.toLowerCase()}</h3>
      <p className="mb-3 text-[12.5px] text-ink-muted">Sales and margin are before discounts</p>
      {products.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">No product sales in this period</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={`${th} pl-1`}>Product</th>
                <th className={th}>Qty sold</th>
                <th className={th}>Sales</th>
                <th className={th}>Margin</th>
                <th className={th}>On hand</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.product_id} className="border-b border-line last:border-0">
                  <td className="py-3 pl-1 font-medium text-ink-primary">{p.product_name}</td>
                  <td className="py-3 tabular-nums text-ink-secondary">{p.units_sold}</td>
                  <td className="w-40 py-3">
                    <span className="tabular-nums text-ink-primary">{formatAmount(p.revenue)}</span>
                    <div className="mt-1 h-1.5 rounded-full bg-parchment-200" aria-hidden="true">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${top > 0 ? (p.revenue / top) * 100 : 0}%` }} />
                    </div>
                  </td>
                  <td className="py-3 tabular-nums text-ink-secondary">{formatPct(productMarginPct(p.revenue, p.total_cost), 0)}</td>
                  <td className="py-3 tabular-nums text-ink-secondary">{p.stock_on_hand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ProductsPanel;
