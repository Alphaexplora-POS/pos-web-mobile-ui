import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { SKUS_KEY, fetchSkusPage } from '../../products/models/productsApi';
import { variantName, type SkuRow } from '../../products/models/productTypes';
import type { Transfer, TransferInput } from '../models/transferTypes';

const RESULTS = 20;

export interface TransferLine {
  productVariantId: string;
  name: string;
  sku: string;
  quantity: string;
  /** What the sending branch has; null when it is not known here. */
  stock: number | null;
}

/** A product without a SKU is in the list too, with no id. */
type StockedSku = SkuRow & { id: string };

const optionOf = (row: Pick<SkuRow, 'size' | 'color'>) => (row.size || row.color ? `, ${variantName(row)}` : '');

export const useTransferForm = (initial?: Transfer, lockedFromBranchId?: string | null) => {
  const [fromBranchId, setFrom] = useState(initial?.fromBranchId ?? lockedFromBranchId ?? '');
  const [toBranchId, setToBranchId] = useState(initial?.toBranchId ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [search, setSearch] = useState('');
  const [lines, setLines] = useState<TransferLine[]>(() =>
    (initial?.items ?? []).map((i) => ({
      productVariantId: i.productVariantId,
      name: `${i.productName}${i.variantLabel ? `, ${i.variantLabel}` : ''}`,
      sku: i.productSku,
      quantity: String(i.quantity),
      stock: null,
    })),
  );

  const text = useDebounced(search.trim());
  const found = useQuery({
    queryKey: [SKUS_KEY, 'pick', fromBranchId, text],
    queryFn: () => fetchSkusPage(1, { search: text, status: 'active', branchId: fromBranchId }, RESULTS),
    enabled: Boolean(fromBranchId && text),
    placeholderData: keepPreviousData,
  });

  const chooseFrom = (id: string) => {
    setFrom(id);
    if (id === toBranchId) setToBranchId('');
    setLines((prev) => prev.map((l) => ({ ...l, stock: null }))); // counted in the other branch
  };

  const add = ({ id, ...row }: StockedSku) => {
    setLines((prev) =>
      prev.some((l) => l.productVariantId === id)
        ? prev
        : [...prev, { productVariantId: id, name: `${row.productName}${optionOf(row)}`, sku: row.sku ?? '', quantity: '1', stock: row.stock }],
    );
    setSearch('');
  };

  /** What is wrong, in words, or what to save. */
  const build = (): { problem: string } | { input: TransferInput } => {
    if (!fromBranchId) return { problem: 'Choose the branch that sends the items' };
    if (!toBranchId) return { problem: 'Choose the branch that gets the items' };
    if (fromBranchId === toBranchId) return { problem: 'Choose two different branches' };
    if (lines.length === 0) return { problem: 'Add at least one item' };
    if (lines.some((l) => Number(l.quantity) < 1)) return { problem: 'Enter a quantity of 1 or more for every item' };
    return {
      input: {
        fromBranchId,
        toBranchId,
        notes: notes.trim() || undefined,
        items: lines.map((l) => ({ productVariantId: l.productVariantId, quantity: Number(l.quantity) })),
      },
    };
  };

  return {
    fromBranchId, chooseFrom, toBranchId, setToBranchId, notes, setNotes,
    search, setSearch,
    searching: search.trim() !== text || (Boolean(text) && found.isFetching),
    searchError: found.error,
    results: text ? (found.data?.items ?? []).filter((row): row is StockedSku => row.id !== null) : [],
    nameOf: (row: SkuRow) => `${row.productName}${optionOf(row)}`,
    lines, add,
    setQuantity: (id: string, quantity: string) =>
      setLines((prev) => prev.map((l) => (l.productVariantId === id ? { ...l, quantity: quantity.replace(/\D/g, '').slice(0, 6) } : l))),
    remove: (id: string) => setLines((prev) => prev.filter((l) => l.productVariantId !== id)),
    build,
  };
};
