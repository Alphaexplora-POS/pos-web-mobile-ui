import { useId } from 'react';
import Select from '../../../shared/components/Select';
import { MAX_ATTRIBUTES, VALUE_MAX, type OptionValue, type ProductOption } from '../models/attributeTypes';
import { useAttributes } from '../viewModels/useAttributes';

interface VariantOptionsFieldProps {
  /** The attributes of the product. */
  productOptions: ProductOption[];
  value: OptionValue[];
  onChange: (value: OptionValue[]) => void;
}

/** One field for each attribute of the product, with its ready-made values to pick from. */
export default function VariantOptionsField({ productOptions, value, onChange }: VariantOptionsFieldProps) {
  const id = useId();
  const { attributes, loading, error } = useAttributes();
  const own = productOptions.map((o) => o.attributeId);
  const extra = value.map((v) => v.attributeId).filter((x) => !own.includes(x));
  const shown = [...productOptions, ...extra.flatMap((x) => {
    const a = attributes.find((list) => list.id === x);
    return a ? [{ attributeId: a.id, name: a.name, unit: a.unit }] : [];
  })];
  const others = attributes.filter((a) => a.isActive && !shown.some((s) => s.attributeId === a.id));

  const set = (attributeId: string, text: string) =>
    onChange(value.some((v) => v.attributeId === attributeId)
      ? value.map((v) => (v.attributeId === attributeId ? { attributeId, value: text } : v))
      : [...value, { attributeId, value: text }]);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {shown.map((a) => (
          <div key={a.attributeId}>
            <label htmlFor={`${id}-${a.attributeId}`} className="block text-sm text-ink-secondary">{a.name}</label>
            <input
              id={`${id}-${a.attributeId}`}
              list={`${id}-${a.attributeId}-values`}
              autoComplete="off"
              maxLength={VALUE_MAX}
              placeholder="Pick or type"
              value={value.find((v) => v.attributeId === a.attributeId)?.value ?? ''}
              onChange={(e) => set(a.attributeId, e.target.value)}
              className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm"
            />
            <datalist id={`${id}-${a.attributeId}-values`}>
              {attributes.find((x) => x.id === a.attributeId)?.values.filter((v) => v.isActive).map((v) => <option key={v.id} value={v.name} />)}
            </datalist>
          </div>
        ))}
        {shown.length < MAX_ATTRIBUTES && others.length > 0 && (
          <div>
            <span className="block text-sm text-ink-secondary">{shown.length ? 'Another attribute' : 'Attribute, if it comes in several'}</span>
            <Select value="" onChange={(x) => set(x, '')} options={others.map((a) => ({ value: a.id, label: a.name }))} placeholder="Add an attribute" className="mt-1 w-full" />
          </div>
        )}
      </div>
      {error && !loading && <p className="text-xs text-error">The ready-made values could not be loaded. You can still type them.</p>}
      {shown.length > 0 && <p className="text-xs text-ink-muted">A value that is not in the list yet is added to it.</p>}
    </div>
  );
}
