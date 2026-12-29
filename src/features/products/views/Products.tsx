import { useRef, useState } from 'react';
import { useProductsViewModel } from '../viewModels/useProductsViewModel';
import { useProductList } from '../viewModels/useProductList';
import CategoryForm from './CategoryForm';
import ProductForm from './ProductForm';
import PromoForm from './PromoForm';
import AddVariantsForm from './AddVariantsForm';
import PriceTagsForm from './PriceTagsForm';
import VariantForm from './VariantForm';
import VariantThumb from './VariantThumb';
import AttributeForm from './AttributeForm';
import AttributeLists from './AttributeLists';
import ProductOptionsForm from './ProductOptionsForm';
import BulkAddProducts from './BulkAddProducts';
import ProductList from './ProductList';
import ProductSummary from './ProductSummary';
import { valueText } from '../models/attributeTypes';
import { isCategoryCovered } from '../models/scPwd';
import { packLabel, variantName } from '../models/productTypes';
import type { Category, Product, ProductAttribute, ProductVariant, Promotion } from '../models/productTypes';
import PageLayout from '../../../shared/components/PageLayout';
import { SkeletonList, SkeletonTable } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Drawer from '../../../shared/components/Drawer';
import Modal from '../../../shared/components/Modal';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import Pagination from '../../../shared/components/Pagination';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import ViewportTable from '../../../shared/components/ViewportTable';
import ViewModeToggle, { parseViewMode, type ViewMode } from '../../../shared/components/ViewModeToggle';

type CategoryModalState = { mode: 'create' } | { mode: 'edit'; category: Category } | null;
type Section = 'products' | 'categories' | 'attributes' | 'promotions';
type ProductItemForm =
  | { kind: 'variant'; productId: string; editing?: ProductVariant }
  | { kind: 'attribute'; productId: string; editing?: ProductAttribute };

/** "2 products, 1 category" */
const appliesTo = (items: Promotion['applicableItems']): string => {
  const products = items.filter((i) => i.scope === 'product').length;
  const categories = items.length - products;
  return [
    products > 0 && `${products} ${products === 1 ? 'product' : 'products'}`,
    categories > 0 && `${categories} ${categories === 1 ? 'category' : 'categories'}`,
  ].filter(Boolean).join(', ');
};

