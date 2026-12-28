export type TransferStatus = 'draft' | 'sent' | 'received' | 'cancelled';

export const TRANSFER_STATUS: Record<TransferStatus, { label: string; chip: string }> = {
  draft: { label: 'Draft', chip: 'bg-surface-hover text-ink-secondary' },
  sent: { label: 'On the way', chip: 'bg-brand/10 text-brand' },
  received: { label: 'Received', chip: 'bg-success-light text-success' },
  cancelled: { label: 'Cancelled', chip: 'bg-error/10 text-error' },
};

export interface TransferItem {
  id: string;
  productVariantId: string;
  productName: string;
  variantLabel: string;
  productSku: string;
  quantity: number;
  /** null until the other branch receives it. */
  receivedQty: number | null;
}

/** Stock on its way from one branch to another. */
export interface Transfer {
  id: string;
  transferNumber: number;
  status: TransferStatus;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  notes: string | null;
  /** Why less arrived than was sent. */
  receiveNote: string | null;
  createdAt: string;
  createdByName: string;
  sentAt: string | null;
  sentByName: string | null;
  receivedAt: string | null;
  receivedByName: string | null;
  cancelledAt: string | null;
  cancelledByName: string | null;
  /** What this user may do now; the server decides. */
  canSend: boolean;
  canReceive: boolean;
  canCancel: boolean;
  items: TransferItem[];
}

export interface TransferInput {
  fromBranchId: string;
  toBranchId: string;
  notes?: string;
  items: { productVariantId: string; quantity: number }[];
}

export interface TransferBranch {
  id: string;
  name: string;
}

/** As the stock log names it. */
export const transferTitle = (t: Pick<Transfer, 'transferNumber'>): string => `Transfer #${t.transferNumber}`;

export const pieces = (items: { quantity: number }[]): number => items.reduce((sum, i) => sum + i.quantity, 0);

/** Pieces that were sent but did not arrive. */
export const shortOf = (t: Pick<Transfer, 'items'>): number =>
  t.items.reduce((sum, i) => sum + (i.receivedQty === null ? 0 : i.quantity - i.receivedQty), 0);
