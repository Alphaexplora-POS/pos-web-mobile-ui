import { useState, useEffect, useCallback } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { usePagination } from '../../../shared/hooks/usePagination';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import type { Branch } from '../../../shared/models/branchTypes';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { queryClient } from '../../../shared/models/queryClient';
import type {
  Category,
  CreateProductInput,
  CreatePromoInput,
  CreateVariantInput,
  Product,
  Promotion,
} from '../models/productTypes';
import {
  fetchCategories,
  fetchCategoriesPage,
  getCachedCategories,
  createCategory,
  updateCategory,
  setCategoryActive,
  fetchProducts,
  fetchProductsPage,
  getCachedProducts,
  createProduct,
  updateProduct,
  setProductActive,
  fetchVariants,
  createVariant,
  updateVariant,
  setVariantActive,
  fetchAttributes,
  createAttribute,
  updateAttribute,
  fetchPromotions,
  fetchPromotionsPage,
  getCachedPromotions,
  createPromotion,
  updatePromotion,
  setPromotionActive,
  invalidateProductCaches,
} from '../models/productsApi';
import { notifySuccess } from '../../../shared/utils/notify';

const PRODUCTS_PAGE_SIZE = 20;

interface ProductsViewOptions {
  managerBranchId: string | null;
  tablePageSize: number;
  detailPageSize: number;
  showActivePromotions: boolean;
  detailProductId: string | null;
  detailSection: 'variants' | 'attributes' | null;
}

const variantsKey = (productId: string | null) => ['product-variants', productId] as const;
const attributesKey = (productId: string | null) => ['product-attributes', productId] as const;

