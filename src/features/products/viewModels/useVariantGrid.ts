import { useMemo, useState } from 'react';
import { firstZodMessage, variantSchema } from '../../../shared/validation/schemas';
import { MAX_ATTRIBUTES } from '../models/attributeTypes';
import { buildGrid, skuPrefix, toVariantInput } from '../models/optionGrid';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';
import { useAttributes } from './useAttributes';

export const MAX_AT_ONCE = 100;
const NO_VARIANTS: ProductVariant[] = [];
const amount = (text: string) => (text === '' ? undefined : Number(text));

/** Choose attributes, tick values, untick what is not sold: the variants to add. product: null while it is being made. */
export const useVariantGrid = (productName: string, product: Product | null = null, variants: ProductVariant[] = NO_VARIANTS) => {
  const lists = useAttributes();
  const own = product?.options.map((o) => o.attributeId) ?? [];
  const [added, setAdded] = useState<string[]>([]);
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [typedPrefix, setPrefix] = useState<string | null>(null); // follows the name until it is typed over
  const [cost, setCost] = useState('');
  const [price, setPrice] = useState('');
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const prefix = typedPrefix ?? skuPrefix(productName);

  // hidden lists are only offered on products that have them already
  const offered = lists.attributes.filter((a) => a.isActive || own.includes(a.id));
  const inUse = [...own, ...added].flatMap((id) => offered.find((a) => a.id === id) ?? []);
  const grid = useMemo(
    () => buildGrid(inUse.map((a) => ({ attributeId: a.id, name: a.name, unit: a.unit, values: chosen[a.id] ?? [] })), prefix.trim(), variants),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lists.attributes, added, chosen, prefix, variants],
  );
  const picked = grid.rows.flatMap((row) => row.cells).filter((cell) => !cell.exists && !skipped.has(cell.key));

  return {
    lists, offered, inUse, chosen, prefix, setPrefix, cost, setCost, price, setPrice, grid, skipped,
    isOwn: (id: string) => own.includes(id),
    isFull: inUse.length >= MAX_ATTRIBUTES,
    count: picked.length,
    tooMany: picked.length > MAX_AT_ONCE,
    missing: inUse.filter((a) => !chosen[a.id]?.length),
    toggleAttribute: (id: string) => {
      setAdded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
      setChosen((all) => ({ ...all, [id]: [] }));
    },
    choose: (id: string, values: string[]) => setChosen((all) => ({ ...all, [id]: values })),
    toggleCell: (key: string) =>
      setSkipped((current) => {
        const next = new Set(current);
        if (!next.delete(key)) next.add(key);
        return next;
      }),
    /** The variants to save, or what is wrong with them. */
    read: (): { inputs: CreateVariantInput[]; problem?: string } => {
      const inputs = picked.map((cell) => toVariantInput(cell, amount(cost), amount(price)));
      const wrong = inputs.map((input) => variantSchema.safeParse(input)).find((check) => !check.success);
      return { inputs, problem: wrong?.error && firstZodMessage(wrong.error) };
    },
  };
};

export type VariantGrid = ReturnType<typeof useVariantGrid>;
