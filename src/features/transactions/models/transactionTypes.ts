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

export interface PaymentLine {
  method: string;
  amount: number;
  /** e.g. the GCash reference; on an exchange credit, the invoice of the other sale. */
  reference: string;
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
  /** One line per method. An exchange also has the credit of the returned items. */
  payments: PaymentLine[];
  total: number;
  /** When the server saved the sale; later than issuedAt for a sale made with no internet. */
  timestamp: string;
  /** The date and time printed on the invoice. */
  issuedAt?: string;
  /** Only on an exchange: the return whose items paid for it. */
  returnNumber?: string;
}

/** Kept for a sale with medicine that needs a prescription. */
export interface Prescription {
  id: string;
  branchId: string;
  patientName: string;
  doctorName: string;
  doctorLicense: string;
  prescribedOn: string | null;
  soldAt: string;
  saleNumber: string | null;
  saleStatus: string;
  employeeName: string;
  items: { productName: string; variantLabel: string; quantity: number }[];
}

export type RefundStatus = 'pending_approval' | 'approved' | 'denied' | 'completed';

/** Money back, other items instead, or the items come back without money. */
export type RefundKind = 'refund' | 'exchange' | 'return_only';

export interface RefundItem {
  transactionItemId: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  /** What was given back for this line. */
  amount: number;
  restock: boolean;
}

export interface Refund {
  id: string;
  transactionId: string;
  branchId: string;
  /** Invoice number of the sale, or its manual invoice or PR number. */
  saleNumber: string;
  /** How the sale was paid. */
  salePayments: PaymentLine[];
  kind: RefundKind;
  /** RET-000001, per terminal. Empty until it is completed, and on older refunds. */
  returnNumber: string;
  /** The terminal that gave the return number. */
  terminalId: string;
  amount: number;
  /** The parts of the amount. All 0 when the sale is from before its VAT was saved. */
  vatableAmount: number;
  vatAmount: number;
  vatExemptAmount: number;
  reason: string;
  notes: string;
  requestedBy: string;
  approvedBy: string;
  /** How the money was given back; none until then. */
  payments: PaymentLine[];
  createdAt: string;
  completedAt: string;
  status: RefundStatus;
  items: RefundItem[];
}

/** The server works out every amount from the original sale. */
export interface RefundDraft {
  clientId: string;
  /** An exchange is only done on the tablet. */
  kind: Exclude<RefundKind, 'exchange'>;
  refundType: 'full' | 'partial';
  reasonId: string;
  notes?: string;
  items: { transactionItemId: string; quantityReturned: number; restock: boolean }[];
}

export interface CreateRefundInput extends RefundDraft {
  transactionId: string;
  branchId: string;
  sessionId: string;
  employeeId: string;
  employeeName: string;
  initiatedBy: string;
  initiatedByName: string;
  reasonLabel: string;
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
