import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInventoryViewModel } from '../viewModels/useInventoryViewModel';
import PageLayout from '../../../shared/components/PageLayout';
import { InventorySkeleton, ProductCardSkeletons, SkeletonTable } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { useRole } from '../../../shared/hooks/useRole';
import Select from '../../../shared/components/Select';
import { useAuth } from '../../auth/hooks/useAuth';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import Pagination from '../../../shared/components/Pagination';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import ViewportTable from '../../../shared/components/ViewportTable';
import ViewModeToggle, { parseViewMode, type ViewMode } from '../../../shared/components/ViewModeToggle';
import PurchaseOrders from '../../purchasing/views/PurchaseOrders';
import { fetchInventoryProductsPage, fetchInventoryAuditLogsPage } from '../models/inventoryApi';
import InventoryProductCard from './InventoryProductCard';
import InventoryProductTable from './InventoryProductTable';
import InventoryProductDetail from './InventoryProductDetail';
import BulkAdjustForm from './BulkAdjustForm';
import { useChangedKeys } from '../../../shared/hooks/useChangedKeys';

const PRODUCTS_PAGE_SIZE = 20;

type AdjustTarget = { productIds: string[]; variantIds?: string[] } | null;

const GlobalInventory: React.FC = () => {
  // Owner and area manager both see every branch's stock.
  const { isTenantWide: isOwner } = useRole();
  const { session } = useAuth();
  const vm = useInventoryViewModel(isOwner, session?.branchId ?? null);
  const [activeSection, setActiveSection] = useUrlSection<'stock' | 'audit' | 'orders'>(
    'section',
    'stock',
    (v) => (v === 'audit' || v === 'orders' ? v : 'stock'),
  );
  const [viewMode, setViewMode] = useUrlSection<ViewMode>('view', 'grid', parseViewMode);
  const [searchParams, setSearchParams] = useSearchParams();
  const openProductId = searchParams.get('product');
  const setOpenProductId = (id: string | null) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set('product', id);
      else next.delete('product');
      return next;
    });

  const [selectedProducts, setSelectedProducts] = useState<Map<string, string>>(new Map());
  const [adjustTarget, setAdjustTarget] = useState<AdjustTarget>(null);
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [tableHeight, setTableHeight] = useState<number>(0);
  const [rowHeight, setRowHeight] = useState<number>(0);

  const pageSize = useResponsivePageSize(tableHeight, rowHeight);
  const branchKey = vm.selectedBranchId ?? '';
  // Branch-scoped users wait for their branch so they never see the combined view.
  const stockPage = useServerPagination(
    (page) => fetchInventoryProductsPage(page, vm.selectedBranchId ?? undefined, PRODUCTS_PAGE_SIZE),
    PRODUCTS_PAGE_SIZE,
    {
      fetchSize: PRODUCTS_PAGE_SIZE,
      deps: [branchKey],
      queryKey: ['inventory-products', branchKey],
      showPendingPage: true,
    },
  );
  const auditPage = useServerPagination(
    (page) => fetchInventoryAuditLogsPage(page, vm.selectedBranchId ? { branchId: vm.selectedBranchId } : undefined, pageSize),
    pageSize,
    {
      fetchSize: pageSize,
      deps: [branchKey, pageSize],
      queryKey: ['inventory-audit', branchKey, String(pageSize)],
      refetchInterval: 90_000,
    },
  );

  const title = isOwner ? 'Global Inventory' : 'Branch Inventory';
  const flashIds = useChangedKeys(stockPage.items, (p) => p.id);
  const loading = (stockPage.loading || auditPage.loading) && stockPage.totalCount === 0 && auditPage.totalCount === 0;

  if (loading) return <InventorySkeleton title={title} />;
  const loadError = vm.error ?? (activeSection === 'stock' ? stockPage.error : activeSection === 'audit' ? auditPage.error : null);
  if (loadError) return <ErrorState message={loadError} onRetry={() => {
    void vm.refresh();
    stockPage.refetch();
    auditPage.refetch();
  }} />;

  const inventoryReasonCodes = vm.reasonCodes.filter((r) => r.type === 'inventory' && r.isActive);
  const employees = vm.employees.filter((e) => e.isActive);
  const formBranches = isOwner ? vm.branches : vm.branches.filter((b) => b.id === vm.selectedBranchId);

  const toggleProduct = (id: string, name: string) =>
    setSelectedProducts((prev) => {
      const next = new Map(prev);
      if (next.has(id)) next.delete(id);
      else next.set(id, name);
      return next;
    });
  const pageAllSelected = stockPage.items.length > 0 && stockPage.items.every((p) => selectedProducts.has(p.id));
  const togglePage = () =>
    setSelectedProducts((prev) => {
      const next = new Map(prev);
      stockPage.items.forEach((p) => (pageAllSelected ? next.delete(p.id) : next.set(p.id, p.name)));
      return next;
    });
  const selectedIds = new Set(selectedProducts.keys());

  const tabBtn = (section: 'stock' | 'audit' | 'orders', label: string) => (
    <button
      className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
        activeSection === section
          ? 'bg-brand text-white'
          : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
      }`}
      onClick={() => setActiveSection(section)}
    >
      {label}
    </button>
  );

  return (
    <PageLayout title={title}>
      <div className="space-y-6">
        <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
          {tabBtn('stock', 'Stock')}
          {tabBtn('audit', 'Audit Log')}
          {tabBtn('orders', 'Purchase Orders')}
        </div>

        {activeSection === 'orders' && <PurchaseOrders />}

        {activeSection === 'stock' && openProductId && (
          <InventoryProductDetail
            productId={openProductId}
            branchId={vm.selectedBranchId}
            reloadKey={detailReloadKey}
            onBack={() => setOpenProductId(null)}
            onAdjust={(variantIds) => setAdjustTarget({ productIds: [openProductId], variantIds })}
          />
        )}

        {activeSection === 'stock' && !openProductId && (
          <section aria-label="Stock" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                {isOwner && (
                  <div>
                    <label className="mb-1 block text-sm text-ink-secondary">View Stock</label>
                    <Select
                      value={branchKey}
                      onChange={(v) => vm.setSelectedBranchId(v || null)}
                      options={[
                        { value: '', label: 'All Branches (Combined)' },
                        ...vm.branches.map((b) => ({ value: b.id, label: b.name })),
                      ]}
                      className="w-full md:w-64"
                    />
                  </div>
                )}
                <ViewModeToggle value={viewMode} onChange={setViewMode} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedProducts.size > 0 && (
                  <>
                    <span className="text-sm text-ink-secondary">{selectedProducts.size} selected</span>
                    <button
                      type="button"
                      className="rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-white"
                      onClick={() => setSelectedProducts(new Map())}
                    >
                      Clear
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={selectedProducts.size === 0}
                  title={selectedProducts.size === 0 ? 'Tick one or more products first' : undefined}
                  onClick={() => setAdjustTarget({ productIds: [...selectedProducts.keys()] })}
                >
                  Bulk Adjust{selectedProducts.size ? ` (${selectedProducts.size})` : ''}
                </button>
              </div>
            </div>

            {stockPage.pageLoading ? (
              viewMode === 'table' ? (
                <SkeletonTable headers={['', 'Product', 'Category', 'Variants', 'On Hand', 'Stock', 'Status']} rows={6} />
              ) : (
                <ProductCardSkeletons />
              )
            ) : stockPage.items.length === 0 ? (
              <TableEmptyState message="No products yet" />
            ) : viewMode === 'table' ? (
              <InventoryProductTable
                products={stockPage.items}
                selectedIds={selectedIds}
                canSelect
                onToggleSelect={(id) => toggleProduct(id, stockPage.items.find((p) => p.id === id)?.name ?? '')}
                onToggleAll={togglePage}
                flashIds={flashIds}
                onOpen={(p) => setOpenProductId(p.id)}
              />
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-4">
                {stockPage.items.map((p) => (
                  <li key={p.id} className={`min-w-0 rounded-lg ${flashIds.has(p.id) ? 'animate-flash' : ''}`}>
                    <InventoryProductCard
                      product={p}
                      selected={selectedProducts.has(p.id)}
                      canSelect
                      onToggleSelect={() => toggleProduct(p.id, p.name)}
                      onOpen={() => setOpenProductId(p.id)}
                    />
                  </li>
                ))}
              </ul>
            )}

            {stockPage.totalCount > 0 && (
              <div className="overflow-hidden rounded-lg border border-line bg-white">
                <Pagination
                  page={stockPage.page}
                  totalPages={stockPage.totalPages}
                  onPageChange={stockPage.goToPage}
                  totalCount={stockPage.totalCount}
                  pageStart={stockPage.pageStart}
                  pageEnd={stockPage.pageEnd}
                  loading={stockPage.pageLoading}
                />
              </div>
            )}
          </section>
        )}

        {activeSection === 'audit' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <h2 className="text-lg font-semibold text-ink-primary mb-4">Audit Log</h2>
          <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
              {auditPage.items.length === 0 ? (
                <TableEmptyState message="No audit logs yet" />
              ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="bg-canvas border-b border-line">
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Product</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">SKU</th>
                    {isOwner && <th className="py-3 text-left font-semibold text-ink-muted">Branch</th>}
                    <th className="py-3 text-left font-semibold text-ink-muted">Action</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Delta</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Performed By</th>
                    <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditPage.items.map((log) => (
                    <tr key={log.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                      <td className="py-3.5 pl-4 font-medium text-ink-primary">{log.productName}</td>
                      <td className="py-3.5">{log.variantSku}</td>
                      {isOwner && <td className="py-3.5">{log.branchName}</td>}
                      <td className="py-3.5">{log.action}</td>
                      <td className="py-3.5 font-medium text-ink-primary">{log.quantityDelta}</td>
                      <td className="py-3.5 text-ink-secondary">{log.performedByName || '—'}</td>
                      <td className="py-3.5 pr-4">{new Date(log.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
            {auditPage.totalCount > 0 && (
              <Pagination
                page={auditPage.page}
                totalPages={auditPage.totalPages}
                onPageChange={auditPage.goToPage}
                totalCount={auditPage.totalCount}
                pageStart={auditPage.pageStart}
                pageEnd={auditPage.pageEnd}
              />
            )}
          </ViewportTable>
        </div>
        )}
      </div>

      {adjustTarget && (
        <Modal
          title={adjustTarget.productIds.length > 1 ? `Bulk Adjust · ${adjustTarget.productIds.length} products` : 'Adjust Stock'}
          size="xl"
          onClose={() => setAdjustTarget(null)}
        >
          <BulkAdjustForm
            productIds={adjustTarget.productIds}
            variantIds={adjustTarget.variantIds}
            branches={formBranches}
            defaultBranchId={vm.selectedBranchId}
            canPickBranch={isOwner}
            reasonCodes={inventoryReasonCodes}
            employees={employees}
            sessionEmail={session?.email}
            onSubmit={async (input) => {
              await vm.bulkAdjust(input);
              stockPage.reset();
              auditPage.reset();
              setDetailReloadKey((k) => k + 1);
            }}
            onDone={() => {
              if (adjustTarget.productIds.length > 1) setSelectedProducts(new Map());
              setAdjustTarget(null);
            }}
          />
        </Modal>
      )}
    </PageLayout>
  );
};

export default GlobalInventory;
