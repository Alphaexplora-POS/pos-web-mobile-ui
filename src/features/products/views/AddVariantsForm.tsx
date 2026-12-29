import { useState } from 'react';
import { toast } from 'sonner';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingButton from '../../../shared/components/LoadingButton';
import { SkeletonList } from '../../../shared/components/Skeletons';
import { MAX_ATTRIBUTES } from '../models/attributeTypes';
import { useNewVariants } from '../viewModels/useNewVariants';
import type { CreateVariantInput, Product, ProductVariant } from '../models/productTypes';
import NewVariantsFields from './NewVariantsFields';

interface AddVariantsFormProps {
  product: Product;
  variants: ProductVariant[];
  onSubmit: (inputs: CreateVariantInput[]) => Promise<void>;
}

/** Adds many variants of one product in one go. */
export default function AddVariantsForm({ product, variants, onSubmit }: AddVariantsFormProps) {
  const vm = useNewVariants(product.name, product, variants);
  const [submitting, setSubmitting] = useState(false);
  const plain = variants.find((v) => v.isActive && !v.options.length);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { inputs, problem } = vm.read();
    if (problem) {
      toast.error(problem);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(inputs);
    } finally {
      setSubmitting(false);
    }
  };

  if (vm.lists.error) return <ErrorState message={vm.lists.error} onRetry={vm.lists.retry} />;
  if (vm.lists.loading) return <SkeletonList />;

  // as tall as the pop-up can be, so it does not jump while values are ticked
  return (
    <form className="flex min-h-[calc(90vh-7rem)] flex-col gap-4" onSubmit={submit}>
      <p className="text-sm text-ink-secondary">What does this product come in? Choose up to {MAX_ATTRIBUTES}.</p>
      <NewVariantsFields vm={vm} basePrice={product.basePrice} disabled={submitting} />
      {plain && vm.count > 0 && (
        <p className="text-xs text-ink-muted">
          &ldquo;Default&rdquo; ({plain.sku}) stays for sale next to these. Deactivate it if you no longer sell it that way.
        </p>
      )}
      <div className="mt-auto flex justify-end">
        <LoadingButton loading={submitting} loadingLabel="Adding…" disabled={!vm.count || vm.tooMany}>
          {vm.count === 1 ? 'Add 1 variant' : vm.count ? `Add ${vm.count} variants` : 'Add variants'}
        </LoadingButton>
      </div>
    </form>
  );
}
