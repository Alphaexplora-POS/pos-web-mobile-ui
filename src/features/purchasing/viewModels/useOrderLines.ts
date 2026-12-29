import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../../../shared/hooks/useResource';
import { fetchSuggestions } from '../models/purchaseOrdersApi';
import type { OrderSuggestion, VariantOption } from '../models/purchaseOrderTypes';

export interface OrderLine {
  key: number;
  optionKey: string;
  qty: string;
  unitCost: string;
  /** Name of the pack it is ordered in; '' = by the piece. */
  pack: string;
  /** Why it was suggested, e.g. "3 left, reorder at 20". Belongs to the chosen branch. */
  hint?: string;
}

let nextKey = 1;
const emptyLine = (): OrderLine => ({ key: nextKey++, optionKey: '', qty: '', unitCost: '', pack: '' });

const hintOf = (s: OrderSuggestion): string =>
  [
    `${s.quantity} left`,
    s.expiredQuantity > 0 && `${s.expiredQuantity} expired`,
    `reorder at ${s.reorderPoint}`,
    s.onOrderQty > 0 && `${s.onOrderQty} on order`,
  ].filter(Boolean).join(', ');

/** In the pack and at the price of the last order, when that pack still exists. */
const toLine = (s: OrderSuggestion, option: VariantOption): OrderLine => {
  const last = s.lastOrder;
  const pack = last && last.packSize > 1 ? option.packs.find((p) => p.name === last.packName && p.size === last.packSize) : undefined;
  const samePack = last && (last.packSize === 1 || pack);
  return {
    ...emptyLine(),
    optionKey: option.key,
    pack: pack?.name ?? '',
    qty: String(Math.ceil(s.suggestedQty / (pack?.size ?? 1))),
    unitCost: samePack ? String(last.unitCost) : '',
    hint: hintOf(s),
  };
};

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** The rows of a new purchase order, and filling them with what is at its reorder point. */
export const useOrderLines = (options: VariantOption[], branchId: string, fillNow: boolean) => {
  const [lines, setLines] = useState<OrderLine[]>([emptyLine()]);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const latestBranch = useRef(branchId);
  latestBranch.current = branchId;

  const patchLine = (key: number, patch: Partial<OrderLine>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const addLine = () => setLines((ls) => [...ls, emptyLine()]);
  const removeLine = (key: number) => setLines((ls) => ls.filter((l) => l.key !== key));

  /** What was low in one branch says nothing about the next one. */
  const branchChanged = () => {
    const dropped = lines.filter((l) => l.hint).length;
    setMessage(dropped ? `The low stock items of the other branch were removed (${dropped}).` : null);
    if (!dropped) return;
    const kept = lines.filter((l) => !l.hint);
    setLines(kept.length ? kept : [emptyLine()]);
  };

  const addLowStock = async () => {
    if (!branchId || adding) return;
    setAdding(true);
    setMessage(null);
    try {
      const { items, total, withoutReorderPoint } = await fetchSuggestions(branchId);
      if (latestBranch.current !== branchId) return;
      const taken = new Set(lines.map((l) => l.optionKey));
      const byVariant = new Map(options.map((o) => [o.productVariantId, o]));
      const needed = items.filter((s) => s.suggestedQty > 0);
      const added = needed.flatMap((s) => {
        const option = byVariant.get(s.productVariantId);
        return option && !taken.has(option.key) ? [toLine(s, option)] : [];
      });
      if (added.length) setLines([...lines.filter((l) => l.optionKey || l.qty || l.unitCost), ...added]);

      const onOrder = items.length - needed.length;
      const parts = [
        added.length ? `${count(added.length, 'item')} added. Check the quantities and costs before saving.` : null,
        !added.length && needed.length ? 'All low stock items are already in this order.' : null,
        onOrder ? `${count(onOrder, 'low item is', 'low items are')} already on another order.` : null,
        total > items.length ? `${total - items.length} more are low. Save this order first, then add the rest.` : null,
        !total && withoutReorderPoint ? `Nothing to suggest. ${count(withoutReorderPoint, 'item has', 'items have')} no reorder point yet: set them in the Stock tab.` : null,
        !total && !withoutReorderPoint ? 'Nothing is at its reorder point in this branch.' : null,
      ];
      setMessage(parts.filter(Boolean).join(' '));
    } catch (err) {
      setMessage(errorMessage(err) ?? 'The low stock items could not be loaded.');
    } finally {
      setAdding(false);
    }
  };

  // opened from the low stock list of the dashboard: filled once the products are known
  const filled = useRef(!fillNow);
  useEffect(() => {
    if (filled.current || !branchId || options.length === 0) return;
    filled.current = true;
    void addLowStock();
  });

  return { lines, patchLine, addLine, removeLine, branchChanged, addLowStock, adding, message };
};
