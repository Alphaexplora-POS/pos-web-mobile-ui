import type {
  Category,
  CreateProductInput,
  CreatePromoInput,
  CreateVariantInput,
  Product,
  ProductAttribute,
  ProductVariant,
  Promotion,
  ProductFilters,
  SkuFilters,
  SkuRow,
} from './productTypes';
import type { BulkResult, BulkRow } from './bulkProducts';
import { apiRequest, invalidateCache, getCache } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import { SERVER_PAGE_SIZE, toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';

const CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 5 * 60_000 };
const DETAIL_CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 60_000 };

export const PRODUCTS_KEY = 'products';
export const SKUS_KEY = 'skus';

export const invalidateProductCaches = (): void => {
  void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
  void queryClient.invalidateQueries({ queryKey: [SKUS_KEY] });
  invalidateCache('GET /catalog/products');
  invalidateCache('GET /catalog/categories');
  invalidateCache('GET /promotion/promotions');
};

export const invalidateVariantCache = (productId: string): void => {
  invalidateCache(`GET /catalog/products/${productId}/variants`);
};

export const invalidateAttributeCache = (productId: string): void => {
  invalidateCache(`GET /catalog/products/${productId}/attributes`);
};

interface RawCategory {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
  scPwdEligible?: boolean | null;
}

interface RawProduct {
  id: string;
  tenantId: string;
  categoryId: string;
  name: string;
  description: string | null;
  basePrice: number | string;
  imageUrl: string | null;
  hasVariants: boolean;
  isActive: boolean;
  scPwdEligible?: boolean | null;
  vatExempt?: boolean;
  genericName?: string | null;
  requiresPrescription?: boolean;
  trackExpiry?: boolean;
  createdAt: string;
  updatedAt: string;
  variants?: RawVariant[];
  attributes?: RawAttribute[];
}

interface RawVariant {
  id: string;
  productId: string;
  sku: string;
  barcode?: string | null;
  label: string | null;
  size: string | null;
  color: string | null;
  priceOverride: number | string | null;
  costPrice: number | string | null;
  imageUrl?: string | null;
  packs?: { name: string; size: number; price: number | string; barcode: string | null }[];
  isActive: boolean;
  createdAt: string;
}

interface RawAttribute {
  id: string;
  productId: string;
  attributeKey: string;
  attributeValue: string;
}

const toCategory = (raw: RawCategory): Category => ({
  id: raw.id,
  name: raw.name,
  parentId: raw.parentId,
  isActive: raw.isActive,
  scPwdEligible: raw.scPwdEligible ?? null,
});

const toProduct = (raw: RawProduct): Product => ({
  id: raw.id,
  name: raw.name,
  description: raw.description ?? '',
  basePrice: Number(raw.basePrice),
  imageUrl: raw.imageUrl ?? undefined,
  categoryId: raw.categoryId,
  isActive: raw.isActive,
  scPwdEligible: raw.scPwdEligible ?? null,
  vatExempt: raw.vatExempt ?? false,
  genericName: raw.genericName ?? undefined,
  requiresPrescription: raw.requiresPrescription ?? false,
  trackExpiry: raw.trackExpiry ?? false,
  variantCount: raw.variants ? raw.variants.length : undefined,
});

const toVariant = (raw: RawVariant): ProductVariant => ({
  id: raw.id,
  productId: raw.productId,
  sku: raw.sku,
  barcode: raw.barcode ?? undefined,
  size: raw.size ?? undefined,
  color: raw.color ?? undefined,
  costPrice: raw.costPrice != null ? Number(raw.costPrice) : undefined,
  priceOverride: raw.priceOverride != null ? Number(raw.priceOverride) : undefined,
  imageUrl: raw.imageUrl ?? null,
  packs: (raw.packs ?? []).map((p) => ({ ...p, price: Number(p.price) })),
  isActive: raw.isActive,
});

