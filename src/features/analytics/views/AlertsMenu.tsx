import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AlertItem } from '../models/reportDerive';

const TONE: Record<AlertItem['tone'], string> = {
  warning: 'border-mango',
  info: 'border-lagoon',
};

const AlertsMenu: React.FC<{ alerts: AlertItem[] }> = ({ alerts }) => {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`Alerts, ${alerts.length}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink-primary hover:bg-canvas"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 19a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        {alerts.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ember px-1 text-[10px] font-bold leading-none text-white">
            {alerts.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 w-80 max-h-[70vh] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-line bg-white shadow-lg">
          <p className="border-b border-line px-4 py-3 text-[13.5px] font-semibold text-ink-primary">Alerts ({alerts.length})</p>
          {alerts.length === 0 ? (
            <p className="px-4 py-5 text-sm text-ink-muted">Nothing needs attention.</p>
          ) : (
            alerts.map((a) => (
              <Link
                key={a.key}
                to={a.to}
                onClick={() => setOpen(false)}
                className={`block border-b border-l-[3px] border-b-line px-4 py-3 last:border-b-0 hover:bg-canvas ${TONE[a.tone]}`}
              >
                <span className="block text-[13px] font-semibold text-ink-primary">{a.title}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{a.detail}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default AlertsMenu;
