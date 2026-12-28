import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import { SlipButton } from '../../../shared/components/SlipPreview';
import { sanitizeDecimal } from '../../../shared/utils/numeric';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatBusinessDate, formatMoney } from '../models/readingFormat';
import { totalsSlip, zReadingSlip } from '../models/readingSlip';
import type { SlipHeader } from '../models/readingSlip';
import type { DayShift, DayView, ZReading } from '../models/readingTypes';
import { useTerminalDay } from '../viewModels/useReadings';
import { DrawerRows, HoursRows, InvoiceRows, PaymentRows, ShiftList, SinceOpeningRows, ZDetails } from './ReadingDetails';
import { Difference, linkButton, Row } from './readingParts';

interface EndOfDayDialogProps {
  terminalId: string;
  header: SlipHeader;
  /** Printed on the totals so far. */
  printedBy: string;
  onRunZ: (countedCash?: number) => Promise<ZReading | null>;
  onReopen: () => Promise<boolean>;
  onForceClose: (shift: DayShift) => void;
  onClose: () => void;
}

type Step = 'review' | 'confirm-z' | 'confirm-reopen';

const plainButton = 'px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas disabled:opacity-50';

/** The manager's end of day, done from the office instead of on the tablet. */
const EndOfDayDialog: React.FC<EndOfDayDialogProps> = ({ terminalId, header, printedBy, onRunZ, onReopen, onForceClose, onClose }) => {
  const [result, setResult] = useState<ZReading | null>(null);
  const { data: view, error, isPending, refetch } = useTerminalDay(terminalId, result === null);

  if (result) {
    return (
      <div className="space-y-4">
        <p className="rounded-md bg-green-100 px-3 py-2 text-sm text-green-800" role="status">
          Z-reading #{result.readingNumber} for {formatBusinessDate(result.businessDate)} is saved.
        </p>
        <ZDetails reading={result} header={header} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className={plainButton} onClick={onClose}>
            Done
          </button>
          <SlipButton
            className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark"
            title={`Z-reading ${result.readingNumber} ${header.terminal}`}
            lines={() => zReadingSlip(result, header, false)}
          >
            Preview and print
          </SlipButton>
        </div>
      </div>
    );
  }
  if (view) {
    return <Review view={view} header={header} printedBy={printedBy} onRunZ={onRunZ} onDone={setResult} onReopen={onReopen} onForceClose={onForceClose} onClose={onClose} />;
  }
  if (isPending) return <LoadingState label="Loading the day..." />;
  return <ErrorState message={errorMessage(error) ?? 'Could not load this day'} onRetry={() => void refetch()} />;
};

type ReviewProps = Omit<EndOfDayDialogProps, 'terminalId'> & { view: DayView; onDone: (reading: ZReading) => void };

