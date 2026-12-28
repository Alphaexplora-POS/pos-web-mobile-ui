import { useRef, useState } from 'react';
import { useProductsViewModel } from '../viewModels/useProductsViewModel';
import CategoryForm from './CategoryForm';
import ProductForm from './ProductForm';
import PromoForm from './PromoForm';
import OptionGridForm from './OptionGridForm';
import PriceTagsForm from './PriceTagsForm';
import VariantForm from './VariantForm';
import VariantThumb from './VariantThumb';
import AttributeForm from './AttributeForm';
import ProductCard from './ProductCard';
import ProductTable from './ProductTable';
import ViewModeToggle, { parseViewMode, type ViewMode } from '../../../shared/components/ViewModeToggle';
import ProductSummary from './ProductSummary';
import { isCategoryCovered } from '../models/scPwd';
import { packLabel, variantName } from '../models/productTypes';
import type { Category, Product, ProductAttribute, ProductVariant, Promotion } from '../models/productTypes';
import PageLayout from '../../../shared/components/PageLayout';
import { ProductCardSkeletons, ProductsSkeleton, SkeletonTable } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import Pagination from '../../../shared/components/Pagination';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { useResponsivePageSize } from '../../../shared/hooks/useResponsivePageSize';
import ViewportTable from '../../../shared/components/ViewportTable';
import { useChangedKeys } from '../../../shared/hooks/useChangedKeys';

type CategoryModalState = { mode: 'create' } | { mode: 'edit'; category: Category } | null;
type Section = 'products' | 'categories' | 'promotions';
type ProductDetailView = { kind: 'variants' | 'attributes'; product: Product };
type ProductItemForm =
  | { kind: 'variant'; productId: string; editing?: ProductVariant }
  | { kind: 'attribute'; productId: string; editing?: ProductAttribute };