export const useProductsViewModel = ({
  managerBranchId,
  tablePageSize,
  detailPageSize,
  showActivePromotions,
  detailProductId,
  detailSection,
}: ProductsViewOptions) => {
  const [categories, setCategories] = useState<Category[]>(getCachedCategories);
  const [products, setProducts] = useState<Product[]>(getCachedProducts);
  const [promotions, setPromotions] = useState<Promotion[]>(getCachedPromotions);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => getCachedCategories().length === 0 || getCachedProducts().length === 0 || getCachedPromotions().length === 0,
  );
  const [error, setError] = useState<string | null>(null);

  const productPage = useServerPagination(
    (page) => fetchProductsPage(page, managerBranchId, PRODUCTS_PAGE_SIZE),
    PRODUCTS_PAGE_SIZE,
    {
      fetchSize: PRODUCTS_PAGE_SIZE,
      deps: [managerBranchId ?? ''],
      queryKey: ['products', managerBranchId ?? '', String(PRODUCTS_PAGE_SIZE)],
      refetchInterval: 90_000,
      showPendingPage: true,
    },
  );
  const categoriesPage = useServerPagination((page) => fetchCategoriesPage(page, tablePageSize), tablePageSize, {
    fetchSize: tablePageSize,
    deps: [tablePageSize],
    queryKey: ['categories', String(tablePageSize)],
    refetchInterval: 90_000,
  });
  const promotionsPage = useServerPagination(
    (page) => fetchPromotionsPage(page, showActivePromotions, tablePageSize),
    tablePageSize,
    {
      fetchSize: tablePageSize,
      deps: [showActivePromotions, tablePageSize],
      queryKey: ['promotions', showActivePromotions ? 'active' : 'inactive', String(tablePageSize)],
      refetchInterval: 90_000,
    },
  );
  const variantQuery = useQuery({
    queryKey: variantsKey(detailProductId),
    queryFn: detailProductId ? () => fetchVariants(detailProductId) : skipToken,
  });
  const attributeQuery = useQuery({
    queryKey: attributesKey(detailProductId),
    queryFn: detailProductId ? () => fetchAttributes(detailProductId) : skipToken,
  });
  const variants = variantQuery.data ?? [];
  const attributes = attributeQuery.data ?? [];
  const variantPagination = usePagination(detailSection === 'variants' ? variants : [], detailPageSize);
  const attributePagination = usePagination(detailSection === 'attributes' ? attributes : [], detailPageSize);

  const load = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const [catData, prodData, promoData] = await Promise.all([
        fetchCategories(),
        fetchProducts(managerBranchId),
        fetchPromotions(),
      ]);
      setCategories(catData);
      setProducts(prodData);
      setPromotions(promoData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [managerBranchId]);

  useEffect(() => {
    load();
  }, [load]);

  const loadBranches = useCallback(async () => {
    try {
      const data = await fetchBranches();
      setBranches(data);
    } catch {
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const retryDetails = () => {
    if (detailProductId) {
      void variantQuery.refetch();
      void attributeQuery.refetch();
    }
  };

  const retry = () => {
    void load();
    productPage.refetch();
    categoriesPage.refetch();
    promotionsPage.refetch();
    retryDetails();
  };

  const handleCreateCategory = async (name: string, parentId: string | null) => {
    await createCategory(name, parentId);
    notifySuccess('Category created');
    invalidateProductCaches();
    void load();
  };

  const handleUpdateCategory = async (id: string, name: string, parentId: string | null) => {
    await updateCategory(id, name, parentId);
    notifySuccess('Category updated');
    invalidateProductCaches();
    void load();
  };

  const handleSetCategoryActive = async (id: string, isActive: boolean) => {
    await setCategoryActive(id, isActive);
    notifySuccess(isActive ? 'Category activated' : 'Category deactivated');
    invalidateProductCaches();
    void load();
  };

  const handleCreateProduct = async (input: CreateProductInput) => {
    const product = await createProduct(input);
    notifySuccess('Product created');
    invalidateProductCaches();
    void load();
    return product;
  };

  const handleUpdateProduct = async (id: string, input: Partial<CreateProductInput>) => {
    await updateProduct(id, input);
    notifySuccess('Product updated');
    invalidateProductCaches();
    void load();
  };

  const handleSetProductActive = async (id: string, isActive: boolean) => {
    await setProductActive(id, isActive);
    notifySuccess(isActive ? 'Product activated' : 'Product deactivated');
    invalidateProductCaches();
    void load();
  };

  const handleCreateVariant = async (productId: string, input: CreateVariantInput) => {
    const branchId = managerBranchId ?? branches[0]?.id;
    if (!branchId) {
      throw new Error('No branch available, select a branch first');
    }
    await createVariant(productId, { ...input, branchId });
    notifySuccess('Variant added');
    void queryClient.invalidateQueries({ queryKey: variantsKey(productId) });
  };

  const handleUpdateVariant = async (productId: string, variantId: string, input: Partial<CreateVariantInput>) => {
    await updateVariant(productId, variantId, input);
    notifySuccess('Variant updated');
    void queryClient.invalidateQueries({ queryKey: variantsKey(productId) });
  };

  const handleSetVariantActive = async (productId: string, variantId: string, isActive: boolean) => {
    await setVariantActive(productId, variantId, isActive);
    notifySuccess(isActive ? 'Variant activated' : 'Variant deactivated');
    void queryClient.invalidateQueries({ queryKey: variantsKey(productId) });
  };

  const handleCreateAttribute = async (productId: string, attributeKey: string, attributeValue: string) => {
    await createAttribute(productId, attributeKey, attributeValue);
    notifySuccess('Attribute added');
    void queryClient.invalidateQueries({ queryKey: attributesKey(productId) });
  };

  const handleUpdateAttribute = async (productId: string, id: string, attributeKey: string, attributeValue: string) => {
    await updateAttribute(productId, id, attributeKey, attributeValue);
    notifySuccess('Attribute updated');
    void queryClient.invalidateQueries({ queryKey: attributesKey(productId) });
  };

  const handleCreatePromotion = async (input: CreatePromoInput) => {
    await createPromotion(input);
    notifySuccess('Promotion created');
    invalidateProductCaches();
    void load();
  };

  const handleUpdatePromotion = async (id: string, input: CreatePromoInput) => {
    await updatePromotion(id, input);
    notifySuccess('Promotion updated');
    invalidateProductCaches();
    void load();
  };

  const handleSetPromotionActive = async (id: string, isActive: boolean) => {
    await setPromotionActive(id, isActive);
    notifySuccess(isActive ? 'Promotion activated' : 'Promotion deactivated');
    invalidateProductCaches();
    void load();
  };

  return {
    categories,
    products,
    productPage,
    categoriesPage,
    promotionsPage,
    promotions,
    variants,
    attributes,
    variantPagination,
    attributePagination,
    variantsLoading: variantQuery.isLoading,
    attributesLoading: attributeQuery.isLoading,
    variantsError: variantQuery.error?.message,
    attributesError: attributeQuery.error?.message,
    branches,
    isLoading,
    error,
    retry,
    retryDetails,
    createCategory: handleCreateCategory,
    updateCategory: handleUpdateCategory,
    setCategoryActive: handleSetCategoryActive,
    createProduct: handleCreateProduct,
    updateProduct: handleUpdateProduct,
    setProductActive: handleSetProductActive,
    createVariant: handleCreateVariant,
    updateVariant: handleUpdateVariant,
    setVariantActive: handleSetVariantActive,
    createAttribute: handleCreateAttribute,
    updateAttribute: handleUpdateAttribute,
    createPromotion: handleCreatePromotion,
    updatePromotion: handleUpdatePromotion,
    setPromotionActive: handleSetPromotionActive,
  };
};
