import { useState } from 'react';
import { toast } from 'sonner';
import LoadingButton from '../../../shared/components/LoadingButton';
import { sanitizeDecimal } from '../../../shared/utils/numeric';

interface DiscountSettingsProps {
  studentPercent: number | null;
  /** Only the owner sets the discount policy. */
  canEdit: boolean;
  onSave: (studentPercent: number | null) => Promise<void>;
}

const DiscountSettings: React.FC<DiscountSettingsProps> = ({ studentPercent, canEdit, onSave }) => {
  const [enabled, setEnabled] = useState(studentPercent !== null);
  const [percent, setPercent] = useState(studentPercent === null ? '' : String(studentPercent));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const value = Number(percent);
    if (enabled && (!/^\d+(\.\d{1,2})?$/.test(percent) || value <= 0 || value > 100)) {
      toast.error('Enter a percentage above 0 and up to 100, with at most 2 decimals');
      return;
    }
    setSaving(true);
    try {
      await onSave(enabled ? value : null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the discount');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-ink-primary">Senior citizen and PWD</h3>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Set by law: no VAT, then 20% off, with the ID number and name on the invoice. Choose which items it covers under Products, on
          each category or product. Nothing is covered until you set it.
        </p>
      </section>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h3 className="text-sm font-semibold text-ink-primary">Student</h3>
        <label className="flex items-center gap-2 text-sm text-ink-secondary">
          <input type="checkbox" checked={enabled} disabled={!canEdit} onChange={(e) => setEnabled(e.target.checked)} />
          Give a student discount
        </label>
        {enabled && (
          <div className="flex items-center gap-2">
            <input
              aria-label="Student discount percentage"
              inputMode="decimal"
              value={percent}
              disabled={!canEdit}
              onChange={(e) => setPercent(sanitizeDecimal(e.target.value))}
              className="w-24 rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
            />
            <span className="text-sm text-ink-secondary">% off, VAT still applies</span>
          </div>
        )}
        {canEdit ? (
          <LoadingButton loading={saving} loadingLabel="Saving…" className="text-sm px-4 py-2">
            Save
          </LoadingButton>
        ) : (
          <p className="text-sm text-ink-muted">Only the owner can change this.</p>
        )}
      </form>
    </div>
  );
};

export default DiscountSettings;
