import { Link } from 'react-router-dom';
import type { ReportDashboard } from '../models/reportTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

const th = 'py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted';
const link = 'text-lagoon-ink underline-offset-2 hover:underline';

const hoursAgo = (iso: string): string => {
  const h = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000));
  return h < 1 ? 'just now' : h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

const LowStock: React.FC<{ low: ReportDashboard['low_stock'] }> = ({ low }) => {
  const unset = low.reorder_points_unset.reduce((s, r) => s + r.variants_without_reorder_point, 0);
  return (
    <section className="min-w-0 rounded-[20px] border border-line bg-white p-5" aria-label="Low stock">
      <h3 className="mb-3 text-[15px] font-semibold text-ink-primary">Low stock: reorder soon</h3>
      {low.items.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-muted">
          Nothing is at its reorder point.
          {unset > 0 && (
            <>
              {' '}{unset === 1 ? '1 item has' : `${unset} items have`} none yet.{' '}
              <Link to="/inventory" className={link}>Set reorder points</Link>
            </>
          )}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[400px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={`${th} pl-1`}>Item</th>
                <th className={`${th} px-2`}>On hand</th>
                <th className={`${th} px-2`}>Reorder at</th>
                <th className={`${th} px-2`}>On order</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {low.items.map((i) => (
                <tr key={`${i.branch_id}-${i.product_variant_id}`} className="border-b border-line last:border-0">
                  <td className="py-3 pl-1 text-ink-primary">
                    {i.product_name}
                    {i.variant_label ? `, ${i.variant_label}` : ''}
                    <span className="block text-xs text-ink-muted">{i.branch_name}</span>
                  </td>
                  <td className="px-2 py-3 font-semibold tabular-nums text-gold-ink">
                    {i.quantity}
                    {!!i.expired_quantity && <span className="block text-xs font-normal text-error">{i.expired_quantity} expired</span>}
                  </td>
                  <td className="px-2 py-3 tabular-nums text-ink-secondary">{i.reorder_point}</td>
                  <td className="px-2 py-3 tabular-nums text-ink-secondary">{i.on_order_qty || '—'}</td>
                  <td className="whitespace-nowrap py-3 text-right">
                    {i.suggested_qty > 0
                      ? <Link to={`/inventory?section=orders&reorder=${i.branch_id}`} className={link}>Create PO</Link>
                      : <span className="text-xs text-ink-muted">Enough on order</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {low.count > low.items.length && <p className="mt-2 text-xs text-ink-muted">Showing {low.items.length} of {low.count}.</p>}
    </section>
  );
};

const Approvals: React.FC<{ approvals: ReportDashboard['approvals'] }> = ({ approvals }) => (
  <section className="min-w-0 rounded-[20px] border border-line bg-white p-5" aria-label="Awaiting approval">
    <h3 className="mb-3 text-[15px] font-semibold text-ink-primary">Awaiting manager action</h3>
    {approvals.refunds.length === 0 ? (
      <p className="py-6 text-center text-sm text-ink-muted">No refunds are waiting.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className={`${th} pl-1`}>Status</th>
              <th className={th}>Branch</th>
              <th className={th}>Amount</th>
              <th className={th}>Requested by</th>
              <th className={th}>Age</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {approvals.refunds.slice(0, 8).map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="py-3 pl-1">
                  <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${r.status === 'pending_approval' ? 'bg-mango-light text-gold-ink' : 'bg-lagoon-light text-lagoon-ink'}`}>
                    {r.status === 'pending_approval' ? 'Refund: approve' : 'Refund: pay out'}
                  </span>
                </td>
                <td className="py-3 text-ink-secondary">{r.branch_name}</td>
                <td className="py-3 font-medium tabular-nums text-ink-primary">{formatAmount(r.refund_amount)}</td>
                <td className="py-3 text-ink-secondary">{r.initiated_by_name ?? r.employee_name ?? '—'}</td>
                <td className="py-3 text-ink-muted">{hoursAgo(r.created_at)}</td>
                <td className="py-3 text-right">
                  <Link to="/transactions?tab=refunds" className={link}>Review</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    {approvals.refunds.length > 8 && <p className="mt-2 text-xs text-ink-muted">Showing 8 of {approvals.refunds.length}.</p>}
  </section>
);

const QueuesPanel: React.FC<{ low: ReportDashboard['low_stock']; approvals: ReportDashboard['approvals'] }> = ({ low, approvals }) => (
  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <LowStock low={low} />
    <Approvals approvals={approvals} />
  </div>
);

export default QueuesPanel;
