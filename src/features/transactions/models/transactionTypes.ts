export type TransactionDateRange = 'today' | 'week' | 'month' | 'custom';

export interface TransactionItem {
  id?: string;
  productVariantId?: string;
  productId: string;
  productName: string;
  variantSku: string;
  quantity: number;
  unitPrice: number;
  /** This item's own discount; one on the whole sale is only in discountTotal. */
  discount: number;
  /** VAT a senior citizen or PWD did not pay on it. */
  vatRemoved: number;
}

export interface Transaction {
  id: string;
  branchId: string;
  branchName: string;
  clientId?: string;
  sessionId?: string;
  employeeId?: string;
  employeeName?: string;
  orNumber?: string;
  /** Number of an invoice written by hand; such a sale has no orNumber. */
  manualInvoiceNumber?: string;
  /** Provisional Receipt number (POS-BE-08, was invoiceNumber). */
  prNumber?: string;
  /** Server status, e.g. 'completed' or 'voided'. */
  status: string;
  items: TransactionItem[];
  subtotal: number;
  discountTotal: number;
  /** What the discount was, e.g. 'Senior Citizen'. */
  discountLabel?: string;
  /** The ID shown for a senior citizen, PWD or student discount. */
  discountIdNumber?: string;
  discountHolder?: string;
  /** total = subtotal - vatRemoved - discountTotal. */
  vatRemoved: number;
  vatExemptSales: number;
  paymentMethod: string;
  total: number;
  /** When the server saved the sale; later than issuedAt for a sale made with no internet. */
  timestamp: string;
  /** The date and time printed on the invoice. */
  issuedAt?: string;
}

export type RefundStatus = 'pending_approval' | 'approved' | 'denied' | 'completed';

export interface Refund {
  id: string;
  transactionId: string;
  amount: number;
  reasonCode: string;
  refundedAt: string;
  status: RefundStatus;
}

export interface RefundDraft {
  amount: string;
  reasonId: string;
}

export interface CreateRefundInput {
  transactionId: string;
  amount: number;
  reasonId: string;
  originalClientId?: string;
  branchId?: string;
  sessionId?: string;
  employeeId?: string;
  employeeName?: string;
  initiatedBy?: string;
  initiatedByName?: string;
  subtotal?: number;
  discountTotal?: number;
  reasonLabel?: string;
  refundType?: string;
  refundItems?: RefundItemInput[];
}

export interface RefundItemInput {
  transactionItemId: string;
  productVariantId?: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  quantityReturned: number;
  refundAmount: number;
  restock?: boolean;
}

export interface PosItemLine {
  productId: string;
  productName: string;
  variantId: string;
  variantSku: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

export interface CreateSaleInput {
  clientId?: string;
  branchId: string;
  sessionId: string | null;
  employeeId: string;
  employeeName: string;
  customerName?: string;
  orNumber?: string;
  prNumber?: string;
  items: PosItemLine[];
  paymentMethodId: string;
  paymentMethodName: string;
  totalDiscount: number;
}

export interface PosSession {
  id: string;
  branchId: string;
  branchName: string;
  employeeId: string;
  employeeName: string;
  openedAt: string;
  closedAt?: string;
  status: 'open' | 'closed';
}

export interface SessionSummary {
  transactionCount: number;
  grossSales: number;
}

export interface TransactionFilters {
  range: TransactionDateRange;
  startDate?: string;
  endDate?: string;
  /** WEB-01: limit to one branch ('' or missing = every branch the user can see). */
  branchId?: string;
}
