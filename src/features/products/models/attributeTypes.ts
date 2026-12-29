export const MAX_ATTRIBUTES = 3;
export const VALUE_MAX = 30;

export interface AttributeValue {
  id: string;
  name: string;
  isActive: boolean;
  /** How many variants have it. A value in use can be hidden, not deleted. */
  variantCount: number;
}

/** A list of the business that variants can differ in, such as Color or Letter size. */
export interface Attribute {
  id: string;
  name: string;
  /** Written after the value: "32 in". */
  unit: string | null;
  isActive: boolean;
  productCount: number;
  values: AttributeValue[];
}

export interface AttributeInput {
  name: string;
  unit: string | null;
  /** The whole list, in order. A new value has no id. */
  values: { id?: string; name: string; isActive: boolean }[];
  removeIds: string[];
}

/** What a product comes in, in the order of a variant's name. */
export interface ProductOption {
  attributeId: string;
  name: string;
  unit: string | null;
}

/** The value of one variant, as typed or picked. */
export interface OptionValue {
  attributeId: string;
  value: string;
}

export const valueText = (value: string, unit?: string | null): string => (unit ? `${value} ${unit}` : value);

/** "Red", " red" and "RED" are one value. */
export const valueKey = (value: string): string => value.trim().replace(/\s+/g, ' ').toLowerCase();

/** "S, M ,m, L" → ["S", "M", "L"] */
export const splitValues = (text: string): string[] => {
  const seen = new Set<string>();
  return text.split(/[,\n]/).map((part) => part.trim().replace(/\s+/g, ' ')).filter((part) => {
    const key = valueKey(part);
    if (!part || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
