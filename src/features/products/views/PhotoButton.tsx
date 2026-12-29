import { useRef, useState } from 'react';
import { toast } from 'sonner';
import Spinner from '../../../shared/components/Spinner';
import { uploadVariantImage } from '../models/productsApi';

interface PhotoButtonProps {
  /** What the photo is of: "S - Navy", or "all Navy". */
  of: string;
  /** The photo chosen here. */
  url?: string;
  /** The photo it gets from its size or color when none is chosen here. */
  inherited?: string;
  onChange: (url: string | null) => void;
  /** Told when an upload starts and ends, so the form can wait for it. */
  onBusy: (busy: boolean) => void;
}

/** A small square to add, change or take off a photo. */
export default function PhotoButton({ of, url, inherited, onChange, onBusy }: PhotoButtonProps) {
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const shown = url ?? inherited;

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    onBusy(true);
    try {
      onChange(await uploadVariantImage(file));
    } catch {
      toast.error(`The photo of ${of} was not uploaded`);
    } finally {
      setUploading(false);
      onBusy(false);
      if (picker.current) picker.current.value = '';
    }
  };

  return (
    <span className="relative inline-block shrink-0">
      <button
        type="button"
        disabled={uploading}
        aria-label={`${shown ? 'Change' : 'Add'} photo of ${of}`}
        title={`${shown ? 'Change' : 'Add'} photo of ${of}`}
        onClick={() => picker.current?.click()}
        className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-md border bg-white text-ink-muted transition-colors hover:border-brand ${
          shown ? 'border-line' : 'border-dashed border-line-strong'
        }`}
      >
        {uploading ? <Spinner /> : shown ? (
          <img src={shown} alt="" className={`h-full w-full object-cover ${url ? '' : 'opacity-60'}`} />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        )}
      </button>
      {url && !uploading && (
        <button
          type="button"
          aria-label={`Remove photo of ${of}`}
          title="Remove photo"
          onClick={() => onChange(null)}
          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[11px] leading-none text-white"
        >
          ×
        </button>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => void upload(e.target.files?.[0])}
      />
    </span>
  );
}
