import { useRef } from 'react';
import { PAPER_TYPES, type useDeliveryPapers } from '../viewModels/useDeliveryPapers';

interface DeliveryPapersFieldsProps {
  papers: ReturnType<typeof useDeliveryPapers>;
  disabled?: boolean;
  /** False when the delivery already has its file. */
  withFile?: boolean;
}

const inputClass = 'mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary';
const buttonClass = 'rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas disabled:opacity-50';
// a scanner ends with Enter, which would confirm the delivery too early
const ignoreEnter = (e: React.KeyboardEvent) => e.key === 'Enter' && e.preventDefault();

const DeliveryPapersFields: React.FC<DeliveryPapersFieldsProps> = ({ papers, disabled = false, withFile = true }) => {
  const filePicker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = ''; // so the same file can be chosen again
    if (chosen) papers.chooseFile(chosen);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm text-ink-secondary">
          DR number
          <input className={inputClass} value={papers.drNumber} maxLength={60} placeholder="Delivery receipt no." disabled={disabled} onKeyDown={ignoreEnter} onChange={(e) => papers.setDrNumber(e.target.value)} />
        </label>
        <label className="text-sm text-ink-secondary">
          Supplier invoice number
          <input className={inputClass} value={papers.invoiceNumber} maxLength={60} placeholder="Invoice no." disabled={disabled} onKeyDown={ignoreEnter} onChange={(e) => papers.setInvoiceNumber(e.target.value)} />
        </label>
      </div>
      {withFile && (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={buttonClass} disabled={disabled} onClick={() => filePicker.current?.click()}>
              {papers.file ? 'Change file' : 'Choose photo or PDF'}
            </button>
            <button type="button" className={`${buttonClass} md:hidden`} disabled={disabled} onClick={() => camera.current?.click()}>
              Take a photo
            </button>
            {papers.file && (
              <span className="flex min-w-0 items-center gap-2 text-sm text-ink-primary">
                <span className="truncate">{papers.file.name}</span>
                <button type="button" className="text-ink-muted hover:text-error disabled:opacity-50" aria-label="Remove file" disabled={disabled} onClick={() => papers.chooseFile(null)}>✕</button>
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-muted">JPG, PNG, WebP or PDF, up to 10 MB</p>
          {papers.fileError && <p role="alert" className="mt-1 text-sm text-error">{papers.fileError}</p>}
          <input ref={filePicker} type="file" accept={PAPER_TYPES} className="hidden" onChange={pick} />
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
        </div>
      )}
    </div>
  );
};

export default DeliveryPapersFields;
