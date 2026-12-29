import { valueKey, valueText, type OptionValue, type ProductOption } from './attributeTypes';
import type { CreateVariantInput, ProductVariant } from './productTypes';

const codePart = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]+/g, '');

/** "Plain T-Shirt" → "PLAINTSH": short, so the barcode fits on a price tag. */
export const skuPrefix = (name: string) => codePart(name).slice(0, 8);

/** "Dark Green" → "DARKG", unless another value would get the same letters. */
const valueCodes = (values: string[]) => {
  const short = values.map((value) => codePart(value).slice(0, 5));
  const codes = new Map<string, string>();
  values.forEach((value, i) => {
    let code = short.indexOf(short[i]) === short.lastIndexOf(short[i]) ? short[i] : codePart(value);
    if (!code || [...codes.values()].includes(code)) code += String(i + 1);
    codes.set(value, code);
  });
  return codes;
};

/** An attribute with the values that were ticked. */
export interface GridAttribute extends ProductOption {
  values: string[];
}

export interface OptionCell {
  key: string;
  options: OptionValue[];
  /** "32 in - Blue" */
  name: string;
  sku: string;
  exists: boolean;
}

export interface OptionGrid {
  /** The values of the last attribute; empty when there is only one. */
  columns: string[];
  rows: { name: string; cells: OptionCell[] }[];
}

const cellKey = (options: OptionValue[]) => options.map((o) => `${o.attributeId}:${valueKey(o.value)}`).sort().join('|');

type Pick = { attribute: GridAttribute; value: string };
const nameOf = (picks: Pick[]) => picks.map((p) => valueText(p.value, p.attribute.unit)).join(' - ');

/** Every combination: the last attribute goes across, the others go down. */
export const buildGrid = (attributes: GridAttribute[], prefix: string, variants: ProductVariant[]): OptionGrid => {
  const used = attributes.filter((a) => a.values.length > 0);
  if (!used.length) return { columns: [], rows: [] };
  const across = used.length > 1 ? used[used.length - 1] : null;
  const down = across ? used.slice(0, -1) : used;
  const codes = new Map(used.map((a) => [a.attributeId, valueCodes(a.values)]));
  const existing = new Set(variants.map((v) => cellKey(v.options)));

  const cell = (picks: Pick[]): OptionCell => {
    const options = picks.map((p) => ({ attributeId: p.attribute.attributeId, value: p.value }));
    const key = cellKey(options);
    return {
      key, options, name: nameOf(picks), exists: existing.has(key),
      sku: [prefix, ...options.map((o) => codes.get(o.attributeId)?.get(o.value))].filter(Boolean).join('-'),
    };
  };
  const rows = down.reduce<Pick[][]>((list, attribute) => list.flatMap((picks) => attribute.values.map((value) => [...picks, { attribute, value }])), [[]]);
  return {
    columns: across ? across.values.map((value) => valueText(value, across.unit)) : [],
    rows: rows.map((picks) => ({
      name: nameOf(picks),
      cells: across ? across.values.map((value) => cell([...picks, { attribute: across, value }])) : [cell(picks)],
    })),
  };
};

/** A barcode of the store's own: 12 digits starting with 2, which no brand's product uses. */
export const storeBarcode = (): string =>
  `2${Array.from(crypto.getRandomValues(new Uint32Array(11)), (n) => n % 10).join('')}`;

export const toVariantInput = (cell: OptionCell, costPrice?: number, priceOverride?: number, imageUrl?: string): CreateVariantInput => ({
  options: cell.options,
  sku: cell.sku,
  barcode: storeBarcode(),
  costPrice,
  priceOverride,
  imageUrl,
});
