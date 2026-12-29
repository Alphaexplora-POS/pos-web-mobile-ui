import { useState } from 'react';
import { firstZodMessage, variantSchema } from '../../../shared/validation/schemas';
import { MAX_ATTRIBUTES, type OptionValue } from '../models/attributeTypes';
import { combine, optionsKey, skuPrefix, storeBarcode, type NewVariant } from '../models/newVariants';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';
import { useAttributes } from './useAttributes';

export const MAX_AT_ONCE = 100;
const NO_VARIANTS: ProductVariant[] = [];
/** More rows than this would make the window slow. */
export const MAX_ROWS = 300;
/** The key of a photo that is used for every variant with this value. */
export const sharedPhoto = (option: OptionValue) => `all:${optionsKey([option])}`;
const amount = (text: string) => (text === '' ? undefined : Number(text));

/** What was typed in a row. What is missing follows the fields for all rows. */
interface RowEdit {
  sku?: string;
  barcode?: string;
  cost?: string;
  price?: string;
}

/** Choose attributes, tick values, change or remove rows: the variants to add. product: null while it is being made. */
export const useNewVariants = (productName: string, product: Product | null = null, variants: ProductVariant[] = NO_VARIANTS) => {
  const lists = useAttributes();
  const own = product?.options.map((o) => o.attributeId) ?? [];
  const [added, setAdded] = useState<string[]>([]);
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [typedPrefix, setPrefix] = useState<string | null>(null); // follows the name until it is typed over
  const [cost, setCost] = useState('');
  const [price, setPrice] = useState('');
  const [edits, setEdits] = useState<Record<string, RowEdit>>({});
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [uploads, setUploads] = useState(0);
  const prefix = typedPrefix ?? skuPrefix(productName);

  // hidden lists are only offered on products that have them already
  const offered = lists.attributes.filter((a) => a.isActive || own.includes(a.id));
  const inUse = [...own, ...added].flatMap((id) => offered.find((a) => a.id === id) ?? []);
  const used = inUse.map((a) => ({ attributeId: a.id, name: a.name, unit: a.unit, values: chosen[a.id] ?? [] })).filter((a) => a.values.length);
  const existing = new Set(variants.map((v) => optionsKey(v.options)));
  const all = combine(used, prefix.trim());
  const fresh = all.filter((v) => !existing.has(v.key));
  const toRow = (v: NewVariant) => {
    const edit = edits[v.key];
    const shared = v.options.map((o) => photos[sharedPhoto(o)]).filter(Boolean);
    return {
      ...v,
      sku: edit?.sku ?? v.sku,
      barcode: edit?.barcode ?? '',
      cost: edit?.cost ?? cost,
      price: edit?.price ?? price,
      photo: photos[v.key] ?? shared[shared.length - 1], // of size and color, the color says more
    };
  };
  const rows = fresh.filter((v) => !skipped.has(v.key)).map(toRow);

  return {
    lists, offered, inUse, chosen, prefix, setPrefix, cost, setCost, price, setPrice, used, rows, photos,
    isOwn: (id: string) => own.includes(id),
    isFull: inUse.length >= MAX_ATTRIBUTES,
    removed: fresh.filter((v) => skipped.has(v.key)),
    existing: all.length - fresh.length,
    count: rows.length,
    tooMany: rows.length > MAX_AT_ONCE,
    missing: inUse.filter((a) => !chosen[a.id]?.length),
    toggleAttribute: (id: string) => {
      setAdded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
      setChosen((all) => ({ ...all, [id]: [] }));
    },
    choose: (id: string, values: string[]) => setChosen((all) => ({ ...all, [id]: values })),
    edit: (key: string, change: RowEdit) => setEdits((current) => ({ ...current, [key]: { ...current[key], ...change } })),
    toggleRow: (key: string) =>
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
      const inputs = rows.map((row): CreateVariantInput => ({
        options: row.options,
        sku: row.sku.trim(),
        barcode: row.barcode.trim() || storeBarcode(),
        costPrice: amount(row.cost),
        priceOverride: amount(row.price),
        imageUrl: row.photo,
      }));
      for (const [i, input] of inputs.entries()) {
        const check = variantSchema.safeParse(input);
        if (!check.success) return { inputs, problem: `${rows[i].name}: ${firstZodMessage(check.error)}` };
        const twin = inputs.findIndex((other) => other.sku === input.sku || other.barcode === input.barcode);
        if (twin < i) return { inputs, problem: `${rows[twin].name} and ${rows[i].name} have the same ${inputs[twin].sku === input.sku ? 'SKU' : 'barcode'}` };
      }
      return { inputs };
    },
  };
};

export type NewVariants = ReturnType<typeof useNewVariants>;
