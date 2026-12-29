import { useMemo, useState } from 'react';
import { errorMessage, useResource } from '../../../shared/hooks/useResource';
import { rangeText } from '../models/branchStock';
import { fetchProductVariantStock } from '../models/inventoryApi';
import type { InventoryVariant, ReorderPointsInput } from '../models/inventoryTypes';

interface Options {
  productIds: string[];
  variantIds?: string[];
  branches: { id: string }[];
  defaultBranchId: string | null;
  onSubmit: (input: ReorderPointsInput) => Promise<void>;
  onDone: () => void;
}

/** The API takes this many variants at a time. */
const MAX_ITEMS = 500;

export const useReorderPoints = ({ productIds, variantIds, branches, defaultBranchId, onSubmit, onDone }: Options) => {
  /** '' = all branches. */
  const [branchId, setBranchId] = useState(defaultBranchId ?? (branches.length === 1 ? branches[0].id : ''));
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [setAllValue, setSetAllValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useResource(
    `/inventory/products/variants?ids=${productIds.join(',')}&branch=`,
    () => fetchProductVariantStock(productIds),
    { staleTime: 0 },
  );
  const groups = useMemo(() => {
    const only = variantIds ? new Set(variantIds) : null;
    return (query.data?.products ?? [])
      .map((product) => ({ product, variants: product.variants.filter((v) => !only || only.has(v.id)) }))
      .filter((g) => g.variants.length > 0);
  }, [query.data, variantIds]);
  const variants = useMemo(() => groups.flatMap((g) => g.variants), [groups]);

  const chosen = new Set(branchId ? [branchId] : branches.map((b) => b.id));
  const stocksOf = (v: InventoryVariant) => v.stocks.filter((s) => chosen.has(s.branchId));
  /** Per branch, like the reorder point: "8 to 60". */
  const onHand = (v: InventoryVariant): string => rangeText(stocksOf(v).map((s) => s.quantity));
  /** What is saved now; null when the branches differ. */
  const savedPoint = (v: InventoryVariant): number | null => {
    const points = new Set(stocksOf(v).map((s) => s.reorderPoint));
    return points.size > 1 ? null : [...points][0] ?? 0;
  };
  const changed = variants.filter((v) => (edits[v.id] ?? '') !== '' && Number(edits[v.id]) !== savedPoint(v));

  /** Numbers typed for one branch are not meant for the next one. */
  const chooseBranch = (id: string) => {
    setBranchId(id);
    setEdits({});
  };

  const save = async () => {
    if (saving || changed.length === 0) return;
    if (changed.length > MAX_ITEMS) return setError(`Save at most ${MAX_ITEMS} at a time. Tick fewer products.`);
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        branchIds: [...chosen],
        items: changed.map((v) => ({ productVariantId: v.id, reorderPoint: Number(edits[v.id]) })),
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return {
    branchId, chooseBranch, perBranch: chosen.size > 1, groups, variants, onHand, savedPoint, edits, changed, saving, error, save,
    edit: (variantId: string, value: string) => setEdits((e) => ({ ...e, [variantId]: value })),
    setAllValue, setSetAllValue,
    applyToAll: () => setEdits(Object.fromEntries(variants.map((v) => [v.id, setAllValue]))),
    hasVaried: variants.some((v) => savedPoint(v) === null),
    loading: !query.data,
    loadError: query.data ? null : errorMessage(query.error),
    reload: () => void query.refetch(),
  };
};
