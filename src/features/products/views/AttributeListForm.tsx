import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { splitValues, VALUE_MAX, valueKey, valueText, type Attribute, type AttributeInput } from '../models/attributeTypes';

interface AttributeListFormProps {
  attribute: Attribute | null;
  onSubmit: (input: AttributeInput) => Promise<void>;
}

type Row = { key: string; id?: string; name: string; isActive: boolean; variantCount: number };

const field = 'mt-1 w-full rounded-md border border-line px-3 py-2 text-sm';
const small = 'rounded-md border border-line px-2.5 py-1.5 text-sm text-ink-secondary hover:bg-canvas disabled:opacity-30';

/** One list of the business: its name and its ready-made values, in the order they are shown everywhere. */
export default function AttributeListForm({ attribute, onSubmit }: AttributeListFormProps) {
  const [name, setName] = useState(attribute?.name ?? '');
  const [unit, setUnit] = useState(attribute?.unit ?? '');
  const [rows, setRows] = useState<Row[]>(() => (attribute?.values ?? []).map((v) => ({ ...v, key: v.id })));
  const [typed, setTyped] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const withTyped = (): Row[] => {
    const has = new Set(rows.map((r) => valueKey(r.name)));
    return [...rows, ...splitValues(typed).filter((v) => !has.has(valueKey(v))).map((v) => ({ key: crypto.randomUUID(), name: v, isActive: true, variantCount: 0 }))];
  };
  const add = () => {
    setRows(withTyped());
    setTyped('');
  };
  const change = (key: string, data: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...data } : r)));
  const move = (index: number, by: number) => {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setRows(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const values = withTyped().map((r) => ({ id: r.id, name: r.name.trim(), isActive: r.isActive }));
    const wrong = !name.trim() ? 'Enter the name, for example Color'
      : values.some((v) => !v.name) ? 'A value is empty. Fill it in or delete it'
        : values.some((v) => v.name.length > VALUE_MAX) ? `A value can have ${VALUE_MAX} characters at most`
          : values.find((v, i) => values.findIndex((x) => valueKey(x.name) === valueKey(v.name)) !== i);
    if (wrong) {
      toast.error(typeof wrong === 'string' ? wrong : `${wrong.name} is in the list twice`);
      return;
    }
    const kept = new Set(values.map((v) => v.id));
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), unit: unit.trim() || null, values, removeIds: (attribute?.values ?? []).filter((v) => !kept.has(v.id)).map((v) => v.id) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="block text-sm text-ink-secondary">
          Name
          <input className={field} placeholder="e.g. Color, Waist (inches)" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!attribute} />
        </label>
        <label className="block text-sm text-ink-secondary">
          Unit (optional)
          <input className={field} placeholder="e.g. in" maxLength={12} value={unit} onChange={(e) => setUnit(e.target.value)} />
          <span className="mt-1 block text-xs text-ink-muted">Written after each value on receipts: {valueText('32', unit.trim() || 'in')}</span>
        </label>
      </div>
      <div>
        <p className="text-sm text-ink-secondary">Values, in the order they are shown</p>
        {rows.length > 0 && (
          <ul className="mt-1 max-h-[40vh] divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {rows.map((row, i) => (
              <li key={row.key} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <input
                  className={`min-w-0 flex-1 basis-32 rounded-md border border-line px-3 py-1.5 text-sm ${row.isActive ? '' : 'text-ink-muted line-through'}`}
                  aria-label={`Value ${i + 1}`}
                  maxLength={VALUE_MAX}
                  value={row.name}
                  onChange={(e) => change(row.key, { name: e.target.value })}
                />
                <button type="button" className={small} disabled={i === 0} aria-label={`Move ${row.name} up`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={small} disabled={i === rows.length - 1} aria-label={`Move ${row.name} down`} onClick={() => move(i, 1)}>↓</button>
                {row.variantCount > 0 || !row.isActive ? (
                  <button
                    type="button"
                    className={`${small} w-20`}
                    title={row.variantCount > 0 ? `Used by ${row.variantCount} ${row.variantCount === 1 ? 'variant' : 'variants'}, so it can only be hidden` : undefined}
                    onClick={() => change(row.key, { isActive: !row.isActive })}
                  >
                    {row.isActive ? 'Hide' : 'Show'}
                  </button>
                ) : (
                  <button type="button" className={`${small} w-20`} onClick={() => setRows(rows.filter((r) => r !== row))}>Delete</button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-sm"
            placeholder="Add values, for example Red, Yellow, Black"
            aria-label="Add values"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault(); // do not save the form
              add();
            }}
          />
          <button type="button" className={small} disabled={!typed.trim()} onClick={add}>Add</button>
        </div>
      </div>
      <p className="text-xs text-ink-muted">A new name shows on every product that uses the value. Old receipts keep the old name. Hidden values stay on the variants that have them, but cannot be picked for new ones.</p>
      <div className="flex justify-end">
        <LoadingButton loading={submitting} loadingLabel="Saving…">{attribute ? 'Save Changes' : 'Add Attribute'}</LoadingButton>
      </div>
    </form>
  );
}
