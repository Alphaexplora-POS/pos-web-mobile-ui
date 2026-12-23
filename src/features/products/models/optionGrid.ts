import type { CreateVariantInput, ProductVariant } from './productTypes';

/** "S, M ,m, L" → ["S", "M", "L"] */
export const splitOptions = (text: string): string[] => {
  const seen = new Set<string>();
  return text.split(/[,\n]/).map((part) => part.trim()).filter((part) => {
    const key = part.toLowerCase();
    if (!part || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const codePart = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]+/g, '');

/** "Plain T-Shirt" → "PLAINTSH": short, so the barcode fits on a price tag. */
export const skuPrefix = (name: string) => codePart(name).slice(0, 8);

/** "Dark Green" → "DARKG", unless another option would get the same letters. */
const optionCodes = (options: string[]) => {
  const short = options.map((option) => codePart(option).slice(0, 5));
  return new Map(options.map((option, i) => [option, short.indexOf(short[i]) === short.lastIndexOf(short[i]) ? short[i] : codePart(option)]));
};

export interface OptionCell {
  key: string;
  size: string | null;
  color: string | null;
  sku: string;
  exists: boolean;
}

const cellKey = (size?: string | null, color?: string | null) => `${size ?? ''}|${color ?? ''}`.toLowerCase();

/** One row per size, one column per color; with only one of the two, a single row or column. */
export const buildGrid = (sizes: string[], colors: string[], prefix: string, variants: ProductVariant[]): OptionCell[][] => {
  if (!sizes.length && !colors.length) return [];
  const [sizeCodes, colorCodes] = [optionCodes(sizes), optionCodes(colors)];
  const existing = new Set(variants.map((v) => cellKey(v.size, v.color)));
  return (sizes.length ? sizes : [null]).map((size) =>
    (colors.length ? colors : [null]).map((color) => ({
      key: cellKey(size, color),
      size,
      color,
      sku: [prefix, sizeCodes.get(size ?? ''), colorCodes.get(color ?? '')].filter(Boolean).join('-'),
      exists: existing.has(cellKey(size, color)),
    })),
  );
};

/** A barcode of the store's own: 12 digits starting with 2, which no brand's product uses. */
export const storeBarcode = (): string =>
  `2${Array.from(crypto.getRandomValues(new Uint32Array(11)), (n) => n % 10).join('')}`;

export const toVariantInput = (cell: OptionCell, costPrice?: number, priceOverride?: number): CreateVariantInput => ({
  size: cell.size,
  color: cell.color,
  sku: cell.sku,
  barcode: storeBarcode(),
  costPrice,
  priceOverride,
});