const Products: React.FC = () => {
  const { session } = useAuth();
  const { isOwner, isPharmacy } = useRole();
  const [activeSection, setActiveSection] = useUrlSection<Section>(
    'section',
    'products',
    (v) => (v === 'categories' || v === 'attributes' || v === 'promotions' ? v : 'products'),
  );
  const [openProductId, setOpenProductId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useUrlSection<ViewMode>('view', 'grid', parseViewMode);
  const productList = useProductList(session?.branchId ?? null);
  const catalogSection = useRef<HTMLElement>(null);
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>(null);
  const [productForm, setProductForm] = useState<'add' | 'edit' | null>(null);
  const [addingInBulk, setAddingInBulk] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [promoStatusTab, setPromoStatusTab] = useUrlSection<'active' | 'inactive'>(
    'status',
    'active',
    (v) => (v === 'active' || v === 'inactive' ? v : null),
  );
  const [detailView, setDetailView] = useState<'variants' | 'attributes' | null>(null);
  const [variantTool, setVariantTool] = useState<'add' | 'tags' | 'options' | null>(null);
  const [itemForm, setItemForm] = useState<ProductItemForm | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const [tableHeight, setTableHeight] = useState<number>(0);
  const [rowHeight, setRowHeight] = useState<number>(0);
  const pageSize = useResponsivePageSize(tableHeight, rowHeight);
  const [detailTableHeight, setDetailTableHeight] = useState(0);
  const [detailRowHeight, setDetailRowHeight] = useState(0);
  const detailPageSize = useResponsivePageSize(detailTableHeight, detailRowHeight);
  const vm = useProductsViewModel({
    managerBranchId: session?.branchId ?? null,
    tablePageSize: pageSize,
    detailPageSize,
    showActivePromotions: promoStatusTab === 'active',
    detailProductId: activeSection === 'products' ? openProductId : null,
    detailSection: detailView,
  });

  const { categoriesPage, promotionsPage, variantPagination, attributePagination } = vm;
  const variantViewProduct = detailView === 'variants' ? vm.product : undefined;
  const attributeViewProduct = detailView === 'attributes' ? vm.product : undefined;
  const editingProduct = productForm === 'edit' ? vm.product : undefined;
  const branches = session?.branchId ? vm.branches.filter((b) => b.id === session.branchId) : vm.branches;
  const categoryName = (product: Product) =>
    vm.categories.find((category) => category.id === product.categoryId)?.name ?? 'No category';
  const closeItemForm = () => setItemForm(null);
  // one column for each attribute of the product; without attributes, only the name
  const variantColumns = variantViewProduct?.options.length ? variantViewProduct.options.map((o) => o.name) : ['Variant'];
  const closeVariantTool = () => setVariantTool(null);

  const closeProduct = () => {
    catalogSection.current
      ?.querySelector<HTMLButtonElement>(`[data-product-id="${CSS.escape(openProductId ?? '')}"]`)
      ?.focus({ preventScroll: true });
    setOpenProductId(null);
  };

  // the product list shows its own error, so the search stays usable
  const pageError = activeSection === 'products' || activeSection === 'attributes' ? null
    : activeSection === 'categories' ? categoriesPage.error : promotionsPage.error;
  const detailError = variantViewProduct ? vm.variantsError : attributeViewProduct ? vm.attributesError : null;
  const loadError = vm.error ?? pageError ?? (activeSection === 'products' ? detailError : null);
  if (loadError) return <ErrorState message={loadError} onRetry={vm.retry} />;

  const tabBtn = (section: Section, label: string) => (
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
    <PageLayout title="SKU management">
      <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1">
        {tabBtn('products', 'Products')}
        {tabBtn('categories', 'Categories')}
        {tabBtn('attributes', 'Attributes')}
        {tabBtn('promotions', 'Promotions')}
      </div>

      {activeSection === 'products' && variantViewProduct && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <button
                className="mb-3 inline-flex items-center gap-1.5 rounded-md border-2 border-brand bg-brand-light px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                onClick={() => setDetailView(null)}
              >
                ← Back to Product Summary
              </button>
              <h2 className="text-lg font-semibold text-ink-primary">{variantViewProduct.name}</h2>
              <p className="text-xs text-ink-muted">
                {vm.categories.find((c) => c.id === variantViewProduct.categoryId)?.name ?? 'No category'}
              </p>
              <p className="mt-1 text-sm text-ink-secondary">
                {variantViewProduct.options.length ? `Comes in: ${variantViewProduct.options.map((o) => o.name).join(', ')}` : 'No attributes, so it is one item'}
                {isOwner && (
                  <button type="button" className="ml-2 font-medium text-brand hover:underline" onClick={() => setVariantTool('options')}>Change</button>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-canvas disabled:opacity-50"
                disabled={!vm.variants.length}
                onClick={() => setVariantTool('tags')}
              >
                Print price tags
              </button>
              {isOwner && (
                <button
                  className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
                  disabled={vm.variantsLoading}
                  onClick={() => setVariantTool('add')}
                >
                  Add variants
                </button>
              )}
            </div>
          </div>
          <ViewportTable onFitHeightChange={setDetailTableHeight} onRowHeightChange={setDetailRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
            {vm.variantsLoading ? (
              <SkeletonTable
                headers={['Photo', ...variantColumns, 'SKU', ...(isOwner ? ['Cost', 'Price'] : []), 'Status', 'Actions']}
                rows={4}
              />
            ) : variantPagination.totalCount === 0 ? (
<TableEmptyState message="No variants for this product yet" />
            ) : (
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className="py-3 pl-4 pr-4 text-left font-semibold text-ink-muted">Photo</th>
                  {variantColumns.map((name) => <th key={name} className="py-3 pr-4 text-left font-semibold text-ink-muted">{name}</th>)}
                  <th className="py-3 pr-4 text-left font-semibold text-ink-muted">SKU</th>
                  {isOwner && <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Cost</th>}
                  {isOwner && <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Price</th>}
                  <th className="py-3 text-left font-semibold text-ink-muted">Status</th>
                  <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {variantPagination.pageItems.map((v) => (
                  <tr key={v.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                    <td className="py-3.5 pl-4 pr-4"><VariantThumb url={v.imageUrl} /></td>
                    {variantViewProduct.options.length
                      ? variantViewProduct.options.map((o) => {
                          const own = v.options.find((x) => x.attributeId === o.attributeId);
                          return <td key={o.attributeId} className="whitespace-nowrap py-3.5 pr-4 font-medium text-ink-primary">{own ? valueText(own.value, o.unit) : '-'}</td>;
                        })
                      : <td className="py-3.5 pr-4 font-medium text-ink-primary">{variantName(v)}</td>}
                    <td className="py-3.5 pr-4">
                      {v.sku}
                      {v.barcode && <span className="block text-xs text-ink-muted">Barcode {v.barcode}</span>}
                      {v.packs.map((p) => (
                        <span key={p.name} className="block text-xs text-ink-muted">{packLabel(p)} · {formatCurrency(p.price)}</span>
                      ))}
                    </td>
                    {isOwner && (
                      <td className="py-3.5 pr-4">{v.costPrice != null ? formatCurrency(v.costPrice) : '-'}</td>
                    )}
                    {isOwner && (
                      <td className={`py-3.5 pr-4 ${v.priceOverride == null ? 'text-ink-muted' : ''}`} title={v.priceOverride == null ? 'The base price of the product' : undefined}>
                        {formatCurrency(v.priceOverride ?? variantViewProduct.basePrice)}
                      </td>
                    )}
                    <td className="py-3.5">
                      <span className={`text-sm px-3 py-1 rounded ${v.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>
                        {v.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <button
                          className="text-sm px-4 py-1.5 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                          onClick={() => setItemForm({ kind: 'variant', productId: variantViewProduct.id, editing: v })}
                        >
                          Edit
                        </button>
                        <button
                          className={`text-sm px-3 py-1 rounded ${v.isActive ? 'bg-error text-white hover:opacity-90' : 'bg-success text-white hover:opacity-90'}`}
                          onClick={() =>
                            setConfirmState({
                              title: v.isActive ? 'Deactivate Variant' : 'Activate Variant',
                              message: `${v.isActive ? 'Deactivate' : 'Activate'} variant "${variantName(v)}"?`,
                              confirmLabel: v.isActive ? 'Deactivate' : 'Activate',
                              onConfirm: async () => {
                                await vm.setVariantActive(variantViewProduct.id, v.id, !v.isActive);
                                setConfirmState(null);
                              },
                            })
                          }
                        >
                          {v.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            )}
            </div>
            {variantPagination.totalCount > 0 && (
              <Pagination
                page={variantPagination.page}
                totalPages={variantPagination.totalPages}
                onPageChange={variantPagination.goToPage}
                totalCount={variantPagination.totalCount}
                pageStart={variantPagination.pageStart}
                pageEnd={variantPagination.pageEnd}
              />
            )}
          </ViewportTable>
        </div>
      )}

      {activeSection === 'products' && attributeViewProduct && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <button
                className="mb-3 inline-flex items-center gap-1.5 rounded-md border-2 border-brand bg-brand-light px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                onClick={() => setDetailView(null)}
              >
                ← Back to Product Summary
              </button>
              <h2 className="text-lg font-semibold text-ink-primary">{attributeViewProduct.name} Details</h2>
            </div>
          </div>
          <p className="text-xs text-ink-muted mb-3">About the whole product, like material or origin. What it comes in, such as sizes and colors, is under Variants.</p>
          <ViewportTable onFitHeightChange={setDetailTableHeight} onRowHeightChange={setDetailRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
            {vm.attributesLoading ? (
              <SkeletonTable
                headers={isOwner ? ['Detail', 'Value', 'Actions'] : ['Detail', 'Value']}
                rows={4}
              />
            ) : attributePagination.totalCount === 0 ? (
              <TableEmptyState message="No details yet" />
            ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="bg-canvas border-b border-line">
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Detail</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Value</th>
                    {isOwner && <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {attributePagination.pageItems.map((a) => (
                    <tr key={a.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                      <td className="py-3.5 pl-4 font-medium text-ink-primary">{a.attributeKey}</td>
                      <td className="py-3.5 text-ink-secondary">{a.attributeValue}</td>
                      {isOwner && (
<td className="py-3.5 pr-4 border-b border-line/60">
                          <button
                            className="text-sm px-4 py-1.5 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                            onClick={() => setItemForm({ kind: 'attribute', productId: attributeViewProduct.id, editing: a })}
                          >
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {attributePagination.totalCount > 0 && (
            <Pagination
              page={attributePagination.page}
              totalPages={attributePagination.totalPages}
              onPageChange={attributePagination.goToPage}
              totalCount={attributePagination.totalCount}
              pageStart={attributePagination.pageStart}
              pageEnd={attributePagination.pageEnd}
            />
          )}
          </ViewportTable>
        </div>
      )}

      {activeSection === 'products' && !detailView && (
        <section ref={catalogSection} aria-label="Products" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded-md border border-line bg-white px-4 py-2 font-medium text-ink-secondary transition-colors hover:bg-canvas"
                onClick={() => setAddingInBulk(true)}
              >
                Add in bulk
              </button>
              {isOwner && (
                <button
                  type="button"
                  className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark"
                  onClick={() => setProductForm('add')}
                >
                  Add Product
                </button>
              )}
            </div>
          </div>
          <ProductList
            list={productList}
            viewMode={viewMode}
            categories={vm.categories}
            categoryName={categoryName}
            isOwner={isOwner}
            onOpen={(product) => setOpenProductId(product.id)}
          />
        </section>
      )}

      {activeSection === 'attributes' && <AttributeLists canEdit={isOwner} />}

      {activeSection === 'categories' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-ink-primary">Categories</h2>
            {isOwner && (
              <button
                className="bg-brand text-white px-4 py-2 rounded-md hover:bg-brand-dark transition-colors"
                onClick={() => setCategoryModal({ mode: 'create' })}
              >
                Add Category
              </button>
            )}
          </div>
          {categoriesPage.error && (
            <div className="mb-3 rounded-lg border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
              {categoriesPage.error}, try refreshing.
            </div>
          )}
          {categoriesPage.loading && categoriesPage.totalCount === 0 ? (
            <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
              <SkeletonTable headers={['Name', 'Parent', 'Senior / PWD', 'Status', 'Actions']} rows={4} />
            </ViewportTable>
          ) : categoriesPage.totalCount === 0 ? (
            <TableEmptyState message="No categories yet" />
          ) : (
            <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Name</th>
                  <th className="py-2 text-left font-semibold text-ink-muted">Parent</th>
                  <th className="py-2 text-left font-semibold text-ink-muted">Senior / PWD</th>
                  <th className="py-2 text-left font-semibold text-ink-muted">Status</th>
                  {isOwner && <th className="py-2 pr-4 text-left font-semibold text-ink-muted">Actions</th>}
                </tr>
              </thead>
              <tbody>
              {categoriesPage.items.map((c) => {
                const parent = vm.categories.find((p) => p.id === c.parentId);
                return (
                  <tr key={c.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                    <td className="py-3 pl-4 font-medium text-ink-primary">{c.name}</td>
                    <td className="py-3 text-sm text-ink-muted">
                      {parent ? (
                        <>Child of <span className="font-medium text-ink-secondary">{parent.name}</span></>
                      ) : (
                        'Top-level'
                      )}
                    </td>
                    <td className="py-3 text-sm text-ink-muted">{isCategoryCovered(c, vm.categories) ? '20% discount' : 'Not covered'}</td>
                    <td className="py-3">
                      <span
                        className={`text-xs px-3 py-1.5 rounded ${
                          c.isActive ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isOwner && (
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <button
                            className="text-sm px-3 py-1.5 rounded bg-brand-light text-brand hover:bg-brand hover:text-white transition-colors"
                            onClick={() => setCategoryModal({ mode: 'edit', category: c })}
                          >
                            Edit
                          </button>
                          <button
                            className={`text-sm px-3 py-1.5 rounded ${
                              c.isActive ? 'bg-error text-white hover:opacity-90' : 'bg-success text-white hover:opacity-90'
                            }`}
                            onClick={() =>
                              setConfirmState({
                                title: c.isActive ? 'Deactivate Category' : 'Activate Category',
                                message: `${c.isActive ? 'Deactivate' : 'Activate'} category "${c.name}"?`,
                                confirmLabel: c.isActive ? 'Deactivate' : 'Activate',
                                onConfirm: async () => {
                                  await vm.setCategoryActive(c.id, !c.isActive);
                                  await categoriesPage.reset();
                                  setConfirmState(null);
                                },
                              })
                            }
                          >
                            {c.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              </tbody>
            </table>
            </div>
            {categoriesPage.totalCount > 0 && (
              <Pagination
                page={categoriesPage.page}
                totalPages={categoriesPage.totalPages}
                onPageChange={categoriesPage.goToPage}
                totalCount={categoriesPage.totalCount}
                pageStart={categoriesPage.pageStart}
                pageEnd={categoriesPage.pageEnd}
              />
            )}
            </ViewportTable>
          )}
        </div>
      )}

      {activeSection === 'promotions' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-ink-primary">Promotions</h2>
            <button
              className="bg-brand text-white px-4 py-2 rounded-md hover:bg-brand-dark transition-colors"
              onClick={() => { setEditingPromo(null); setPromoModalOpen(true); }}
            >
              Add Promotion
            </button>
          </div>
          <div className="mb-4 inline-flex items-center gap-1 rounded-lg border border-line bg-canvas p-1">
            {(['active', 'inactive'] as const).map((tab) => (
              <button
                key={tab}
                className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
                  promoStatusTab === tab
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
                }`}
                onClick={() => setPromoStatusTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          {promotionsPage.error && (
            <div className="mb-3 rounded-lg border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
              {promotionsPage.error}, try switching tabs to refetch.
            </div>
          )}
          {promotionsPage.loading ? (
            <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
              <SkeletonTable headers={['Name', 'Details', 'Applicability', 'Status', 'Actions']} rows={4} />
            </ViewportTable>
          ) : promotionsPage.totalCount === 0 ? (
            <TableEmptyState
              message={
                promoStatusTab === 'active'
                  ? 'No active promotions yet'
                  : 'No inactive promotions, check the Active tab'
              }
            />
          ) : (
          <ViewportTable onFitHeightChange={setTableHeight} onRowHeightChange={setRowHeight}>
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-canvas border-b border-line">
                <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Name</th>
                <th className="py-2 text-left font-semibold text-ink-muted">Details</th>
                <th className="py-2 text-left font-semibold text-ink-muted">Applicability</th>
                <th className="py-2 text-left font-semibold text-ink-muted">Status</th>
                <th className="py-2 pr-4 text-left font-semibold text-ink-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
            {promotionsPage.items.map((promo) => (
              <tr key={promo.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                <td className="py-3 pl-4 font-medium text-ink-primary">{promo.name}</td>
                <td className="py-3 text-sm text-ink-muted">
                  {promo.promoType === 'percentage'
                    ? `${promo.config.percentOff}% off`
                    : promo.promoType === 'fixed'
                    ? `₱${promo.config.fixedAmountOff} off`
                    : promo.promoType === 'buy1take1'
                    ? 'Buy 1 take 1, the cheaper one is free'
                    : String(promo.config.bundleRule ?? '')}
                  {promo.isStackable ? ' · Stackable' : ''}
                </td>
                <td className="py-3 text-sm text-ink-muted">
                  {promo.promoType === 'bundle'
                    ? 'Products in the set'
                    : promo.applicableItems.length > 0
                    ? appliesTo(promo.applicableItems)
                    : 'Applies to everything'}
                </td>
                <td className="py-3">
                  <button
                    type="button"
                    disabled={!isOwner}
                    title={isOwner ? (promo.isActive ? 'Deactivate' : 'Activate') : undefined}
                    onClick={() =>
                      setConfirmState({
                        title: promo.isActive ? 'Deactivate Promotion' : 'Activate Promotion',
                        message: `${promo.isActive ? 'Deactivate' : 'Activate'} promotion "${promo.name}"?`,
                        confirmLabel: promo.isActive ? 'Deactivate' : 'Activate',
                        onConfirm: async () => {
                          await vm.setPromotionActive(promo.id, !promo.isActive);
                          await promotionsPage.reset();
                          setConfirmState(null);
                        },
                      })
                    }
                    className={`text-sm px-3 py-1.5 rounded ${
                      promo.endDate && new Date(promo.endDate).getTime() < Date.now()
                        ? 'bg-warning/10 text-warning'
                        : promo.isActive
                          ? 'bg-success-light text-success'
                          : 'bg-surface-hover text-ink-muted'
                    } ${isOwner ? 'cursor-pointer hover:ring-1 ring-inset ring-current' : 'cursor-default'}`}
                  >
                    {promo.endDate && new Date(promo.endDate).getTime() < Date.now()
                      ? 'Expired'
                      : promo.isActive
                        ? 'Active'
                        : 'Inactive'}
                  </button>
                </td>
                <td className="py-3 pr-4">
                  <button
                    type="button"
                    className="text-sm px-3 py-1.5 rounded bg-brand-light text-brand hover:bg-brand hover:text-white transition-colors"
                    onClick={() => {
                      setEditingPromo(promo);
                      setPromoModalOpen(true);
                    }}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
            </tbody>
          </table>
          </div>
          {promotionsPage.totalCount > 0 && (
            <Pagination
              page={promotionsPage.page}
              totalPages={promotionsPage.totalPages}
              onPageChange={promotionsPage.goToPage}
              totalCount={promotionsPage.totalCount}
              pageStart={promotionsPage.pageStart}
              pageEnd={promotionsPage.pageEnd}
            />
          )}
          </ViewportTable>
          )}
        </div>
      )}

      {activeSection === 'products' && openProductId && !vm.product && (
        <Drawer title="Product Summary" onClose={closeProduct}>
          {vm.productError ? <ErrorState message={vm.productError} onRetry={vm.retryDetails} /> : <SkeletonList />}
        </Drawer>
      )}

      {activeSection === 'products' && vm.product && !detailView && !itemForm && !productForm && (
        <ProductSummary
          product={vm.product}
          categoryName={categoryName(vm.product)}
          variants={vm.variants}
          attributes={vm.attributes}
          variantsLoading={vm.variantsLoading}
          attributesLoading={vm.attributesLoading}
          variantsError={vm.variantsError}
          attributesError={vm.attributesError}
          onRetry={vm.retryDetails}
          onClose={closeProduct}
          onViewVariants={() => setDetailView('variants')}
          onViewAttributes={() => setDetailView('attributes')}
          onEditProduct={isOwner ? () => setProductForm('edit') : undefined}
          onAddVariant={isOwner ? () => setItemForm({ kind: 'variant', productId: vm.product!.id }) : undefined}
          onAddAttribute={isOwner ? () => setItemForm({ kind: 'attribute', productId: vm.product!.id }) : undefined}
        />
      )}

      {addingInBulk && (
        <Modal title="Add products in bulk" size="2xl" onClose={() => setAddingInBulk(false)}>
          <BulkAddProducts
            branches={branches}
            isOwner={isOwner}
            isPharmacy={isPharmacy}
            onSaved={() => {
              setAddingInBulk(false);
              vm.reload();
            }}
            onCancel={() => setAddingInBulk(false)}
          />
        </Modal>
      )}

      {isOwner && categoryModal && (
        <Modal
          title={categoryModal.mode === 'edit' ? `Edit Category, ${categoryModal.category.name}` : 'Add Category'}
          onClose={() => setCategoryModal(null)}
        >
          <CategoryForm
            categories={vm.categories}
            onSubmit={async (name, parentId, scPwdEligible) => {
              await vm.createCategory(name, parentId, scPwdEligible);
              await categoriesPage.reset();
              setCategoryModal(null);
            }}
            onUpdate={async (id, name, parentId, scPwdEligible) => {
              await vm.updateCategory(id, name, parentId, scPwdEligible);
              await categoriesPage.reset();
              setCategoryModal(null);
            }}
            editingCategory={categoryModal.mode === 'edit' ? categoryModal.category : null}
            onCancelEdit={() => setCategoryModal(null)}
          />
        </Modal>
      )}

      {isOwner && (productForm === 'add' || editingProduct) && (
        <Modal title={editingProduct ? 'Edit Product' : 'Add Product'} size={editingProduct ? 'lg' : 'xl'} onClose={() => setProductForm(null)}>
          <ProductForm
            categories={vm.categories}
            isOwner={isOwner}
            onSubmit={async (data) => {
              await vm.createProduct(data);
              setProductForm(null);
            }}
            editingProduct={editingProduct}
            onUpdate={async (id, data) => {
              await vm.updateProduct(id, data);
              setOpenProductId(null);
              setProductForm(null);
            }}
            onCancelEdit={() => setProductForm(null)}
          />
        </Modal>
      )}

      {activeSection === 'products' && itemForm?.kind === 'variant' && (isOwner || itemForm.editing) && (
        <Modal title={itemForm.editing ? 'Edit Variant' : 'Add Variant'} onClose={closeItemForm}>
          <VariantForm
            productId={itemForm.productId}
            productOptions={vm.product?.options ?? []}
            isOwner={isOwner}
            editingVariant={itemForm.editing}
            onSubmit={async (productId, input) => {
              await vm.createVariant(productId, input);
              closeItemForm();
            }}
            onUpdate={async (productId, variantId, input) => {
              await vm.updateVariant(productId, variantId, input);
              closeItemForm();
            }}
            onCancelEdit={closeItemForm}
          />
        </Modal>
      )}

      {variantViewProduct && variantTool === 'add' && (
        <Modal title={`Add variants, ${variantViewProduct.name}`} size="xl" onClose={closeVariantTool}>
          <AddVariantsForm
            product={variantViewProduct}
            variants={vm.variants}
            onSubmit={async (inputs) => {
              await vm.createVariants(variantViewProduct.id, inputs);
              closeVariantTool();
            }}
          />
        </Modal>
      )}

      {variantViewProduct && variantTool === 'options' && (
        <Modal title={`What ${variantViewProduct.name} comes in`} onClose={closeVariantTool}>
          <ProductOptionsForm
            product={variantViewProduct}
            variants={vm.variants}
            onSubmit={async (options) => {
              await vm.setProductOptions(variantViewProduct.id, options);
              closeVariantTool();
            }}
          />
        </Modal>
      )}

      {variantViewProduct && variantTool === 'tags' && (
        <Modal title={`Price tags, ${variantViewProduct.name}`} size="lg" onClose={closeVariantTool}>
          <PriceTagsForm store={session?.tenantName ?? ''} product={variantViewProduct} variants={vm.variants}
            onSetBarcode={(variantId, barcode) => vm.updateVariant(variantViewProduct.id, variantId, { barcode })} />
        </Modal>
      )}

      {activeSection === 'products' && isOwner && itemForm?.kind === 'attribute' && (
        <Modal title={itemForm.editing ? 'Edit Detail' : 'Add Detail'} onClose={closeItemForm}>
          <AttributeForm
            products={vm.products}
            productId={itemForm.productId}
            editingAttribute={itemForm.editing}
            onSubmit={async (productId, key, value) => {
              await vm.createAttribute(productId, key, value);
              closeItemForm();
            }}
            onUpdate={async (productId, id, key, value) => {
              await vm.updateAttribute(productId, id, key, value);
              closeItemForm();
            }}
            onCancelEdit={closeItemForm}
          />
        </Modal>
      )}


      {promoModalOpen && (
        <Modal
          title={editingPromo ? 'Edit Promotion' : 'Add Promotion'}
          size="lg"
          onClose={() => setPromoModalOpen(false)}
        >
          <PromoForm
            products={vm.products}
            categories={vm.categories}
            isOwner={isOwner}
            initial={editingPromo ?? undefined}
            branchId={session?.branchId ?? null}
            onSubmit={async (data) => {
              if (editingPromo) {
                await vm.updatePromotion(editingPromo.id, data);
              } else {
                await vm.createPromotion(data);
              }
              await promotionsPage.reset();
              setEditingPromo(null);
              setPromoModalOpen(false);
            }}
          />
        </Modal>
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={confirmState.onConfirm}
          onClose={() => setConfirmState(null)}
        />
      )}
    </PageLayout>
  );
};

export default Products;
