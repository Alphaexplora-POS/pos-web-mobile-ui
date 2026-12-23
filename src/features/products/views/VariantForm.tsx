import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';
import { variantSchema, firstZodMessage } from '../../../shared/validation/schemas';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import { uploadVariantImage } from '../models/productsApi';
import { useRole } from '../../../shared/hooks/useRole';
import PacksField, { fromDrafts, toDrafts, type PackDraft } from './PacksField';
import { sanitizeDecimal } from '../../../shared/utils/numeric';

interface VariantFormProps {
  products: Product[];
  productId: string;
  isOwner: boolean;
  editingVariant?: ProductVariant | null;
  onSubmit: (productId: string, input: CreateVariantInput) => Promise<void>;
  onUpdate?: (productId: string, variantId: string, input: Partial<CreateVariantInput>) => Promise<void>;
  onCancelEdit?: () => void;
}

const VariantForm: React.FC<VariantFormProps> = ({ productId, isOwner, editingVariant, onSubmit, onUpdate, onCancelEdit }) => {
  const { isPharmacy } = useRole();
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [priceOverride, setPriceOverride] = useState('');
  const [packs, setPacks] = useState<PackDraft[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingVariant) {
      setSize(editingVariant.size ?? '');
      setColor(editingVariant.color ?? '');
      setSku(editingVariant.sku);
      setBarcode(editingVariant.barcode ?? '');
      setCostPrice(editingVariant.costPrice != null ? String(editingVariant.costPrice) : '');
      setPriceOverride(editingVariant.priceOverride != null ? String(editingVariant.priceOverride) : '');
      setPacks(toDrafts(editingVariant.packs));
      setImageUrl(editingVariant.imageUrl ?? null);
    } else {
      setSize('');
      setColor('');
      setSku('');
      setBarcode('');
      setCostPrice('');
      setPriceOverride('');
      setPacks([]);
      setImageUrl(null);
    }
    if (fileRef.current) fileRef.current.value = '';
  }, [editingVariant]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previousUrl = imageUrl;
    const previewUrl = URL.createObjectURL(file);
    setImageUrl(previewUrl);
    setUploading(true);
    try {
      setImageUrl(await uploadVariantImage(file));
      toast.success('Image uploaded');
    } catch {
      setImageUrl(previousUrl);
      toast.error('Image upload failed');
    } finally {
      setUploading(false);
      URL.revokeObjectURL(previewUrl);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) {
      toast.error('Please wait for the image to finish uploading');
      return;
    }
    const packList = isOwner ? fromDrafts(packs) : undefined;
    const check = variantSchema.safeParse({
      sku,
      barcode,
      size: size || null,
      color: color || null,
      priceOverride: isOwner && priceOverride !== '' ? Number(priceOverride) : undefined,
      costPrice: isOwner && costPrice !== '' ? Number(costPrice) : undefined,
      packs: packList,
    });
    if (!check.success) {
      toast.error(firstZodMessage(check.error));
      return;
    }
    const input = {
      size: size || (editingVariant ? null : undefined),
      color: color || (editingVariant ? null : undefined),
      sku: sku.trim(),
      barcode: barcode.trim() || (editingVariant ? null : undefined),
      costPrice: isOwner && costPrice !== '' ? Number(costPrice) : undefined,
      priceOverride: isOwner && priceOverride !== '' ? Number(priceOverride) : undefined,
      // null clears an existing image on edit; omitted on create when none was chosen
      imageUrl: imageUrl ?? (editingVariant ? null : undefined),
      packs: packList,
    };
    setSubmitting(true);
    try {
      if (editingVariant && onUpdate) {
        await onUpdate(productId, editingVariant.id, input);
      } else {
        await onSubmit(productId, input);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div>
        <label className="block text-sm text-ink-secondary mb-1.5">Variant Image</label>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-canvas transition-colors disabled:opacity-50 ${
              imageUrl ? 'border-line' : 'border-dashed border-line-strong hover:border-brand'
            }`}
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            title={imageUrl ? 'Click to change image' : 'Click to upload image'}
          >
            {imageUrl ? (
              <img src={imageUrl} alt="Variant preview" className={`h-full w-full object-cover ${uploading ? 'opacity-50' : ''}`} />
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-ink-muted">
                <span className="text-3xl leading-none">+</span>
                <span className="text-[11px] font-medium">Upload</span>
              </span>
            )}
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                <Spinner />
              </span>
            )}
          </button>
          <div className="space-y-1.5">
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-canvas disabled:opacity-50"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {imageUrl ? 'Change' : 'Choose image'}
              </button>
              {imageUrl && !uploading && (
                <button
                  type="button"
                  className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-error hover:bg-error hover:text-white"
                  onClick={() => setImageUrl(null)}
                >
                  Remove
                </button>
              )}
            </div>
            <p className="text-xs text-ink-muted">JPG, PNG, WEBP, GIF, AVIF · max 25MB</p>
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-ink-secondary">{isPharmacy ? 'Strength or size' : 'Size'}</label>
          <input
            placeholder={isPharmacy ? 'e.g. 500 mg' : 'e.g. Small'}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
          />
        </div>
        {(!isPharmacy || color) && <div>
          <label className="block text-sm text-ink-secondary">Color</label>
          <input
            placeholder="e.g. Red"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
          />
        </div>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-ink-secondary">SKU</label>
          <input
            placeholder="Your own code, required"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            required
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm text-ink-secondary">Barcode (optional)</label>
          <input
            placeholder="Scan or type it"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            // a barcode scanner ends with Enter, which would save the form too early
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
          />
        </div>
      </div>
      {isOwner && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-ink-secondary">{isPharmacy ? 'Cost per piece' : 'Cost'}</label>
            <input
              placeholder="0.00"
              type="number"
              min="0"
              step="any" // one piece out of a box can cost less than a centavo
              value={costPrice}
              onChange={(e) => setCostPrice(sanitizeDecimal(e.target.value))}
              className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-ink-secondary">{isPharmacy ? 'Price per piece' : 'Price'}</label>
            <input
              placeholder="0.00"
              type="number"
              min="0"
              step="0.01"
              value={priceOverride}
              onChange={(e) => setPriceOverride(sanitizeDecimal(e.target.value))}
              className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}
      {isOwner && (isPharmacy || packs.length > 0) && <PacksField value={packs} onChange={setPacks} />}
      <div className="flex justify-end gap-2">
        <LoadingButton loading={submitting} loadingLabel={editingVariant ? 'Saving…' : 'Adding…'}>
          {editingVariant ? 'Save Changes' : 'Add Variant'}
        </LoadingButton>
        {editingVariant && onCancelEdit && (
          <button
            type="button"
            disabled={submitting}
            className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas disabled:opacity-50"
            onClick={onCancelEdit}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default VariantForm;