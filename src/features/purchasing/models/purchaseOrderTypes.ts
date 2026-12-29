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
  /** 1 = ordered by the piece; otherwise quantities and cost are per pack of this many. */
  packSize: number;
  packName: string | null;
  trackExpiry: boolean;
}

/** One delivery of an order, with the supplier's papers. */
export interface DeliveryReceipt {
  id: string;
  drNumber: string | null;
  invoiceNumber: string | null;
  hasFile: boolean;
  fileName: string | null;
  items: { itemId: string; receivedQty: number; batches?: { batchNumber: string; expiryDate: string; qty: number }[] }[];
  receivedByName: string;
  receivedAt: string;
}

export interface PurchaseOrderDetail extends PurchaseOrderSummary {
  items: PurchaseOrderItem[];
  receipts: DeliveryReceipt[];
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
  items: { productVariantId?: string; productId?: string; expectedQty: number; unitCost: number; packSize?: number; packName?: string }[];
}

/** An item may have several lines, each with its own expiry date. */
export interface ReceiveLine {
  id: string;
  receivedQty: number;
  batchNumber?: string;
  expiryDate?: string;
}

/** A photo or PDF the server already has, not yet tied to a delivery. */
export interface UploadedPaper {
  filePath: string;
  fileName: string;
  fileType: string;
}

export interface DeliveryPapers extends Partial<UploadedPaper> {
  drNumber?: string;
  invoiceNumber?: string;
}

export interface ReceiveInput extends DeliveryPapers {
  /** Made once per delivery. The same id again adds no stock. */
  receiptId: string;
  items: ReceiveLine[];
}

/** Something the user can put on an order: a variant, or a product with no variant yet. */
export interface VariantOption {
  /** Unique choice id. */
  key: string;
  productVariantId: string | null;
  productId: string;
  label: string;
  packs: { name: string; size: number }[];
}
