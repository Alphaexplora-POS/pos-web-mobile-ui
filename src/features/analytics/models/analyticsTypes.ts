export interface SalesMetrics {
  salesToday: number;
  salesMonthly: number;
  transactionCountToday: number;
  transactionCountMonthly: number;
  /** POS-BE-10: refunds were larger than sales after discounts, so net sales is negative. */
  refundsExceededToday?: boolean;
  refundsExceededMonthly?: boolean;
}

export interface TopProduct {
  productName: string;
  sales: number;
}

export interface BranchComparison {
  branchId: string;
  branchName: string;
  salesToday: number;
  salesMonthly: number;
  transactionCountToday?: number;
  transactionCountMonthly?: number;
  refundsExceededToday?: boolean;
  refundsExceededMonthly?: boolean;
  topProducts: TopProduct[];
}

export interface AnalyticsData {
  metrics: SalesMetrics;
  topProducts: TopProduct[];
  branchComparison?: BranchComparison[];
  branchName?: string;
}
