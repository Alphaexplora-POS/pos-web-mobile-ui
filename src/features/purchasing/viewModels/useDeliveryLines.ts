import { useEffect, useState } from 'react';
import type { PurchaseOrderDetail, PurchaseOrderItem, ReceiveLine } from '../models/purchaseOrderTypes';

/** A part of what arrived for one item. Items with an expiry date have one part per date. */
export interface DeliveryPart {
  key: number;
  qty: string;
  expiryDate: string;
  batchNumber: string;
}

let nextKey = 1;
const newPart = (qty: number): DeliveryPart => ({ key: nextKey++, qty: qty > 0 ? String(qty) : '', expiryDate: '', batchNumber: '' });

export const remainingOf = (i: PurchaseOrderItem): number => Math.max(0, i.expectedQty - i.receivedQty);

/** What arrives today, per item. Starts with everything still expected. */
export const useDeliveryLines = (order: PurchaseOrderDetail | undefined) => {
  const [parts, setParts] = useState<Record<string, DeliveryPart[]>>({});

  useEffect(() => {
    if (order) setParts(Object.fromEntries(order.items.map((i) => [i.id, [newPart(remainingOf(i))]])));
  }, [order]);

  const partsOf = (itemId: string): DeliveryPart[] => parts[itemId] ?? [];
  const arrivingOf = (itemId: string): number => partsOf(itemId).reduce((sum, p) => sum + (Number(p.qty) || 0), 0);

  const patch = (itemId: string, key: number, change: Partial<DeliveryPart>) =>
    setParts((all) => ({ ...all, [itemId]: (all[itemId] ?? []).map((p) => (p.key === key ? { ...p, ...change } : p)) }));

  /** The new part starts with what is not yet entered: change 150 to 50, and it says 100. */
  const addPart = (item: PurchaseOrderItem) =>
    setParts((all) => ({ ...all, [item.id]: [...(all[item.id] ?? []), newPart(remainingOf(item) - arrivingOf(item.id))] }));

  const removePart = (itemId: string, key: number) =>
    setParts((all) => ({ ...all, [itemId]: (all[itemId] ?? []).filter((p) => p.key !== key) }));

  /** The lines to send, or the first thing to correct. */
  const collect = (): { lines: ReceiveLine[] } | { problem: string } => {
    const lines: ReceiveLine[] = [];
    for (const item of order?.items ?? []) {
      const arrived = partsOf(item.id).filter((p) => Number(p.qty) > 0);
      if (arrivingOf(item.id) > remainingOf(item)) return { problem: `${item.productSku}: only ${remainingOf(item)} still expected` };
      for (const p of arrived) {
        if (item.trackExpiry && !p.expiryDate) return { problem: `Enter the expiry date of ${item.productSku}` };
        lines.push({
          id: item.id,
          receivedQty: Number(p.qty),
          ...(item.trackExpiry ? { batchNumber: p.batchNumber.trim() || undefined, expiryDate: p.expiryDate } : {}),
        });
      }
    }
    return lines.length ? { lines } : { problem: 'Enter how much arrived for at least one item' };
  };

  return { partsOf, arrivingOf, patch, addPart, removePart, collect };
};

export type DeliveryLines = ReturnType<typeof useDeliveryLines>;
