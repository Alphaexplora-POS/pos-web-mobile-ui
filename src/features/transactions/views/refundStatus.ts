import type { RefundStatus } from '../models/transactionTypes';

export const REFUND_STATUS: Record<RefundStatus, { label: string; chip: string }> = {
  pending_approval: { label: 'Waiting for approval', chip: 'bg-warning/10 text-warning' },
  approved: { label: 'Waiting for payout', chip: 'bg-brand-light text-brand' },
  denied: { label: 'Denied', chip: 'bg-error/10 text-error' },
  completed: { label: 'Paid', chip: 'bg-success-light text-success' },
};
