import { formatCurrency } from '../../../shared/utils/formatCurrency';
import { code128, QUIET } from './code128';
import { variantName } from './productTypes';
import type { Product, ProductVariant } from './productTypes';

export type TagPaper = 'sticker' | 'a4';

export const TAG_PAPERS: { value: TagPaper; label: string }[] = [
  { value: 'sticker', label: 'Sticker roll, 50 × 30 mm' },
  { value: 'a4', label: 'A4 paper, to cut (27 per page)' },
];

export const MAX_TAGS = 500;

const TAG_MM = 50;
/** One dot of a usual label printer (203 dpi). Bars of whole dots, at least two, scan well; others often do not. */
const DOT_MM = 0.125;
const MIN_DOTS = 2;
const MAX_DOTS = 3;

/** What the tag's barcode holds: the variant's barcode, or its SKU when it has none. The tablet finds both. */
export const tagCode = (variant: ProductVariant): string => variant.barcode || variant.sku;

const bars = (code: string) => {
  const widths = code128(code);
  if (!widths) return null;
  const modules = widths.reduce((sum, w) => sum + w, 0) + QUIET * 2;
  const dots = Math.min(MAX_DOTS, Math.floor(TAG_MM / (modules * DOT_MM)));
  return dots >= MIN_DOTS ? { widths, modules, mm: modules * dots * DOT_MM } : null;
};

/** False when the code is too long, or has letters a barcode cannot hold. */
export const fitsOnTag = (variant: ProductVariant): boolean => bars(tagCode(variant)) !== null;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const barcodeSvg = (code: string): string => {
  const drawn = bars(code);
  if (!drawn) return '';
  let x = QUIET;
  const rects = drawn.widths.map((width, i) => {
    const rect = i % 2 === 0 ? `<rect x="${x}" width="${width}" height="1"/>` : '';
    x += width;
    return rect;
  });
  return `<svg style="width:${drawn.mm}mm" viewBox="0 0 ${drawn.modules} 1" preserveAspectRatio="none" shape-rendering="crispEdges">${rects.join('')}</svg>`;
};

const tagHtml = (store: string, product: Product, variant: ProductVariant): string => {
  const option = variantName(variant);
  const code = tagCode(variant);
  return `<div class="tag"><div class="store">${escapeHtml(store)}</div>` +
    `<div class="name">${escapeHtml(option === 'Default' ? product.name : `${product.name}, ${option}`)}</div>` +
    `<div class="price">${escapeHtml(formatCurrency(variant.priceOverride ?? product.basePrice))}</div>` +
    `${barcodeSvg(code)}<div class="code">${escapeHtml(code)}</div></div>`;
};

/** The page to print. It is also the preview, so what is seen is what comes out. */
export const tagsPage = (store: string, product: Product, tags: { variant: ProductVariant; copies: number }[], paper: TagPaper): string => {
  const all = tags.flatMap(({ variant, copies }) => Array<string>(copies).fill(tagHtml(store, product, variant)));
  const layout = paper === 'sticker'
    ? '@page{size:50mm 30mm;margin:0}.tag{break-after:page}.tag:last-child{break-after:auto}'
    : '@page{size:A4;margin:10mm}body{display:grid;grid-template-columns:repeat(3,50mm);gap:0 5mm;justify-content:center}.tag{break-inside:avoid;outline:.2mm dashed #bbb}';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Price tags</title><style>
*{box-sizing:border-box;margin:0}body{font-family:Arial,sans-serif;color:#000;background:#fff}
.tag{width:50mm;height:30mm;padding:1.5mm 2mm;text-align:center;overflow:hidden;display:flex;flex-direction:column}
.store{font-size:6.5pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.name{font-size:8pt;line-height:1.15;max-height:2.3em;overflow:hidden}
.price{font-size:13pt;font-weight:700;line-height:1.2}
svg{display:block;align-self:center;flex:1 0 0;min-height:0}.code{font-size:6.5pt;line-height:1.3;letter-spacing:.2mm}
@media screen{body{padding:3mm}.tag{outline:.2mm dashed #bbb;margin-bottom:2mm}}
${layout}</style></head><body>${all.join('')}</body></html>`;
};
