import { useEffect, useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import type { Terminal } from '../../terminals/models/terminalTypes';
import type { PairingCode } from '../models/terminalAdminApi';
import { ReasonField, reasonIsMissing } from './parts';

interface PairTabletDialogProps {
  /** Live row: it changes by itself once a tablet uses the code. */
  terminal: Terminal;
  onRequestCode: (reason: string) => Promise<PairingCode | null>;
  onClose: () => void;
}

const formatLeft = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Gives the tablet its own access, so nobody types a web password on it. */
const PairTabletDialog: React.FC<PairTabletDialogProps> = ({ terminal, onRequestCode, onClose }) => {
  const [code, setCode] = useState<PairingCode | null>(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // pairedAt changes when a tablet uses the code, also when it replaces another tablet
  const [pairedBefore] = useState(terminal.pairedAt);
  const done = code !== null && terminal.isPaired && terminal.pairedAt !== pairedBefore;

  useEffect(() => {
    if (!code || done) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [code, done]);

  const request = async () => {
    setLoading(true);
    try {
      const next = await onRequestCode(reason.trim());
      if (next) {
        setNow(Date.now());
        setCode(next);
      }
    } finally {
      setLoading(false);
    }
  };

  const left = code ? new Date(code.expiresAt).getTime() - now : 0;
  const closeButton = (
    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas">
      {done ? 'Done' : 'Close'}
    </button>
  );

  if (done) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-secondary">The tablet is now paired to {terminal.name}. Staff can sign in on it with their PIN.</p>
        <div className="flex justify-end">{closeButton}</div>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void request();
      }}
    >
      {code && left > 0 ? (
        <>
          <p className="text-sm text-ink-secondary">Give this code to the store. On the tablet, they open Steward POS and enter it:</p>
          <p className="rounded-lg bg-canvas py-4 text-center font-mono text-3xl font-semibold tracking-widest text-ink-primary">
            {code.code.slice(0, 4)}-{code.code.slice(4)}
          </p>
          <p className="text-xs text-ink-muted" role="timer">
            Works once. Expires in {formatLeft(left)}.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">
            {code
              ? 'That code has expired. Get a new one.'
              : 'Get a one-time code for the tablet. No email or password is needed on the tablet.'}
          </p>
          {terminal.isPaired && (
            <p className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-800">
              {terminal.name} already has a tablet. It will be signed out when another tablet uses the code. Make sure its sales
              have synced first.
            </p>
          )}
          <ReasonField value={reason} onChange={setReason} />
        </>
      )}
      <div className="flex justify-end gap-3 pt-2">
        {closeButton}
        {(!code || left <= 0) && (
          <LoadingButton loading={loading} loadingLabel="Getting code..." disabled={reasonIsMissing(reason)}>
            Get pairing code
          </LoadingButton>
        )}
      </div>
    </form>
  );
};

export default PairTabletDialog;
