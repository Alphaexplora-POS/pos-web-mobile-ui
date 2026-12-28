import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { fetchProductsPage } from '../models/productsApi';
import type { Category, CreatePromoInput, Product, Promotion, PromoType } from '../models/productTypes';

const CATALOG_PAGE_SIZE = 100;
const NAME_LIMIT = 120;

export type PromoErrors = { value?: string; items?: string; dates?: string };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dateOnly = (value?: string | null) => (value ? String(value).slice(0, 10) : '');
const toggled = (ids: string[], change: string[], on: boolean) =>
  on ? [...new Set([...ids, ...change])] : ids.filter((id) => !change.includes(id));

const initialValue = (promo?: Promotion) =>
  String(promo?.config.percentOff ?? promo?.config.fixedAmountOff ?? promo?.config.bundlePrice ?? '');

const initialBundle = (promo?: Promotion): Record<string, number> => {
  const items = promo?.promoType === 'bundle' && Array.isArray(promo.config.bundleItems) ? promo.config.bundleItems : [];
  return Object.fromEntries(
    (items as { productId: string; quantity: number }[]).map((i) => [i.productId, Number(i.quantity) || 0]),
  );
};

const idsOf = (promo: Promotion | undefined, scope: 'product' | 'category') =>
  (promo?.applicableItems ?? []).flatMap((i) => {
    const id = scope === 'product' ? i.productId : i.categoryId;
    return i.scope === scope && id ? [id] : [];
  });

interface Options {
  products: Product[];
  categories: Category[];
  initial?: Promotion;
  isOwner: boolean;
  branchId?: string | null;
}

