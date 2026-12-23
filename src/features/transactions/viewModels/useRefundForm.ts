import { useRef, useState } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import { fetchSaleRefunds } from '../models/transactionsApi';
import { leftToRefund, paidFor } from '../models/refundMath';
import type { RefundDraft, Transaction } from '../models/transactionTypes';

/** Refund form of one sale: which items go back, how many, why. */
export const useRefundForm = (sale: Transaction, onSubmit: (draft: RefundDraft) => Promise<void>, restockByDefault: boolean) => {
  // Always fresh: a cashier may have refunded part of this sale a moment ago.
  const refundsQuery = useResource(`/refund/refunds?sale=${sale.id}`, () => fetchSaleRefunds(sale.id), { staleTime: 0 });
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [restockChoice, setRestockChoice] = useState<Record<string, boolean>>({});
  const [reasonId, setReasonId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Sending the same form again after a lost answer reuses its id, so it is saved once.
  const lastSent = useRef<{ form: string; clientId: string } | null>(null);

  const refunds = refundsQuery.data ?? [];
  const lines = sale.items.map((item) => {
    const id = item.id ?? '';
    const left = leftToRefund(item, refunds);
    const quantity = Math.min(quantities[id] ?? 0, left);
    return { id, item, left, quantity, amount: paidFor(sale, item, quantity), restock: restockChoice[id] ?? restockByDefault };
  });
  const total = Math.round(lines.reduce((sum, l) => sum + l.amount, 0) * 100) / 100;

  const submit = async () => {
    if (submitting) return;
    if (total <= 0) return setError('Choose at least one item to refund');
    if (!reasonId) return setError('Select a reason');
    const items = lines
      .filter((l) => l.quantity > 0)
      .map((l) => ({ transactionItemId: l.id, quantityReturned: l.quantity, restock: l.restock }));
    const form = JSON.stringify({ items, reasonId, notes });
    if (lastSent.current?.form !== form) lastSent.current = { form, clientId: crypto.randomUUID() };
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        clientId: lastSent.current.clientId,
        items,
        reasonId,
        notes: notes.trim() || undefined,
        refundType: lines.every((l) => l.quantity === l.item.quantity) ? 'full' : 'partial',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the refund');
      void refundsQuery.refetch();
    } finally {
      setSubmitting(false);
    }
  };

  return {
    lines,
    refunds,
    total,
    nothingLeft: refundsQuery.isSuccess && lines.every((l) => l.left === 0),
    loading: refundsQuery.isPending,
    loadError: errorMessage(refundsQuery.error),
    setQuantity: (id: string, quantity: number) => setQuantities((q) => ({ ...q, [id]: quantity })),
    setRestock: (id: string, restock: boolean) => setRestockChoice((r) => ({ ...r, [id]: restock })),
    refundAll: () => setQuantities(Object.fromEntries(lines.map((l) => [l.id, l.left]))),
    reasonId,
    setReasonId,
    notes,
    setNotes,
    error,
    submitting,
    submit,
  };
};
