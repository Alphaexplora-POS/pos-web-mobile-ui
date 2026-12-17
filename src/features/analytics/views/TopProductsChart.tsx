import type { TopProduct } from '../models/analyticsTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import { usePagination } from '../../../shared/hooks/usePagination';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import { useState } from 'react';
import Pagination from '../../../shared/components/Pagination';
import ViewportTable from '../../../shared/components/ViewportTable';

interface TopProductsChartProps {
  topProducts: TopProduct[];
}

const TopProductsChart: React.FC<TopProductsChartProps> = ({ topProducts }) => {
  const [tableHeight, setTableHeight] = useState<number>(0);
  const [rowHeight, setRowHeight] = useState<number>(0);
  const pageSize = useResponsivePageSize(tableHeight, rowHeight);
  const pagination = usePagination(topProducts, pageSize);
  const best = Math.max(0, ...topProducts.map((p) => p.sales));

  if (!topProducts.length) {
    return (
      <div className="flex min-h-[320px] items-center justify-center py-12">
        <p className="text-sm text-ink-muted">No product data available</p>
      </div>
    );
  }

  return (
    <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
      <div className="flex-1 space-y-2">
        {pagination.pageItems.map((p) => {
          return (
            <div key={p.productName} className="border-b border-line/60 py-2 text-sm last:border-b-0">
              <div className="flex items-center justify-between gap-4">
                <span className="truncate font-medium text-ink-primary">{p.productName}</span>
                <span className="shrink-0 tabular-nums text-ink-secondary">{formatAmount(p.sales)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-parchment-200" aria-hidden="true">
                <div className="h-full rounded-full bg-lagoon" style={{ width: `${best > 0 ? Math.max(2, (p.sales / best) * 100) : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {pagination.totalCount > 0 && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={pagination.goToPage}
          totalCount={pagination.totalCount}
          pageStart={pagination.pageStart}
          pageEnd={pagination.pageEnd}
        />
      )}
    </ViewportTable>
  );
};

export default TopProductsChart;