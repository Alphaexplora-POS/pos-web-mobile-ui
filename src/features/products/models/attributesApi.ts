import { apiRequest, invalidateCache } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import type { Attribute, AttributeInput, ProductOption } from './attributeTypes';
import { invalidateProductCaches } from './productsApi';

export const ATTRIBUTES_KEY = 'attributes';

/** Names of variants are shown on many pages: all of them load again. */
const refresh = (): void => {
  void queryClient.invalidateQueries({ queryKey: [ATTRIBUTES_KEY] });
  void queryClient.invalidateQueries({ queryKey: ['product'] });
  void queryClient.invalidateQueries({ queryKey: ['product-variants'] });
  invalidateCache('GET /inventory');
  invalidateProductCaches();
};

export const fetchAttributeLists = async (): Promise<Attribute[]> =>
  (await apiRequest<{ attributes: Attribute[] }>('/catalog/attributes')).attributes;

export const createAttributeList = async ({ name, unit, values }: AttributeInput): Promise<void> => {
  await apiRequest('/catalog/attributes', { method: 'POST', body: JSON.stringify({ name, unit, values: values.map((v) => ({ name: v.name })) }) });
  refresh();
};

export const updateAttributeList = async (id: string, input: Partial<AttributeInput> & { isActive?: boolean }): Promise<void> => {
  await apiRequest(`/catalog/attributes/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  refresh();
};

export const deleteAttributeList = async (id: string): Promise<void> => {
  await apiRequest(`/catalog/attributes/${id}`, { method: 'DELETE' });
  refresh();
};

/** `replaces`: the variants move from that attribute to this one, with their values. */
export const setProductOptions = async (productId: string, options: { attributeId: string; replaces?: string }[]): Promise<ProductOption[]> => {
  const saved = await apiRequest<{ options: ProductOption[] }>(`/catalog/products/${productId}/options`, { method: 'PUT', body: JSON.stringify({ options }) });
  refresh();
  return saved.options;
};
