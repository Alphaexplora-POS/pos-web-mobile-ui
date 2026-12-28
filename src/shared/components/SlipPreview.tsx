import { useEffect, useState } from 'react';
import type { SlipLine } from '../models/slip';
import { printSlip } from '../utils/printSlip';
import LoadingButton from './LoadingButton';
import Modal from './Modal';

const Line: React.FC<{ line: SlipLine }> = ({ line }) => {
  switch (line.kind) {
    case 'rule':
      return <hr className="my-1 border-t border-dashed border-black" />;
    case 'row':
      return (
        <p className={`flex justify-between gap-2 ${line.bold ? 'font-bold' : ''}`}>
          <span className="whitespace-pre-wrap">{line.label}</span>
          <span className="text-right [overflow-wrap:anywhere]">{line.value}</span>
        </p>
      );
    case 'sign':
      return <p className="mt-9 border-t border-black text-center">{line.text}</p>;
    case 'text':
      return <p className="[overflow-wrap:anywhere]">{line.text}</p>;
    default:
      return <p className={`text-center [overflow-wrap:anywhere] ${line.kind === 'title' ? 'font-bold' : ''}`}>{line.text}</p>;
  }
};

/** The slip as it comes out of the printer, on screen. */
const SlipPreview: React.FC<{ lines: SlipLine[] }> = ({ lines }) => (
  <div className="mx-auto w-full max-w-[19rem] bg-white px-4 py-6 font-mono text-xs leading-relaxed text-black shadow-md ring-1 ring-black/5">
    {lines.map((line, i) => (
      <Line key={i} line={line} />
    ))}
  </div>
);

interface SlipDialogProps {
  /** Also the name of the printed document. */
  title: string;
  lines: SlipLine[];
  onClose: () => void;
}

/** Shows a slip first; only its Print button prints. */
export const SlipDialog: React.FC<SlipDialogProps> = ({ title, lines, onClose }) => {
  // This often opens on top of another dialog. Escape must close only this one.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <Modal title={title} onClose={onClose} size="sm">
      <div className="-mx-6 -mt-6 bg-canvas px-6 py-6">
        <SlipPreview lines={lines} />
      </div>
      <div className="flex justify-end gap-3 pt-6">
        <button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-ink-secondary hover:bg-canvas">
          Close
        </button>
        <LoadingButton type="button" loading={false} loadingLabel="" onClick={() => printSlip(lines, title)}>
          Print
        </LoadingButton>
      </div>
    </Modal>
  );
};

interface SlipButtonProps {
  title: string;
  /** Built when the preview opens, so "Printed" shows that moment. */
  lines: () => SlipLine[];
  className?: string;
  children: React.ReactNode;
}

/** A print button that shows the slip before anything is printed. */
export const SlipButton: React.FC<SlipButtonProps> = ({ title, lines, className, children }) => {
  const [shown, setShown] = useState<SlipLine[] | null>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => setShown(lines())}>
        {children}
      </button>
      {shown && <SlipDialog title={title} lines={shown} onClose={() => setShown(null)} />}
    </>
  );
};

export default SlipPreview;
