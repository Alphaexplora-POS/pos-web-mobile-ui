import { useCallback } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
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
  createCategory,
  updateCategory,
  setCategoryActive,
  fetchProducts,
  fetchProduct,
  createProduct,
  updateProduct,
  setProductActive,
  fetchVariants,
  createVariant,
  createVariants,
  updateVariant,
  setVariantActive,
  fetchAttributes,
  createAttribute,
  updateAttribute,
  fetchPromotions,
  fetchPromotionsPage,
  createPromotion,
  updatePromotion,
  setPromotionActive,
  invalidateProductCaches,
} from '../models/productsApi';
import { ATTRIBUTES_KEY, setProductOptions } from '../models/attributesApi';
import { notifySuccess } from '../../../shared/utils/notify';

interface ProductsViewOptions {
  managerBranchId: string | null;
  tablePageSize: number;
  detailPageSize: number;
  showActivePromotions: boolean;
  detailProductId: string | null;
  detailSection: 'variants' | 'attributes' | null;
}

const productKey = (productId: string | null) => ['product', productId] as const;
const variantsKey = (productId: string | null) => ['product-variants', productId] as const;
const attributesKey = (productId: string | null) => ['product-attributes', productId] as const;

/** A variant can bring a new value to the lists, or a new attribute to its product. */
const refreshVariants = (productId: string) => {
  for (const queryKey of [variantsKey(productId), productKey(productId), [ATTRIBUTES_KEY]]) void queryClient.invalidateQueries({ queryKey });
};

export const useProductsViewModel = ({
  managerBranchId,
  tablePageSize,
  detailPageSize,
  showActivePromotions,
  detailProductId,
  detailSection,
}: ProductsViewOptions) => {
  const categoriesQuery = useResource('/catalog/categories?limit=100', fetchCategories);
  const productsQuery = useResource(`/catalog/products?limit=100&branch=${managerBranchId ?? ''}`, () =>
    fetchProducts(managerBranchId),
  );
  const promotionsQuery = useResource('/promotion/promotions?limit=100', fetchPromotions);
  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const categories: Category[] = categoriesQuery.data ?? [];
  const products: Product[] = productsQuery.data ?? [];
  const promotions: Promotion[] = promotionsQuery.data ?? [];
  const branches: Branch[] = branchesQuery.data ?? [];
  const isLoading = categoriesQuery.isPending || productsQuery.isPending || promotionsQuery.isPending;
  const error = errorMessage(categoriesQuery.error ?? productsQuery.error ?? promotionsQuery.error);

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
  const productQuery = useQuery({
    queryKey: productKey(detailProductId),
    queryFn: detailProductId ? () => fetchProduct(detailProductId) : skipToken,
  });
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

  const { refetch: refetchCategories } = categoriesQuery;
  const { refetch: refetchProducts } = productsQuery;
  const { refetch: refetchPromotions } = promotionsQuery;
  // Saves already clear the API cache and start loading the lists again; this joins that instead of asking twice.
  const load = useCallback(async () => {
    const join = { cancelRefetch: false };
    await Promise.all([refetchCategories(join), refetchProducts(join), refetchPromotions(join)]);
  }, [refetchCategories, refetchProducts, refetchPromotions]);

  const retryDetails = () => {
    if (detailProductId) {
      void productQuery.refetch();
      void variantQuery.refetch();
      void attributeQuery.refetch();
    }
  };

  const retry = () => {
    void load();
    categoriesPage.refetch();
    promotionsPage.refetch();
    retryDetails();
  };

  const handleCreateCategory = async (name: string, parentId: string | null, scPwdEligible: boolean | null) => {
    await createCategory(name, parentId, scPwdEligible);
    notifySuccess('Category created');
    invalidateProductCaches();
    void load();
  };

  const handleUpdateCategory = async (id: string, name: string, parentId: string | null, scPwdEligible: boolean | null) => {
    await updateCategory(id, name, parentId, scPwdEligible);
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
    const count = input.variants?.length ?? 0;
    notifySuccess(count > 1 ? `Product created with ${count} variants` : 'Product created');
    if (count) void queryClient.invalidateQueries({ queryKey: [ATTRIBUTES_KEY] });
    invalidateProductCaches();
    void load();
    return product;
  };

  const handleUpdateProduct = async (id: string, input: Partial<CreateProductInput>) => {
    await updateProduct(id, input);
    notifySuccess('Product updated');
    void queryClient.invalidateQueries({ queryKey: productKey(id) });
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
    refreshVariants(productId);
  };

  const handleCreateVariants = async (productId: string, inputs: CreateVariantInput[]) => {
    await createVariants(productId, inputs);
    notifySuccess(inputs.length === 1 ? 'Variant added' : `${inputs.length} variants added`);
    refreshVariants(productId);
  };

  const handleUpdateVariant = async (productId: string, variantId: string, input: Partial<CreateVariantInput>) => {
    await updateVariant(productId, variantId, input);
    notifySuccess('Variant updated');
    refreshVariants(productId);
  };

  const handleSetOptions = async (productId: string, options: { attributeId: string; replaces?: string }[]) => {
    await setProductOptions(productId, options);
    notifySuccess('Attributes saved');
  };

  const handleSetVariantActive = async (productId: string, variantId: string, isActive: boolean) => {
    await setVariantActive(productId, variantId, isActive);
    notifySuccess(isActive ? 'Variant activated' : 'Variant deactivated');
    void queryClient.invalidateQueries({ queryKey: variantsKey(productId) });
  };

  const handleCreateAttribute = async (productId: string, attributeKey: string, attributeValue: string) => {
    await createAttribute(productId, attributeKey, attributeValue);
    notifySuccess('Detail added');
    void queryClient.invalidateQueries({ queryKey: attributesKey(productId) });
  };

  const handleUpdateAttribute = async (productId: string, id: string, attributeKey: string, attributeValue: string) => {
    await updateAttribute(productId, id, attributeKey, attributeValue);
    notifySuccess('Detail updated');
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
    /** The product that is open. */
    product: productQuery.data,
    productError: productQuery.isError && !productQuery.data ? productQuery.error.message : null,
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
    reload: () => void load(),
    createCategory: handleCreateCategory,
    updateCategory: handleUpdateCategory,
    setCategoryActive: handleSetCategoryActive,
    createProduct: handleCreateProduct,
    updateProduct: handleUpdateProduct,
    setProductActive: handleSetProductActive,
    createVariant: handleCreateVariant,
    createVariants: handleCreateVariants,
    updateVariant: handleUpdateVariant,
    setVariantActive: handleSetVariantActive,
    setProductOptions: handleSetOptions,
    createAttribute: handleCreateAttribute,
    updateAttribute: handleUpdateAttribute,
    createPromotion: handleCreatePromotion,
    updatePromotion: handleUpdatePromotion,
    setPromotionActive: handleSetPromotionActive,
  };
};