const toAttribute = (raw: RawAttribute): ProductAttribute => ({
  id: raw.id,
  productId: raw.productId,
  attributeKey: raw.attributeKey,
  attributeValue: raw.attributeValue,
});

const toPromotion = (raw: Promotion & { applicableItems?: Promotion['applicableItems'] }): Promotion => ({
  id: raw.id,
  name: raw.name,
  promoType: raw.promoType,
  config: raw.config,
  isStackable: raw.isStackable,
  isActive: raw.isActive,
  startDate: raw.startDate,
  endDate: raw.endDate,
  applicableItems: raw.applicableItems ?? [],
});

export const getCachedCategories = (): Category[] => {
  const data = getCache<{ categories: RawCategory[] }>(
    'GET /catalog/categories?limit=100',
  );
  return (data?.categories ?? []).map(toCategory);
};

export const fetchCategories = async (): Promise<Category[]> => {
  const data = await apiRequest<{
    categories: RawCategory[];
  }>('/catalog/categories?limit=100', CACHE_OPTIONS);
  return (data.categories ?? []).map(toCategory);
};

export const fetchCategoriesPage = async (page: number, limit: number = SERVER_PAGE_SIZE): Promise<ServerPage<Category>> => {
  const data = await apiRequest<{
    categories: RawCategory[];
  }>(`/catalog/categories?page=${page}&limit=${limit}&sortDirection=asc`);
  const categories = (data.categories ?? []).map(toCategory);
  return toServerPage<Category>({ ...data, categories }, 'categories');
};

export const createCategory = async (name: string, parentId: string | null, scPwdEligible: boolean | null): Promise<Category> => {
  const data = await apiRequest<RawCategory>(
    '/catalog/categories',
    {
      method: 'POST',
      body: JSON.stringify({ name, parentId, scPwdEligible }),
    },
  );
  invalidateProductCaches();
  return toCategory(data);
};

