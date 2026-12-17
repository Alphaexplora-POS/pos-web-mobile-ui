import { useState } from 'react';

interface VariantThumbProps {
  url?: string | null;
  size?: 'sm' | 'md';
}

/** Small variant picture; falls back to a neutral placeholder when there is no image or it fails to load. */
const VariantThumb: React.FC<VariantThumbProps> = ({ url, size = 'md' }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const box = size === 'sm' ? 'h-7 w-7' : 'h-10 w-10';
  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        className={`${box} shrink-0 rounded-md border border-line object-cover`}
        onError={() => setFailedUrl(url)}
      />
    );
  }
  return (
    <span className={`${box} flex shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-muted`} aria-hidden="true">
      <svg className="h-1/2 w-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    </span>
  );
};

export default VariantThumb;
