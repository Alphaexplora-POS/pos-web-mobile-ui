import { useState } from 'react';
import { splitValues, valueKey, valueText } from '../models/attributeTypes';

interface ValuePickerProps {
  name: string;
  unit: string | null;
  /** The ready-made values, in the order of the list. */
  values: string[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}

/** Tick ready-made values, or type one that is not in the list yet. */
export default function ValuePicker({ name, unit, values, chosen, onChange }: ValuePickerProps) {
  const [typed, setTyped] = useState('');
  const known = new Set(values.map(valueKey));
  // the order of the list, then the new ones
  const all = [...values, ...chosen.filter((v) => !known.has(valueKey(v)))];
  const isChosen = (value: string) => chosen.some((c) => valueKey(c) === valueKey(value));
  const pick = (picked: Set<string>, extra: string[] = []) => onChange([...all.filter((v) => picked.has(valueKey(v))), ...extra]);

  const toggle = (value: string) => {
    const next = new Set(chosen.map(valueKey));
    if (!next.delete(valueKey(value))) next.add(valueKey(value));
    pick(next);
  };
  const add = () => {
    const words = splitValues(typed);
    if (!words.length) return;
    const shown = new Set(all.map(valueKey));
    pick(new Set([...chosen, ...words].map(valueKey)), words.filter((w) => !shown.has(valueKey(w))));
    setTyped('');
  };

  return (
    <fieldset className="rounded-lg border border-line p-3">
      <legend className="px-1 text-sm font-medium text-ink-primary">{name}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {all.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={isChosen(value)}
            onClick={() => toggle(value)}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
              isChosen(value) ? 'border-brand bg-brand text-white' : 'border-line text-ink-secondary hover:bg-canvas'
            }`}
          >
            {valueText(value, unit)}
          </button>
        ))}
        <input
          className="w-44 rounded-md border border-line px-3 py-1.5 text-sm"
          placeholder="Not in the list? Type it"
          aria-label={`Add a value to ${name}`}
          maxLength={200}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault(); // do not save the form
            add();
          }}
        />
      </div>
    </fieldset>
  );
}
