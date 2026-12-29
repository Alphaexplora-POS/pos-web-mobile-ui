import { useMemo, useState } from 'react';
import { firstZodMessage, variantSchema } from '../../../shared/validation/schemas';
import { MAX_ATTRIBUTES } from '../models/attributeTypes';
import { buildGrid, skuPrefix, toVariantInput, type OptionCell } from '../models/optionGrid';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';
import { useAttributes } from './useAttributes';

export const MAX_AT_ONCE = 100;
const NO_VARIANTS: ProductVariant[] = [];
/** Photos are kept per variant, and per row or column for all of its variants. */
export const rowPhoto = (name: string) => `row:${name}`;
export const columnPhoto = (name: string) => `column:${name}`;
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
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [uploads, setUploads] = useState(0);
  const prefix = typedPrefix ?? skuPrefix(productName);

  // hidden lists are only offered on products that have them already
  const offered = lists.attributes.filter((a) => a.isActive || own.includes(a.id));
  const inUse = [...own, ...added].flatMap((id) => offered.find((a) => a.id === id) ?? []);
  const grid = useMemo(
    () => buildGrid(inUse.map((a) => ({ attributeId: a.id, name: a.name, unit: a.unit, values: chosen[a.id] ?? [] })), prefix.trim(), variants),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lists.attributes, added, chosen, prefix, variants],
  );
  const isPicked = (cell: OptionCell) => !cell.exists && !skipped.has(cell.key);
  const inheritedPhoto = (row: string, column?: string) => (column && photos[columnPhoto(column)]) || photos[rowPhoto(row)];
  const picked = grid.rows.flatMap((row) => row.cells
    .map((cell, i) => ({ cell, photo: photos[cell.key] ?? inheritedPhoto(row.name, grid.columns[i]) }))
    .filter(({ cell }) => isPicked(cell)));

  return {
    lists, offered, inUse, chosen, prefix, setPrefix, cost, setCost, price, setPrice, grid, isPicked, photos, inheritedPhoto,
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
    setPhoto: (key: string, url: string | null) =>
      setPhotos(({ [key]: _old, ...rest }) => (url ? { ...rest, [key]: url } : rest)),
    onUpload: (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1)),
    /** The variants to save, or what is wrong with them. */
    read: (): { inputs: CreateVariantInput[]; problem?: string } => {
      if (uploads) return { inputs: [], problem: 'Please wait for the photos to finish uploading' };
      const inputs = picked.map(({ cell, photo }) => toVariantInput(cell, amount(cost), amount(price), photo));
      const wrong = inputs.map((input) => variantSchema.safeParse(input)).find((check) => !check.success);
      return { inputs, problem: wrong?.error && firstZodMessage(wrong.error) };
    },
  };
};

export type VariantGrid = ReturnType<typeof useVariantGrid>;
