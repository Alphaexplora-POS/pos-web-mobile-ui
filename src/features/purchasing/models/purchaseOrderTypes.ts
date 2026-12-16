export type PurchaseOrderStatus = 'pending' | 'partially_received' | 'received' | 'cancelled';

export const STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  pending: 'Pending',
  partially_received: 'Partially received',
  received: 'Received',
  cancelled: 'Cancelled',
};

/** Orders still waiting on a delivery. */
export const OPEN_STATUSES: PurchaseOrderStatus[] = ['pending', 'partially_received'];

export interface PurchaseOrderSummary {
  id: string;
  branchId: string;
  supplierName: string | null;
  status: PurchaseOrderStatus;
  expectedDate: string | null;
  createdByName: string;
  createdAt: string;
  receivedAt: string | null;
  notes: string | null;
  itemCount: number;
  expectedQty: number;
  receivedQty: number;
  totalCost: number;
}

export interface PurchaseOrderItem {
  id: string;
  productVariantId: string;
  productSku: string;
  expectedQty: number;
  receivedQty: number;
  unitCost: number;
}

export interface PurchaseOrderDetail extends PurchaseOrderSummary {
  items: PurchaseOrderItem[];
}

export interface PurchaseOrderFilters {
  /** 'open' = pending + partially received, 'received', or 'all'. */
  view: 'open' | 'received' | 'all';
  branchId?: string;
}

export interface CreatePurchaseOrderInput {
  branchId: string;
  supplierName?: string;
  expectedDate?: string;
  notes?: string;
  /** Name a variant, or a product that has no variant yet (a default one is created). */
  items: { productVariantId?: string; productId?: string; expectedQty: number; unitCost: number }[];
}

export interface ReceiveLine {
  id: string;
  receivedQty: number;
}

/** Something the user can put on an order: a variant, or a product with no variant yet. */
export interface VariantOption {
  /** Unique choice id. */
  key: string;
  productVariantId: string | null;
  productId: string;
  label: string;
}
