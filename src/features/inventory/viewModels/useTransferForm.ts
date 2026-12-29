import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { SKUS_KEY, fetchSkusPage } from '../../products/models/productsApi';
import { variantName } from '../../products/models/productTypes';
import type { Transfer, TransferInput } from '../models/transferTypes';

const PAGE_SIZE = 50;

/** One SKU the sending branch can send. */
export interface TransferItemRow {
  id: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  /** What the sending branch has; null when it is not known yet. */
  stock: number | null;
}

/** A SKU with how many go. The text is empty while someone is typing. */
type Line = TransferItemRow & { quantity: string };

export const useTransferForm = (initial?: Transfer, lockedFromBranchId?: string | null) => {
  const [fromBranchId, setFrom] = useState(initial?.fromBranchId ?? lockedFromBranchId ?? '');
  const [toBranchId, setToBranchId] = useState(initial?.toBranchId ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [search, setSearchText] = useState('');
  const [onlyChosen, setOnlyChosen] = useState(Boolean(initial));
  const [lines, setLines] = useState<Line[]>(() =>
    (initial?.items ?? []).map((i) => ({
      id: i.productVariantId,
      name: `${i.productName}${i.variantLabel ? `, ${i.variantLabel}` : ''}`,
      sku: i.productSku,
      imageUrl: null,
      stock: null,
      quantity: String(i.quantity),
    })),
  );

  const text = useDebounced(search.trim());
  const list = useInfiniteQuery({
    queryKey: [SKUS_KEY, 'transfer', fromBranchId, text],
    queryFn: ({ pageParam }) => fetchSkusPage(pageParam, { search: text, status: 'active', branchId: fromBranchId }, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last, _all, page) => (page * PAGE_SIZE < last.total ? page + 1 : undefined),
    enabled: Boolean(fromBranchId),
    // while searching the old rows stay, but never those of another branch: the stock would be wrong
    placeholderData: (old, query) => (query?.queryKey[2] === fromBranchId ? old : undefined),
  });

  // a product without a SKU is in the list too, with no id
  const rows = (list.data?.pages ?? []).flatMap((p) => p.items).flatMap<TransferItemRow>((r) =>
    r.id === null
      ? []
      : [{ id: r.id, name: `${r.productName}${r.size || r.color ? `, ${variantName(r)}` : ''}`, sku: r.sku ?? '', imageUrl: r.imageUrl, stock: r.stock }],
  );
  const listed = new Map(rows.map((r) => [r.id, r]));
  const chosen = lines.map((l) => ({ ...l, ...listed.get(l.id) }));
  const counted = chosen.filter((l) => Number(l.quantity) > 0);
  const quantityOf = (id: string) => lines.find((l) => l.id === id)?.quantity ?? '';

  const chooseFrom = (id: string) => {
    setFrom(id);
    if (id === toBranchId) setToBranchId('');
    setLines((prev) => prev.map((l) => ({ ...l, stock: null }))); // counted in the other branch
  };

  const type = (row: TransferItemRow, value: string) => {
    const quantity = value.replace(/\D/g, '').slice(0, 6);
    setLines((prev) =>
      prev.some((l) => l.id === row.id) ? prev.map((l) => (l.id === row.id ? { ...l, quantity } : l)) : [...prev, { ...row, quantity }],
    );
  };

  /** Takes a row out when nothing is left of it. */
  const settle = (id: string) => setLines((prev) => prev.filter((l) => l.id !== id || Number(l.quantity) > 0));

  const step = (row: TransferItemRow, by: 1 | -1) => {
    type(row, String(Math.max(0, Number(quantityOf(row.id)) + by)));
    settle(row.id);
  };

  const setSearch = (value: string) => {
    setSearchText(value);
    setOnlyChosen(false);
  };

  /** What is wrong, in words, or what to save. */
  const build = (): { problem: string } | { input: TransferInput } => {
    if (!fromBranchId) return { problem: 'Choose the branch that sends the items' };
    if (!toBranchId) return { problem: 'Choose the branch that gets the items' };
    if (fromBranchId === toBranchId) return { problem: 'Choose two different branches' };
    if (counted.length === 0) return { problem: 'Add at least one item' };
    return {
      input: {
        fromBranchId,
        toBranchId,
        notes: notes.trim() || undefined,
        items: counted.map((l) => ({ productVariantId: l.id, quantity: Number(l.quantity) })),
      },
    };
  };

  return {
    fromBranchId, chooseFrom, toBranchId, setToBranchId, notes, setNotes,
    search, setSearch, onlyChosen, setOnlyChosen,
    rows: onlyChosen ? chosen : rows,
    loading: list.isLoading,
    /** The rows do not belong to the text in the search box yet. */
    searching: search.trim() !== text || list.isPlaceholderData || list.isLoading,
    failed: list.isError,
    retry: () => void list.refetch(),
    hasMore: !onlyChosen && list.hasNextPage,
    loadMore: () => { if (list.hasNextPage && !list.isFetching) void list.fetchNextPage(); },
    pagesLoaded: list.data?.pages.length ?? 0,
    quantityOf, step, type, settle,
    skuCount: counted.length,
    pieceCount: counted.reduce((sum, l) => sum + Number(l.quantity), 0),
    build,
  };
};
