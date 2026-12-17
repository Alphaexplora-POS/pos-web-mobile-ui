import { STATUS_LABELS, type PurchaseOrderStatus } from '../models/purchaseOrderTypes';

const STYLES: Record<PurchaseOrderStatus, string> = {
  pending: 'bg-surface-hover text-ink-secondary',
  partially_received: 'bg-brand/10 text-brand',
  received: 'bg-success-light text-success',
  cancelled: 'bg-error/10 text-error',
};

const StatusBadge: React.FC<{ status: PurchaseOrderStatus }> = ({ status }) => (
  <span className={`inline-block rounded px-3 py-1 text-sm font-medium ${STYLES[status]}`}>{STATUS_LABELS[status]}</span>
);

export default StatusBadge;