export const updateCategory = async (id: string, name: string, parentId: string | null, scPwdEligible: boolean | null): Promise<Category> => {
  const data = await apiRequest<RawCategory>(
    `/catalog/categories/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ name, parentId, scPwdEligible }),
    },
  );
  invalidateProductCaches();
  return toCategory(data);
};

export const setCategoryActive = async (id: string, isActive: boolean): Promise<void> => {
  await apiRequest<unknown>(`/catalog/categories/${id}/${isActive ? 'activate' : 'deactivate'}`, {
    method: 'POST',
  });
  invalidateProductCaches();
};

export const getCachedProducts = (): Product[] => {
  const data = getCache<{ products: RawProduct[] }>('GET /catalog/products?limit=100');
  return (data?.products ?? []).map(toProduct);
};

export const fetchProducts = async (branchId?: string | null): Promise<Product[]> => {
  const params = new URLSearchParams({ limit: '100' });
  if (branchId) params.set('branch_id', branchId);
  const data = await apiRequest<{ products: RawProduct[] }>(`/catalog/products?${params.toString()}`, CACHE_OPTIONS);
  return (data.products ?? []).map(toProduct);
};

export const fetchProductsPage = async (
  page: number,
  branchId?: string | null,
  limit: number = SERVER_PAGE_SIZE,
  filters?: ProductFilters,
): Promise<ServerPage<Product>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), sortDirection: 'asc' });
  if (branchId) params.set('branch_id', branchId);
  if (filters?.search) params.set('search', filters.search);
  if (filters?.categoryId) params.set('categoryId', filters.categoryId);
  if (filters && filters.status !== 'all') params.set('is_active', String(filters.status === 'active'));
  const data = await apiRequest<{ products: RawProduct[] }>(`/catalog/products?${params.toString()}`);
  const products = (data.products ?? []).map(toProduct);
  return toServerPage<Product>({ ...data, products }, 'products');
};

export const fetchProduct = async (id: string): Promise<Product> => toProduct(await apiRequest<RawProduct>(`/catalog/products/${id}`));

/** All rows are saved, or none. With `dryRun` they are only checked. */
export const bulkAddProducts = async (rows: BulkRow[], branchId: string | undefined, dryRun: boolean): Promise<BulkResult> => {
  const result = await apiRequest<BulkResult>('/catalog/products/bulk', { method: 'POST', body: JSON.stringify({ dryRun, branchId, rows }) });
  if (result.saved) {
    invalidateProductCaches();
    invalidateCache('GET /inventory'); // opening stock
  }
  return result;
};

export const createProduct = async (input: CreateProductInput): Promise<Product> => {
  const data = await apiRequest<RawProduct>('/catalog/products', {
    method: 'POST',
    body: JSON.stringify({
      categoryId: input.categoryId,
      name: input.name,
      description: input.description,
      basePrice: input.basePrice,
      imageUrl: input.imageUrl,
      scPwdEligible: input.scPwdEligible,
      vatExempt: input.vatExempt,
      genericName: input.genericName,
      requiresPrescription: input.requiresPrescription,
      trackExpiry: input.trackExpiry,
    }),
  });
  invalidateProductCaches();
  return toProduct(data);
};

export const updateProduct = async (id: string, input: Partial<CreateProductInput>): Promise<Product> => {
  const data = await apiRequest<RawProduct>(`/catalog/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  invalidateProductCaches();
  return toProduct(data);
};

export const setProductActive = async (id: string, isActive: boolean): Promise<void> => {
  await apiRequest<unknown>(`/catalog/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  invalidateProductCaches();
};

export const uploadProductImage = async (file: File): Promise<string> => {
  const form = new FormData();
  form.append('image', file);
  const data = await apiRequest<{ imageUrl: string }>('/catalog/products/image', {
    method: 'POST',
    body: form,
  });
  return data.imageUrl;
};

/** Variant images use the same upload endpoint as product images (POS-BE-03: variants store the returned URL). */
export const uploadVariantImage = uploadProductImage;

export const fetchVariants = async (productId: string): Promise<ProductVariant[]> => {
  const data = await apiRequest<{ data: RawVariant[] }>(
    `/catalog/products/${productId}/variants`,
    DETAIL_CACHE_OPTIONS,
  );
  return (Array.isArray(data) ? data : data.data ?? []).map(toVariant);
};

/** One row per SKU, sorted by product. */
export const fetchSkusPage = async (
  page: number,
  filters: SkuFilters,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<SkuRow>> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), status: filters.status });
  if (filters.search) params.set('search', filters.search);
  if (filters.categoryId) params.set('categoryId', filters.categoryId);
  if (filters.branchId) params.set('branchId', filters.branchId);
  return toServerPage<SkuRow>(await apiRequest<{ variants: SkuRow[] }>(`/catalog/variants?${params.toString()}`), 'variants');
};

export const createVariant = async (productId: string, input: CreateVariantInput & { branchId: string }): Promise<ProductVariant> => {
  const data = await apiRequest<RawVariant>(`/catalog/products/${productId}/variants`, {
    method: 'POST',
    body: JSON.stringify({
      branchId: input.branchId,
      sku: input.sku,
      barcode: input.barcode,
      size: input.size,
      color: input.color,
      priceOverride: input.priceOverride,
      costPrice: input.costPrice,
      imageUrl: input.imageUrl,
      packs: input.packs,
    }),
  });
  invalidateProductCaches();
  invalidateVariantCache(productId);
  return toVariant(data);
};

/** Saves all of them, or none. */
export const createVariants = async (productId: string, variants: CreateVariantInput[]): Promise<void> => {
  await apiRequest(`/catalog/products/${productId}/variants/bulk`, { method: 'POST', body: JSON.stringify({ variants }) });
  invalidateProductCaches();
  invalidateVariantCache(productId);
};

export const updateVariant = async (productId: string, variantId: string, input: Partial<CreateVariantInput>): Promise<ProductVariant> => {
  const data = await apiRequest<RawVariant>(`/catalog/products/${productId}/variants/${variantId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  invalidateProductCaches();
  invalidateVariantCache(productId);
  return toVariant(data);
};

export const setVariantActive = async (productId: string, variantId: string, isActive: boolean): Promise<void> => {
  await apiRequest<unknown>(`/catalog/products/${productId}/variants/${variantId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  invalidateProductCaches();
  invalidateVariantCache(productId);
};

export const fetchAttributes = async (productId: string): Promise<ProductAttribute[]> => {
  const data = await apiRequest<{ data: RawAttribute[] }>(
    `/catalog/products/${productId}/attributes`,
    DETAIL_CACHE_OPTIONS,
  );
  return (Array.isArray(data) ? data : data.data ?? []).map(toAttribute);
};

export const createAttribute = async (productId: string, attributeKey: string, attributeValue: string): Promise<ProductAttribute> => {
  const data = await apiRequest<RawAttribute>(`/catalog/products/${productId}/attributes`, {
    method: 'POST',
    body: JSON.stringify({ attributeKey, attributeValue }),
  });
  invalidateAttributeCache(productId);
  return toAttribute(data);
};

export const updateAttribute = async (productId: string, id: string, attributeKey: string, attributeValue: string): Promise<ProductAttribute> => {
  const data = await apiRequest<RawAttribute>(`/catalog/products/${productId}/attributes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ attributeKey, attributeValue }),
  });
  invalidateAttributeCache(productId);
  return toAttribute(data);
};