const Products: React.FC = () => {
  const { session } = useAuth();
  const { isOwner, isPharmacy } = useRole();
  const [activeSection, setActiveSection] = useUrlSection<Section>(
    'section',
    'products',
    (v) => (v === 'categories' || v === 'promotions' ? v : 'products'),
  );
  const [viewMode, setViewMode] = useUrlSection<ViewMode>('view', 'grid', parseViewMode);
  const [summarizeProductId, setSummarizeProductId] = useState<string | null>(null);
  const catalogSection = useRef<HTMLElement>(null);
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [addingProduct, setAddingProduct] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [promoStatusTab, setPromoStatusTab] = useUrlSection<'active' | 'inactive'>(
    'status',
    'active',
    (v) => (v === 'active' || v === 'inactive' ? v : null),
  );
  const [productDetailView, setProductDetailView] = useState<ProductDetailView | null>(null);
  const [variantTool, setVariantTool] = useState<'grid' | 'tags' | null>(null);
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
  const variantViewProduct = productDetailView?.kind === 'variants' ? productDetailView.product : null;
  const attributeViewProduct = productDetailView?.kind === 'attributes' ? productDetailView.product : null;
  const vm = useProductsViewModel({
    managerBranchId: session?.branchId ?? null,
    tablePageSize: pageSize,
    detailPageSize,
    showActivePromotions: promoStatusTab === 'active',
    detailProductId: activeSection === 'products' ? productDetailView?.product.id ?? summarizeProductId : null,
    detailSection: productDetailView?.kind ?? null,
  });

  const { productPage, categoriesPage, promotionsPage, variantPagination, attributePagination } = vm;
  const loading = productPage.loading && productPage.totalCount === 0;
  const flashIds = useChangedKeys(productPage.items, (p) => p.id);

  const summarizeProduct = productPage.items.find((p) => p.id === summarizeProductId);
  const editingProduct = productPage.items.find((p) => p.id === editingProductId) ?? null;
  const categoryName = (product: Product) =>
    vm.categories.find((category) => category.id === product.categoryId)?.name ?? 'No category';
  const closeItemForm = () => setItemForm(null);
  const closeVariantTool = () => setVariantTool(null);

  if (loading) return <ProductsSkeleton isOwner={isOwner} />;
  const pageError = activeSection === 'products' ? productPage.error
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
    <PageLayout title="Product Management">
      <div className="mb-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1">
        {tabBtn('products', 'Products')}
        {tabBtn('categories', 'Categories')}
        {tabBtn('promotions', 'Promotions')}
      </div>

      {activeSection === 'products' && variantViewProduct && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <button
                className="mb-3 inline-flex items-center gap-1.5 rounded-md border-2 border-brand bg-brand-light px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                onClick={() => setProductDetailView(null)}
              >
                ← Back to Product Summary
              </button>
              <h2 className="text-lg font-semibold text-ink-primary">{variantViewProduct.name}</h2>
              <p className="text-xs text-ink-muted">
                {vm.categories.find((c) => c.id === variantViewProduct.categoryId)?.name ?? 'No category'}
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
              {isOwner && !isPharmacy && (
                <button
                  className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
                  disabled={vm.variantsLoading}
                  onClick={() => setVariantTool('grid')}
                >
                  Add sizes and colors
                </button>
              )}
            </div>
          </div>
          <ViewportTable onFitHeightChange={setDetailTableHeight} onRowHeightChange={setDetailRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
            {vm.variantsLoading ? (
              <SkeletonTable
                headers={isOwner ? ['Variant', 'SKU', 'Cost', 'Price', 'Status', 'Actions'] : ['Variant', 'SKU', 'Status', 'Actions']}
                rows={4}
              />
            ) : variantPagination.totalCount === 0 ? (
<TableEmptyState message="No variants for this product yet" />
            ) : (
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Variant</th>
                  <th className="py-3 text-left font-semibold text-ink-muted">SKU</th>
                  {isOwner && <th className="py-3 text-left font-semibold text-ink-muted">Cost</th>}
                  {isOwner && <th className="py-3 text-left font-semibold text-ink-muted">Price</th>}
                  <th className="py-3 text-left font-semibold text-ink-muted">Status</th>
                  <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {variantPagination.pageItems.map((v) => (
                  <tr key={v.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                    <td className="py-3.5 pl-4 font-medium text-ink-primary">
                      <div className="flex items-center gap-3">
                        <VariantThumb url={v.imageUrl} />
                        <div>
                          <p>{variantName(v)}</p>
                          {v.packs.map((p) => (
                            <p key={p.name} className="text-xs font-normal text-ink-muted">{packLabel(p)} · ₱{p.price}</p>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5">
                      {v.sku}
                      {v.barcode && <span className="block text-xs text-ink-muted">Barcode {v.barcode}</span>}
                    </td>
                    {isOwner && (
                      <td className="py-3.5">{v.costPrice != null ? `₱${v.costPrice}` : '-'}</td>
                    )}
                    {isOwner && (
                      <td className="py-3.5">{v.priceOverride != null ? `₱${v.priceOverride}` : '-'}</td>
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
                onClick={() => setProductDetailView(null)}
              >
                ← Back to Product Summary
              </button>
              <h2 className="text-lg font-semibold text-ink-primary">{attributeViewProduct.name} Attributes</h2>
            </div>
          </div>
          <p className="text-xs text-ink-muted mb-3">Extra product details like material or origin</p>
{productPage.error && (
            <div className="mb-3 rounded-lg border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
              {productPage.error}, try refreshing.
            </div>
          )}
          <ViewportTable onFitHeightChange={setDetailTableHeight} onRowHeightChange={setDetailRowHeight}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
            {vm.attributesLoading ? (
              <SkeletonTable
                headers={isOwner ? ['Attribute', 'Value', 'Actions'] : ['Attribute', 'Value']}
                rows={4}
              />
            ) : attributePagination.totalCount === 0 ? (
              <TableEmptyState message="No attributes yet" />
            ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="bg-canvas border-b border-line">
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Attribute</th>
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

      {activeSection === 'products' && !productDetailView && (
        <section ref={catalogSection} aria-label="Products" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
            {isOwner && (
              <button
                type="button"
                className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark"
                onClick={() => setAddingProduct(true)}
              >
                Add Product
              </button>
            )}
          </div>

          {productPage.pageLoading ? (
            viewMode === 'table' ? (
              <SkeletonTable headers={['Product', 'Category', 'Base Price', 'Variants', 'Status']} rows={6} />
            ) : (
              <ProductCardSkeletons />
            )
          ) : productPage.items.length === 0 ? (
            <p className="rounded-lg border border-line bg-white p-8 text-center text-sm text-ink-muted">
              {isOwner ? 'No products yet. Add one to get started.' : 'No products yet.'}
            </p>
          ) : viewMode === 'table' ? (
            <ProductTable
              products={productPage.items}
              categoryName={categoryName}
              flashIds={flashIds}
              onOpen={(product) => setSummarizeProductId(product.id)}
            />
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-4">
              {productPage.items.map((product) => (
                <li key={product.id} className={`min-w-0 rounded-lg ${flashIds.has(product.id) ? 'animate-flash' : ''}`}>
                  <ProductCard
                    product={product}
                    categoryName={categoryName(product)}
                    onOpen={() => setSummarizeProductId(product.id)}
                  />
                </li>
              ))}
            </ul>
          )}

          {productPage.totalCount > 0 && (
            <div className="overflow-hidden rounded-lg border border-line bg-white">
              <Pagination
                page={productPage.page}
                totalPages={productPage.totalPages}
                onPageChange={(page) => {
                  if (page === productPage.page) return;
                  productPage.goToPage(page);
                  catalogSection.current?.scrollIntoView({ block: 'start' });
                }}
                totalCount={productPage.totalCount}
                pageStart={productPage.pageStart}
                pageEnd={productPage.pageEnd}
                loading={productPage.pageLoading}
              />
            </div>
          )}
        </section>
      )}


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
                    ? `${promo.applicableItems.filter((i) => i.scope === 'product').length} product(s), ${promo.applicableItems.filter((i) => i.scope === 'category').length} category(s)`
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

      {activeSection === 'products' && summarizeProduct && !productDetailView && !itemForm && !editingProduct && (
        <ProductSummary
          product={summarizeProduct}
          categoryName={categoryName(summarizeProduct)}
          variants={vm.variants}
          attributes={vm.attributes}
          variantsLoading={vm.variantsLoading}
          attributesLoading={vm.attributesLoading}
          variantsError={vm.variantsError}
          attributesError={vm.attributesError}
          onRetry={vm.retryDetails}
          onClose={() => {
            setSummarizeProductId(null);
            const card = catalogSection.current?.querySelector<HTMLButtonElement>(
              `[data-product-id="${CSS.escape(summarizeProduct.id)}"]`,
            );
            card?.focus({ preventScroll: true });
          }}
          onViewVariants={() => setProductDetailView({ kind: 'variants', product: summarizeProduct })}
          onViewAttributes={() => setProductDetailView({ kind: 'attributes', product: summarizeProduct })}
          onEditProduct={isOwner ? () => setEditingProductId(summarizeProduct.id) : undefined}
          onAddVariant={isOwner ? () => setItemForm({ kind: 'variant', productId: summarizeProduct.id }) : undefined}
          onAddAttribute={isOwner ? () => setItemForm({ kind: 'attribute', productId: summarizeProduct.id }) : undefined}
        />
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

      {isOwner && (addingProduct || editingProduct) && (
        <Modal
          title={editingProduct ? 'Edit Product' : 'Add Product'}
          size="lg"
          onClose={() => {
            setAddingProduct(false);
            setEditingProductId(null);
          }}
        >
          <ProductForm
            categories={vm.categories}
            isOwner={isOwner}
            onSubmit={async (data) => {
              await vm.createProduct(data);
              await productPage.reset();
              setAddingProduct(false);
            }}
            editingProduct={editingProduct}
            onUpdate={async (id, data) => {
              await vm.updateProduct(id, data);
              setSummarizeProductId(null);
              await productPage.reset();
              setEditingProductId(null);
            }}
            onCancelEdit={() => setEditingProductId(null)}
          />
        </Modal>
      )}

      {activeSection === 'products' && isOwner && itemForm?.kind === 'variant' && (
        <Modal title={itemForm.editing ? 'Edit Variant' : 'Add Variant'} onClose={closeItemForm}>
          <VariantForm
            products={vm.products}
            productId={itemForm.productId}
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

      {variantViewProduct && variantTool === 'grid' && (
        <Modal title={`Sizes and colors, ${variantViewProduct.name}`} size="lg" onClose={closeVariantTool}>
          <OptionGridForm
            product={variantViewProduct}
            variants={vm.variants}
            onSubmit={async (inputs) => {
              await vm.createVariants(variantViewProduct.id, inputs);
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
        <Modal title={itemForm.editing ? 'Edit Custom Attribute' : 'Add Custom Attribute'} onClose={closeItemForm}>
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