export const usePromoForm = ({ products, categories, initial, isOwner, branchId }: Options) => {
  const [type, setType] = useState<PromoType>(initial?.promoType ?? 'percentage');
  const [value, setValue] = useState(() => initialValue(initial));
  const [bundle, setBundle] = useState(() => initialBundle(initial));
  const [productIds, setProductIds] = useState(() => idsOf(initial, 'product'));
  const [categoryIds, setCategoryIds] = useState(() => idsOf(initial, 'category'));
  const [onlySome, setOnlySome] = useState((initial?.applicableItems.length ?? 0) > 0);
  const [name, setName] = useState(initial?.name ?? '');
  const [startDate, setStartDate] = useState(dateOnly(initial?.startDate));
  const [endDate, setEndDate] = useState(dateOnly(initial?.endDate));
  const [isActive, setIsActive] = useState(initial?.isActive ?? isOwner);
  const [errors, setErrors] = useState<PromoErrors>({});

  // Every product is loaded, so the search finds all of them and a saved bundle can show its names.
  const [catalog, setCatalog] = useState<Product[]>(products);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stopped = false;
    const load = async () => {
      setCatalogState('loading');
      const all = new Map<string, Product>();
      for (let page = 1; !stopped; page += 1) {
        const result = await fetchProductsPage(page, branchId, CATALOG_PAGE_SIZE);
        result.items.forEach((p) => all.set(p.id, p));
        if (result.items.length === 0 || all.size >= result.total) break;
      }
      if (stopped) return;
      setCatalog([...all.values()]);
      setCatalogState('ready');
    };
    load().catch(() => {
      if (!stopped) setCatalogState('failed');
    });
    return () => {
      stopped = true;
    };
  }, [branchId, attempt]);

  const sortedProducts = useMemo(() => [...catalog].sort((a, b) => a.name.localeCompare(b.name)), [catalog]);
  const productById = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);

  // Each main category is followed by its subcategories.
  const orderedCategories = useMemo(
    () => categories.filter((c) => c.parentId === null).flatMap((p) => [p, ...categories.filter((c) => c.parentId === p.id)]),
    [categories],
  );

  const clearError = (key: keyof PromoErrors) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  const chooseType = (next: PromoType) => {
    setType(next);
    setValue(next === initial?.promoType ? initialValue(initial) : '');
    setErrors({});
  };

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setBundle((prev) => {
      const next = { ...prev, [productId]: quantity };
      if (quantity <= 0) delete next[productId];
      return next;
    });
    clearError('items');
  }, []);

  const toggleProduct = (id: string) => {
    setProductIds((prev) => toggled(prev, [id], !prev.includes(id)));
    clearError('items');
  };

  // A main category brings its subcategories with it.
  const toggleCategory = (id: string) => {
    const family = [id, ...categories.filter((c) => c.parentId === id).map((c) => c.id)];
    setCategoryIds((prev) => toggled(prev, family, !prev.includes(id)));
    clearError('items');
  };

  const isPair = type === 'buy1take1';
  const scoped = isPair || onlySome; // buy 1 take 1 never covers the whole store
  const amount = Number(value) || 0;
  const bundleItems = Object.entries(bundle).map(([productId, quantity]) => ({ productId, quantity }));
  const bundleNames = bundleItems.map((i) => productById.get(i.productId)?.name);
  const namesKnown = bundleNames.every(Boolean);
  const normalPrice = namesKnown
    ? bundleItems.reduce((sum, i) => sum + (productById.get(i.productId)?.basePrice ?? 0) * i.quantity, 0)
    : null;

  const chosenNames = [
    ...categories.filter((c) => categoryIds.includes(c.id) && !(c.parentId && categoryIds.includes(c.parentId))).map((c) => c.name),
    ...productIds.flatMap((id) => productById.get(id)?.name ?? []),
  ];
  const off = isPair ? 'Buy 1 take 1' : type === 'percentage' ? `${amount}% off` : `${formatCurrency(amount)} off`;
  const suggestedName = (() => {
    if (type === 'bundle') return bundleItems.length > 0 && namesKnown ? `${bundleNames.join(' + ')} bundle` : '';
    if (!isPair && amount <= 0) return '';
    if (!scoped || chosenNames.length === 0) return off;
    return `${off} ${chosenNames.length > 2 ? `${chosenNames.length} selected` : chosenNames.join(' and ')}`;
  })().slice(0, NAME_LIMIT);

  const check = (): PromoErrors => {
    const found: PromoErrors = {};
    if (!isPair && amount <= 0) found.value = type === 'bundle' ? 'Enter the bundle price' : 'Enter the discount';
    else if (type === 'percentage' && amount > 100) found.value = 'Enter 100 or less';
    if (type === 'bundle' && bundleItems.length === 0) found.items = 'Add at least one product';
    if (type !== 'bundle' && scoped && productIds.length + categoryIds.length === 0) {
      found.items = 'Choose at least one category or product';
    }
    // a start date that was already saved may be in the past
    if (startDate && startDate !== dateOnly(initial?.startDate) && startDate < today()) {
      found.dates = 'The start date cannot be in the past';
    } else if (startDate && endDate && startDate > endDate) {
      found.dates = 'The end date must be on or after the start date';
    }
    return found;
  };

  /** What to save, or null when something still needs fixing (see `errors`). */
  const buildInput = (): CreatePromoInput | null => {
    const found = check();
    setErrors(found);
    if (Object.values(found).some(Boolean)) return null;
    const changedDate = (now: string, before?: string) => (now === dateOnly(before) ? undefined : now || null);
    return {
      name: name.trim() || suggestedName,
      promoType: type,
      config:
        type === 'percentage'
          ? { percentOff: amount }
          : type === 'fixed'
            ? { fixedAmountOff: amount }
            : isPair
            ? {}
            : {
                bundleRule: `${bundleItems.map((i, n) => `${i.quantity}× ${bundleNames[n]}`).join(', ')} for ${formatCurrency(amount)}`,
                bundlePrice: amount,
                bundleItems,
              },
      isStackable: initial?.isStackable ?? false,
      isActive: isOwner ? isActive : (initial?.isActive ?? false),
      startDate: changedDate(startDate, initial?.startDate),
      endDate: changedDate(endDate, initial?.endDate),
      applicableItems:
        type === 'bundle' || !scoped
          ? []
          : [
              ...categoryIds.map((categoryId) => ({ scope: 'category' as const, categoryId })),
              ...productIds.map((productId) => ({ scope: 'product' as const, productId })),
            ],
    };
  };

  return {
    type, chooseType,
    value, setValue: (next: string) => { setValue(next); clearError('value'); },
    bundleItems, setQuantity, normalPrice, saving: normalPrice === null ? null : normalPrice - amount,
    onlySome, setOnlySome: (next: boolean) => { setOnlySome(next); clearError('items'); },
    productIds, toggleProduct, categoryIds, toggleCategory,
    name, setName, suggestedName, nameLimit: NAME_LIMIT,
    startDate, setStartDate: (next: string) => { setStartDate(next); clearError('dates'); },
    endDate, setEndDate: (next: string) => { setEndDate(next); clearError('dates'); },
    isActive, setIsActive,
    errors, buildInput,
    products: sortedProducts, productById, orderedCategories,
    catalogState, retryCatalog: () => setAttempt((n) => n + 1),
    // the bundle's text needs the product names
    waitingForNames: type === 'bundle' && !namesKnown,
  };
};
