import { useState } from 'react';
import Modal from '../../../shared/components/Modal';
import LoadingButton from '../../../shared/components/LoadingButton';

export const ActionButton: React.FC<{
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'neutral' | 'danger';
  disabled?: boolean;
}> = ({ children, onClick, variant = 'neutral', disabled = false }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`whitespace-nowrap text-sm px-3 py-1.5 rounded-md border border-line transition-colors disabled:opacity-50 ${
      variant === 'danger' ? 'text-error hover:bg-error/5' : 'text-ink-secondary hover:bg-canvas'
    }`}
  >
    {children}
  </button>
);

const TONES = {
  good: 'bg-success-light text-success',
  wait: 'bg-amber-100 text-amber-700',
  bad: 'bg-error/10 text-error',
  off: 'bg-canvas text-ink-muted',
};

export const StatusPill: React.FC<{ tone: keyof typeof TONES; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
);

export const SearchBox: React.FC<{ value: string; onChange: (value: string) => void; label: string }> = ({ value, onChange, label }) => (
  <input
    type="search"
    value={value}
    maxLength={120}
    onChange={(e) => onChange(e.target.value)}
    placeholder={label}
    aria-label={label}
    className="w-full rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none sm:w-72"
  />
);

export const formatDate = (value: string): string => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString();
};

const MIN_REASON = 3;
export const reasonIsMissing = (reason: string): boolean => reason.trim().length < MIN_REASON;

export const OWNER_SEES_REASON = 'The owner sees it with the change, under "Changes" of the terminal.';

/** Why a change is made. The server refuses a terminal change without it. */
export const ReasonField: React.FC<{ value: string; onChange: (value: string) => void; hint?: string; autoFocus?: boolean }> = ({
  value,
  onChange,
  hint = OWNER_SEES_REASON,
  autoFocus = false,
}) => (
  <label className="block text-sm text-ink-secondary">
    Reason
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={255}
      rows={2}
      autoFocus={autoFocus}
      className="mt-1 w-full rounded-md border border-line px-3 py-2 text-ink-primary"
    />
    <span className="text-xs text-ink-muted">{hint}</span>
  </label>
);

/** Confirms something serious and asks why; the reason goes into the activity log. */
export const ReasonModal: React.FC<{
  title: string;
  message: string;
  confirmLabel: string;
  /** Who gets to read the reason. */
  hint?: string;
  onConfirm: (reason: string) => Promise<boolean>;
  onClose: () => void;
}> = ({ title, message, confirmLabel, hint = 'Only super admins see it, in the activity log.', onConfirm, onClose }) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await onConfirm(reason.trim());
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-ink-secondary">{message}</p>
        <ReasonField value={reason} onChange={setReason} hint={hint} autoFocus />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            className="px-4 py-2 rounded border border-line text-ink-secondary hover:bg-canvas disabled:opacity-50"
            onClick={onClose}
          >
            Cancel
          </button>
          <LoadingButton loading={submitting} loadingLabel="Saving…" disabled={reasonIsMissing(reason)}>
            {confirmLabel}
          </LoadingButton>
        </div>
      </form>
    </Modal>
  );
};