const Review: React.FC<ReviewProps> = ({ view, header, printedBy, onRunZ, onDone, onReopen, onForceClose, onClose }) => {
  const [step, setStep] = useState<Step>('review');
  const [recount, setRecount] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  const { day, totals } = view;
  const openShift = view.shifts.find((s) => s.status === 'open');
  // A shift that was force-closed or never counted leaves nothing to fall back on.
  const mustCount = view.lastCountedCash === null;
  const counting = mustCount || recount;
  const typedCash = typed === '' || Number.isNaN(Number(typed)) ? null : Math.round(Number(typed) * 100) / 100;
  const cash = counting ? typedCash : view.lastCountedCash;
  const date = formatBusinessDate(day.businessDate);

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } finally {
      setBusy(false);
    }
  };
  const run = () =>
    act(async () => {
      const reading = await onRunZ(counting ? (cash ?? undefined) : undefined);
      if (reading) onDone(reading);
      else setStep('review');
    });
  const reopen = () =>
    act(async () => {
      if (await onReopen()) onClose();
      else setStep('review');
    });

  if (!day.businessDate) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-secondary">There is no open business day on this terminal, so there is nothing to read.</p>
        <div className="flex justify-end">
          <button type="button" className={plainButton} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    );
  }

  if (step === 'confirm-reopen') {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-secondary">
          Reopen selling for {date}? Use this when a cashier chose "End of day" by mistake. The closed shifts stay closed. A cashier
          can start a new one on the tablet, and the Z-reading still has to be run later.
        </p>
        <div className="flex justify-end gap-3">
          <button type="button" className={plainButton} disabled={busy} onClick={() => setStep('review')}>
            Back
          </button>
          <LoadingButton type="button" loading={busy} loadingLabel="Reopening..." onClick={() => void reopen()}>
            Reopen selling
          </LoadingButton>
        </div>
      </div>
    );
  }

  if (step === 'confirm-z' && !openShift && cash !== null) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-secondary">
          Run the Z-reading for <span className="font-semibold">{date}</span>? It is saved under your name and cannot be undone.
          {!day.zOverdue && ' This terminal cannot sell again until the next business day.'}
        </p>
        <dl className="rounded-lg bg-canvas px-4 py-2">
          <Row label="Net sales" value={formatMoney(totals.netSales)} />
          <Row label="Expected cash" value={formatMoney(view.expectedCash)} />
          <Row label={counting ? 'Counted cash' : "Counted cash (last cashier's count)"} value={formatMoney(cash)} strong />
        </dl>
        <p className="text-sm">
          <Difference variance={Math.round((cash - view.expectedCash) * 100) / 100} />
        </p>
        <div className="flex justify-end gap-3">
          <button type="button" className={plainButton} disabled={busy} onClick={() => setStep('review')}>
            Back
          </button>
          <LoadingButton type="button" loading={busy} loadingLabel="Saving..." onClick={() => void run()}>
            Run Z-reading
          </LoadingButton>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!openShift && cash !== null) setStep('confirm-z');
      }}
    >
      <p className="text-sm text-ink-secondary">
        Business day <span className="font-semibold text-ink-primary">{date}</span>
        {day.zOverdue
          ? '. This day is over and its Z-reading was never run, so no shift can start on the tablet.'
          : day.state === 'awaiting_z'
            ? `. ${day.endedByName ?? 'The cashier'} ended the day. The tablet is locked until the Z-reading is run.`
            : '. The day has not been ended on the tablet yet.'}
      </p>

      <HoursRows hours={view.hours} />

      {openShift && (
        <div className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-800" role="alert">
          <p>{openShift.cashier ?? 'A cashier'}'s shift is still open. It should be counted and closed on the tablet first.</p>
          <button type="button" className="mt-1 font-medium underline underline-offset-2" onClick={() => onForceClose(openShift)}>
            Tablet not available? Force-close the shift
          </button>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold text-ink-primary">Shifts</h3>
        <ShiftList shifts={view.shifts} header={header} />
      </section>

      <section>
        <div className="mb-1 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink-primary">Day so far</h3>
          <SlipButton className={linkButton} title={`Totals so far ${header.terminal}`} lines={() => totalsSlip(view, header, printedBy)}>
            Preview and print
          </SlipButton>
        </div>
        <dl>
          <Row label="Gross sales" value={formatMoney(totals.grossSales)} />
          <Row label="Discounts and VAT removed" value={formatMoney((totals.vatRemoved ?? 0) + (totals.scPwdDiscount ?? 0) + (totals.otherDiscounts ?? 0))} />
          <Row label="Refunds" value={formatMoney(totals.refundAmount)} />
          {totals.vatOnReturns != null && <Row label="VAT on return (inside refunds)" value={formatMoney(totals.vatOnReturns)} />}
          <Row label="Net sales" value={formatMoney(totals.netSales)} strong />
        </dl>
      </section>

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <InvoiceRows r={totals} />
        <SinceOpeningRows r={totals} total={totals.grandTotalSoFar} label="Total so far" />
        <PaymentRows payments={totals.payments} total={totals.netSales} />
        <DrawerRows r={view} />
      </div>

      {!openShift && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold text-ink-primary">Counted cash</legend>
          {mustCount ? (
            <p className="text-sm text-ink-secondary">The last shift was closed without a count. Ask someone at the branch to count the drawer.</p>
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <input type="radio" name="count" checked={!recount} onChange={() => setRecount(false)} />
                Use the last cashier's count, {formatMoney(view.lastCountedCash)}
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <input type="radio" name="count" checked={recount} onChange={() => setRecount(true)} />
                It was counted again
              </label>
            </>
          )}
          {counting && (
            <input
              value={typed}
              onChange={(e) => setTyped(sanitizeDecimal(e.target.value))}
              inputMode="decimal"
              autoFocus={!mustCount}
              placeholder="0.00"
              aria-label="Counted cash"
              className="w-48 rounded border border-line px-3 py-2 tabular-nums"
            />
          )}
          <p className="text-xs text-ink-muted">
            Check that the tablet has sent all its sales first. A sale that arrives later goes on the next Z-reading.
          </p>
        </fieldset>
      )}

      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <button type="button" className={plainButton} onClick={onClose}>
          Close
        </button>
        {day.blockedBy === 'AWAITING_Z' && (
          <button type="button" className={plainButton} onClick={() => setStep('confirm-reopen')}>
            Reopen selling
          </button>
        )}
        <LoadingButton loading={false} loadingLabel="" disabled={Boolean(openShift) || !view.canRunZ || cash === null}>
          Continue to Z-reading
        </LoadingButton>
      </div>
    </form>
  );
};

export default EndOfDayDialog;
