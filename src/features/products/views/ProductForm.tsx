import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import Select from '../../../shared/components/Select';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import type { Category, CreateProductInput, CreateVariantInput, Product } from '../models/productTypes';
import { productSchema, variantSchema, firstZodMessage } from '../../../shared/validation/schemas';
import { uploadProductImage } from '../models/productsApi';
import { isCategoryCovered } from '../models/scPwd';
import { MAX_ATTRIBUTES } from '../models/attributeTypes';
import { storeBarcode } from '../models/optionGrid';
import { useVariantGrid } from '../viewModels/useVariantGrid';
import ScPwdField from './ScPwdField';
import VariantGridFields from './VariantGridFields';
import { useRole } from '../../../shared/hooks/useRole';
import { sanitizeDecimal } from '../../../shared/utils/numeric';

interface ProductFormProps {
  categories: Category[];
  onSubmit: (data: CreateProductInput) => void | Promise<void>;
  onUpdate?: (id: string, data: CreateProductInput) => void | Promise<void>;
  editingProduct?: Product | null;
  onCancelEdit?: () => void;
  isOwner: boolean;
}

const ProductForm: React.FC<ProductFormProps> = ({ categories, onSubmit, onUpdate, editingProduct, isOwner }) => {
  const { isPharmacy } = useRole();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [scPwdEligible, setScPwdEligible] = useState<boolean | null>(null);
  const [vatExempt, setVatExempt] = useState(false);
  const [genericName, setGenericName] = useState('');
  const [requiresPrescription, setRequiresPrescription] = useState(false);
  const [trackExpiry, setTrackExpiry] = useState(isPharmacy);
  const grid = useVariantGrid(name);
  const [single, setSingle] = useState({ sku: '', barcode: '', cost: '' }); // the one SKU of a product without attributes
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description);
      setBasePrice(String(editingProduct.basePrice));
      setCategoryId(editingProduct.categoryId);
      setImageUrl(editingProduct.imageUrl ?? undefined);
      setScPwdEligible(editingProduct.scPwdEligible);
      setVatExempt(editingProduct.vatExempt);
      setGenericName(editingProduct.genericName ?? '');
      setRequiresPrescription(editingProduct.requiresPrescription);
      setTrackExpiry(editingProduct.trackExpiry);
    } else {
      setName('');
      setDescription('');
      setBasePrice('');
      setCategoryId('');
      setImageUrl(undefined);
      setScPwdEligible(null);
      setVatExempt(false);
      setGenericName('');
      setRequiresPrescription(false);
      setTrackExpiry(isPharmacy);
    }
    if (fileRef.current) fileRef.current.value = '';
  }, [editingProduct, isPharmacy]);

  if (!isOwner) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previousUrl = imageUrl;
    const previewUrl = URL.createObjectURL(file);
    setImageUrl(previewUrl);
    setUploading(true);
    try {
      const url = await uploadProductImage(file);
      setImageUrl(url);
      toast.success('Image uploaded');
    } catch {
      setImageUrl(previousUrl);
      toast.error('Image upload failed');
    } finally {
      setUploading(false);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleRemoveImage = () => {
    setImageUrl(undefined);
    if (fileRef.current) fileRef.current.value = '';
  };

  // the SKUs to save with a new product; none is fine, they can be added later
  const readVariants = (): { inputs: CreateVariantInput[]; problem?: string } => {
    if (editingProduct) return { inputs: [] };
    if (grid.inUse.length) {
      if (!grid.count) return { inputs: [], problem: `Choose the values of ${grid.inUse.map((a) => a.name).join(' and ')}` };
      return grid.tooMany ? { inputs: [], problem: 'Add up to 100 variants at a time' } : grid.read();
    }
    const sku = single.sku.trim();
    if (!sku) return single.barcode.trim() || single.cost ? { inputs: [], problem: 'Enter the SKU too' } : { inputs: [] };
    const input: CreateVariantInput = {
      sku,
      options: [],
      barcode: single.barcode.trim() || storeBarcode(),
      costPrice: single.cost === '' ? undefined : Number(single.cost),
    };
    const checked = variantSchema.safeParse(input);
    return { inputs: [input], problem: checked.success ? undefined : firstZodMessage(checked.error) };
  };

  const handleSubmit = async () => {
    const check = productSchema.safeParse({
      categoryId,
      name,
      description: description || undefined,
      basePrice: Number(basePrice),
    });
    if (!check.success) {
      toast.error(firstZodMessage(check.error));
      return false;
    }
    const { inputs, problem } = readVariants();
    if (problem) {
      toast.error(problem);
      return false;
    }
    const data: CreateProductInput = {
      name,
      description,
      basePrice: Number(basePrice),
      categoryId,
      imageUrl: imageUrl ?? null,
      scPwdEligible,
      vatExempt,
      genericName: genericName.trim() || null,
      requiresPrescription,
      trackExpiry,
      ...(inputs.length ? { variants: inputs } : {}),
    };
    setSubmitting(true);
    try {
      if (editingProduct && onUpdate) {
        await onUpdate(editingProduct.id, data);
      } else {
        await onSubmit(data);
      }
    } finally {
      setSubmitting(false);
    }
    return true;
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm text-ink-secondary mb-1.5">Product Image</label>
          <div className="group relative">
            <button
              type="button"
              className={`relative block w-full overflow-hidden rounded-lg border-2 bg-canvas transition-colors disabled:opacity-50 ${
                imageUrl ? 'border-line' : 'border-dashed border-line-strong hover:border-brand'
              }`}
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              title={imageUrl ? 'Click to change image' : 'Click to upload image'}
            >
              {imageUrl ? (
                <>
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className={`aspect-square w-full object-cover transition-all duration-200 ${
                      uploading ? 'opacity-50' : 'group-hover:scale-105 group-hover:blur-[3px]'
                    }`}
                  />
                  {uploading && (
                    <span className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/40">
                      <Spinner />
                      <span className="text-xs font-medium text-white">Uploading…</span>
                    </span>
                  )}
                </>
              ) : (
                <div className="aspect-square w-full flex flex-col items-center justify-center gap-2 text-ink-muted">
                  {uploading ? <Spinner /> : <span className="text-4xl leading-none">+</span>}
                  <span className="text-xs font-medium">{uploading ? 'Uploading…' : 'Click to upload'}</span>
                </div>
              )}
            </button>
            {imageUrl && !uploading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-black/30 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-md transition-colors hover:bg-brand-dark"
                  onClick={() => fileRef.current?.click()}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-9-9" />
                    <path d="M21 3v6h-6" />
                  </svg>
                  New
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-error shadow-md transition-colors hover:bg-error hover:text-white"
                  onClick={handleRemoveImage}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                  </svg>
                  Remove
                </button>
              </div>
            )}
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">JPG, PNG, WEBP, GIF, AVIF · max 25MB</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={handleFile}
          />
        </div>
        <div className="md:col-span-3 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-ink-secondary">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm text-ink-secondary">Base Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={basePrice}
                onChange={(e) => setBasePrice(sanitizeDecimal(e.target.value))}
                required
                className="mt-1 w-full rounded border border-line px-3 py-2"
              />
            </div>
          </div>
          {isPharmacy && (
            <label className="block text-sm text-ink-secondary">
              Generic name (optional)
              <input
                value={genericName}
                maxLength={200}
                placeholder="e.g. Paracetamol"
                onChange={(e) => setGenericName(e.target.value)}
                className="mt-1 w-full rounded border border-line px-3 py-2 text-ink-primary"
              />
            </label>
          )}
          <div>
            <label className="block text-sm text-ink-secondary">Category</label>
            <Select
              value={categoryId}
              onChange={(v) => setCategoryId(v)}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Select category"
              className="mt-1 w-full"
            />
          </div>
          <ScPwdField
            value={scPwdEligible}
            onChange={setScPwdEligible}
            inherit={{ from: 'category', covered: isCategoryCovered(categories.find((c) => c.id === categoryId), categories) }}
          />
          <label className="flex items-start gap-2 text-sm text-ink-secondary">
            <input type="checkbox" className="mt-0.5" checked={vatExempt} onChange={(e) => setVatExempt(e.target.checked)} />
            <span>
              VAT-exempt product
              <span className="block text-xs text-ink-muted">
                No VAT for any customer, for example certain medicines, rice and fresh food. The price stays the same.
              </span>
            </span>
          </label>
          {(isPharmacy || trackExpiry || requiresPrescription) && (
            <>
              <label className="flex items-start gap-2 text-sm text-ink-secondary">
                <input type="checkbox" className="mt-0.5" checked={trackExpiry} onChange={(e) => setTrackExpiry(e.target.checked)} />
                <span>
                  Has an expiry date
                  <span className="block text-xs text-ink-muted">Asked for whenever stock comes in. The tablet does not sell what is expired.</span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm text-ink-secondary">
                <input type="checkbox" className="mt-0.5" checked={requiresPrescription} onChange={(e) => setRequiresPrescription(e.target.checked)} />
                <span>
                  Needs a prescription
                  <span className="block text-xs text-ink-muted">A label on the product, to remind the cashier. The tablet does not ask for any details.</span>
                </span>
              </label>
            </>
          )}
          <div>
            <label className="block text-sm text-ink-secondary">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
              className="mt-1 w-full rounded border border-line px-3 py-2"
            />
          </div>
        </div>
      </div>
      {!editingProduct && (
        <section className="space-y-4 border-t border-line pt-4">
          <div>
            <h3 className="text-sm font-semibold text-ink-primary">What does it come in?</h3>
            <p className="text-xs text-ink-muted">Choose up to {MAX_ATTRIBUTES}, for example size and color. Choose nothing if it is one item only.</p>
          </div>
          {grid.lists.error && <p className="text-sm text-error">Your attributes could not be loaded. You can add the variants later.</p>}
          {!grid.lists.loading && !grid.lists.error && <VariantGridFields vm={grid} basePrice={Number(basePrice) || 0} disabled={submitting} />}
          {!grid.inUse.length && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <label className="block text-sm text-ink-secondary">
                SKU (optional)
                <input
                  value={single.sku}
                  maxLength={60}
                  placeholder="Empty: add it later"
                  onChange={(e) => setSingle({ ...single, sku: e.target.value })}
                  className="mt-1 w-full rounded border border-line px-3 py-2 text-ink-primary"
                />
              </label>
              <label className="block text-sm text-ink-secondary">
                Barcode (optional)
                <input
                  value={single.barcode}
                  maxLength={60}
                  placeholder="Empty: a store barcode"
                  onChange={(e) => setSingle({ ...single, barcode: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault(); // a scanner ends with Enter
                  }}
                  className="mt-1 w-full rounded border border-line px-3 py-2 text-ink-primary"
                />
              </label>
              <label className="block text-sm text-ink-secondary">
                Cost (optional)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={single.cost}
                  onChange={(e) => setSingle({ ...single, cost: sanitizeDecimal(e.target.value) })}
                  className="mt-1 w-full rounded border border-line px-3 py-2 text-ink-primary"
                />
              </label>
            </div>
          )}
        </section>
      )}
      <div className="pt-2">
        <LoadingButton loading={submitting} loadingLabel={editingProduct ? 'Saving…' : 'Creating…'}>
          {editingProduct ? 'Save Changes' : grid.count > 1 ? `Create Product with ${grid.count} variants` : 'Create Product'}
        </LoadingButton>
      </div>
    </form>
  );
};

export default ProductForm;