export const getCachedPromotions = (): Promotion[] => {
  const cached = getCache<{ promotions: Promotion[] }>('GET /promotion/promotions?limit=100');
  return (cached?.promotions ?? []).map(toPromotion);
};

export const fetchPromotions = async (): Promise<Promotion[]> => {
  const data = await apiRequest<{ promotions: Promotion[] }>('/promotion/promotions?limit=100', CACHE_OPTIONS);
  return (data.promotions ?? []).map(toPromotion);
};

export const fetchPromotionsPage = async (
  page: number,
  isActive?: boolean,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<Promotion>> => {
  const query = isActive === undefined ? '' : `&is_active=${isActive}`;
  const data = await apiRequest<{ promotions: Promotion[] }>(
    `/promotion/promotions?page=${page}&limit=${limit}&sortDirection=asc${query}`,
  );
  const promotions = (data.promotions ?? []).map(toPromotion);
  return toServerPage<Promotion>({ ...data, promotions }, 'promotions');
};

export const createPromotion = async (input: CreatePromoInput): Promise<Promotion> => {
  const data = await apiRequest<{ id: string; isActive: boolean }>('/promotion/promotions', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      promoType: input.promoType,
      config: input.config,
      isStackable: input.isStackable,
      isActive: input.isActive,
      startDate: input.startDate ?? undefined,
      endDate: input.endDate ?? undefined,
      applicableItems: input.applicableItems,
    }),
  });
  invalidateProductCaches();
  return {
    id: data.id,
    name: input.name,
    promoType: input.promoType,
    config: input.config,
    isStackable: input.isStackable,
    isActive: data.isActive,
    startDate: input.startDate ?? undefined,
    endDate: input.endDate ?? undefined,
    applicableItems: input.applicableItems.map((item) => ({
      id: '',
      scope: item.scope,
      productId: item.productId,
      categoryId: item.categoryId,
    })),
  };
};

export const updatePromotion = async (id: string, input: CreatePromoInput): Promise<void> => {
  await apiRequest<unknown>(`/promotion/promotions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: input.name,
      promoType: input.promoType,
      config: input.config,
      isStackable: input.isStackable,
      isActive: input.isActive,
      startDate: input.startDate,
      endDate: input.endDate,
      applicableItems: input.applicableItems,
    }),
  });
  invalidateProductCaches();
};

export const setPromotionActive = async (id: string, isActive: boolean): Promise<void> => {
  await apiRequest<unknown>(`/promotion/promotions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  invalidateProductCaches();
};