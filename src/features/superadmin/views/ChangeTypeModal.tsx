import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import Modal from '../../../shared/components/Modal';
import Select from '../../../shared/components/Select';
import { BUSINESS_TYPES, businessTypeLabel, type BusinessType } from '../../../shared/models/businessTypes';
import type { Business } from '../models/businessesApi';

interface ChangeTypeModalProps {
  business: Business;
  onSave: (type: BusinessType) => Promise<boolean>;
  onClose: () => void;
}

const ChangeTypeModal: React.FC<ChangeTypeModalProps> = ({ business, onSave, onClose }) => {
  const [type, setType] = useState(business.businessType);
  const [saving, setSaving] = useState(false);
  const chosen = BUSINESS_TYPES.find((t) => t === type);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosen) return;
    setSaving(true);
    const ok = await onSave(chosen);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal title={`Business type, ${business.name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-ink-secondary">
          Only to correct a wrong choice at sign-up. Products, stock and sales stay as they are, but the store will see
          different screens, for example expiry dates and prescriptions in a pharmacy.
        </p>
        <div>
          <span className="block text-sm text-ink-secondary">Business type</span>
          <Select
            value={type}
            onChange={setType}
            options={[
              // an older type can be left, but not chosen
              ...(BUSINESS_TYPES.some((t) => t === business.businessType)
                ? []
                : [{ value: business.businessType, label: businessTypeLabel(business.businessType), disabled: true }]),
              ...BUSINESS_TYPES.map((t) => ({ value: t as string, label: businessTypeLabel(t) })),
            ]}
            className="mt-1 w-full"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            className="px-4 py-2 rounded border border-line text-ink-secondary hover:bg-canvas disabled:opacity-50"
            onClick={onClose}
          >
            Cancel
          </button>
          <LoadingButton loading={saving} loadingLabel="Saving…" disabled={!chosen || type === business.businessType}>
            Change type
          </LoadingButton>
        </div>
      </form>
    </Modal>
  );
};

export default ChangeTypeModal;
