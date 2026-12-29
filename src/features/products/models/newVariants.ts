import { valueKey, valueText, type OptionValue, type ProductOption } from './attributeTypes';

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
export interface ChosenAttribute extends ProductOption {
  values: string[];
}

export interface NewVariant {
  key: string;
  /** In the order of the attributes. */
  options: OptionValue[];
  /** "32 in - Blue" */
  name: string;
  sku: string;
}

export const optionsKey = (options: OptionValue[]) => options.map((o) => `${o.attributeId}:${valueKey(o.value)}`).sort().join('|');

/** One variant for every combination of the ticked values. */
export const combine = (attributes: ChosenAttribute[], prefix: string): NewVariant[] => {
  if (!attributes.length) return [];
  const codes = attributes.map((a) => valueCodes(a.values));
  const combinations = attributes.reduce<OptionValue[][]>(
    (list, { attributeId, values }) => list.flatMap((options) => values.map((value) => [...options, { attributeId, value }])),
    [[]],
  );
  return combinations.map((options) => ({
    key: optionsKey(options),
    options,
    name: options.map((o, i) => valueText(o.value, attributes[i].unit)).join(' - '),
    sku: [prefix, ...options.map((o, i) => codes[i].get(o.value))].filter(Boolean).join('-'),
  }));
};

/** A barcode of the store's own: 12 digits starting with 2, which no brand's product uses. */
export const storeBarcode = (): string =>
  `2${Array.from(crypto.getRandomValues(new Uint32Array(11)), (n) => n % 10).join('')}`;
