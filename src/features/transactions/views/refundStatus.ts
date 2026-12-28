import type { Refund, RefundKind, RefundStatus } from '../models/transactionTypes';

const STATUS: Record<RefundStatus, { label: string; chip: string }> = {
  pending_approval: { label: 'Waiting for approval', chip: 'bg-warning/10 text-warning' },
  approved: { label: 'Waiting for payout', chip: 'bg-brand-light text-brand' },
  denied: { label: 'Denied', chip: 'bg-error/10 text-error' },
  completed: { label: 'Paid', chip: 'bg-success-light text-success' },
};

/** Where no money is paid out, it says something else. */
const LABELS: Partial<Record<RefundKind, Partial<Record<RefundStatus, string>>>> = {
  exchange: { completed: 'Exchanged' },
  return_only: { approved: 'Waiting to be completed', completed: 'Returned' },
};

export const refundStatus = ({ status, kind }: Pick<Refund, 'status' | 'kind'>): { label: string; chip: string } => ({
  label: LABELS[kind]?.[status] ?? STATUS[status].label,
  chip: STATUS[status].chip,
});
