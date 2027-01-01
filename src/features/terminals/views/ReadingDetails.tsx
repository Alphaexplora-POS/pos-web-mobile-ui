import { useEffect, useRef, useState } from 'react';
import { SlipButton } from '../../../shared/components/SlipPreview';
import { Difference, linkButton, OpeningRows, Row } from './readingParts';
import CashMovements from './CashMovements';
import ReceiptsOfDay from './ReceiptsOfDay';
import StatusBadge from './StatusBadge';
import { formatCutoff, formatManilaTime, formatMoney, lateText, openingIsOff, overShortLabel, sinceOpeningTitle } from '../models/readingFormat';
import { xReadingSlip } from '../models/readingSlip';
import type { SlipHeader } from '../models/readingSlip';
import type { CashCount, DayShift, DrawerFigures, InvoiceUsage, MethodTotal, ReadingHours, RunningTotal, ShiftReading, ZReading } from '../models/readingTypes';

export const SalesRows: React.FC<{ r: Pick<ZReading, 'grossSales' | 'vatableSales' | 'vat' | 'vatExemptSales' | 'vatRemoved' | 'scPwdDiscount' | 'otherDiscounts' | 'voidAmount' | 'refundAmount' | 'vatOnReturns' | 'netSales'> }> = ({ r }) => (
  <dl>
    <Row label="Gross sales" value={formatMoney(r.grossSales)} />
    <Row label="VATable sales" value={formatMoney(r.vatableSales)} />
    <Row label="VAT (12%)" value={formatMoney(r.vat)} />
    <Row label="VAT-exempt sales" value={formatMoney(r.vatExemptSales)} />
    <Row label="Less VAT (SC/PWD)" value={formatMoney(r.vatRemoved)} />
    <Row label="SC/PWD discount" value={formatMoney(r.scPwdDiscount)} />
    <Row label="Other discounts" value={formatMoney(r.otherDiscounts)} />
    <Row label="Voids" value={formatMoney(r.voidAmount)} />
    <Row label="Refunds" value={formatMoney(r.refundAmount)} />
    {r.vatOnReturns != null && <Row label="VAT on return (inside refunds)" value={formatMoney(r.vatOnReturns)} />}
    <Row label="Net sales" value={formatMoney(r.netSales)} strong />
  </dl>
);

const Heading: React.FC<{ children: string }> = ({ children }) => <h4 className="mb-1 text-sm font-semibold text-ink-primary">{children}</h4>;

/** Which numbers were used. A reading saved before they were kept shows only what it knows. */
export const InvoiceRows: React.FC<{ r: InvoiceUsage }> = ({ r }) => {
  const rows: [string, string | number | null | undefined][] = [
    ['Sales recorded', r.saleCount],
    ['First invoice', r.firstOr],
    ['Last invoice', r.lastOr],
    ['Invoices used', r.orCount],
    ['Handwritten invoices', r.manualInvoiceCount],
  ];
  const shown = rows.filter(([, value]) => value != null);
  return shown.length === 0 ? null : (
    <section>
      <Heading>Invoices</Heading>
      <dl>
        {shown.map(([label, value]) => (
          <Row key={label} label={label} value={String(value)} />
        ))}
      </dl>
    </section>
  );
};

/** What the terminal sold since it was set up, before and after this day. */
export const SinceOpeningRows: React.FC<{ r: RunningTotal; total: number | null; label: string }> = ({ r, total, label }) => (
  <section>
    <Heading>{sinceOpeningTitle(r)}</Heading>
    <dl>
      {r.previousAccumulated != null && <Row label="Previous total" value={formatMoney(r.previousAccumulated)} />}
      <Row label={label} value={formatMoney(total)} strong />
      {r.resetCounter != null && <Row label="Reset counter" value={String(r.resetCounter)} />}
    </dl>
  </section>
);

const HoursLine: React.FC<{ label: string; expected: string | null; actual: string | null; diff: number | null }> = ({ label, expected, actual, diff }) => (
  <div>
    <dt className="text-xs text-ink-muted">{label}</dt>
    <dd className="text-sm text-ink-primary">
      {actual ? formatManilaTime(actual) : '-'}
      {expected && <span className="text-ink-secondary">, expected {formatCutoff(expected)}</span>}
      {diff != null && <span className={diff === 0 ? 'text-ink-muted' : 'text-warning'}> ({lateText(diff)})</span>}
    </dd>
  </div>
);

/** Opening hours against the first shift opened and the last shift closed. For information only. */
export const HoursRows: React.FC<{ hours: ReadingHours | null | undefined }> = ({ hours: h }) =>
  h ? (
    <dl className="grid gap-x-8 gap-y-2 rounded-lg bg-canvas px-4 py-3 sm:grid-cols-2">
      <HoursLine label="Start of day (first shift opened)" expected={h.expectedOpen} actual={h.actualOpen} diff={h.openDiffMinutes} />
      <HoursLine label="End of day (last shift closed)" expected={h.expectedClose} actual={h.actualClose} diff={h.closeDiffMinutes} />
    </dl>
  ) : null;

/** How customers paid. Only the cash is in the drawer. */
export const PaymentRows: React.FC<{ payments: MethodTotal[]; total: number | null }> = ({ payments, total }) => (
  <section>
    <Heading>Payments received</Heading>
    <dl>
      {payments.map((p) => (
        <Row key={p.name} label={p.name} value={formatMoney(p.amount)} />
      ))}
      <Row label="Total (net sales)" value={formatMoney(total)} strong />
    </dl>
  </section>
);

/** Adds up to the expected cash, line by line. A day also takes out what its shifts put in the vault. */
export const DrawerRows: React.FC<{ r: DrawerFigures & { vaultDeposits?: number | null }; children?: React.ReactNode }> = ({ r, children }) => (
  <section>
    <Heading>Cash in the drawer</Heading>
    <dl>
      <Row label="Opening cash" value={formatMoney(r.openingFloat)} />
      <Row label="Cash sales" value={formatMoney(r.cashSales)} />
      {!!r.cashAdditions && <Row label="Cash in" value={formatMoney(r.cashAdditions)} />}
      {!!r.cashDisbursements && <Row label="Cash out" value={formatMoney(-r.cashDisbursements)} />}
      {!!r.cashRefunds && <Row label="Cash refunds" value={formatMoney(-r.cashRefunds)} />}
      {!!r.vaultDeposits && <Row label="Vault deposits" value={formatMoney(-r.vaultDeposits)} />}
      <Row label="Expected cash" value={formatMoney(r.expectedCash)} strong />
      {children}
    </dl>
  </section>
);

/** How many of each bill were counted. Nothing when only the total was typed. */
const CashCountRows: React.FC<{ count: CashCount | null | undefined }> = ({ count }) =>
  count ? (
    <section>
      <Heading>Cash count</Heading>
      <dl>
        {count.bills.map((b) => (
          <Row key={b.value} label={`₱${b.value.toLocaleString('en-US')} × ${b.qty}`} value={formatMoney(b.value * b.qty)} />
        ))}
        <Row label="Coins" value={formatMoney(count.coins)} />
      </dl>
    </section>
  ) : null;

const ShiftFigures: React.FC<{ r: ShiftReading }> = ({ r }) => (
  <div className="mt-3 grid gap-x-8 gap-y-3 border-t border-line pt-3 sm:grid-cols-2">
    <div className="space-y-3">
      <InvoiceRows r={r} />
      <SalesRows r={r} />
    </div>
    <div className="space-y-3">
      <PaymentRows payments={r.payments} total={r.netSales} />
      <DrawerRows r={r}>
        <Row label="Counted cash" value={r.countedCash === null ? 'Not counted' : formatMoney(r.countedCash)} strong />
        {!!r.vaultDeposit && <Row label="Put in the vault" value={formatMoney(r.vaultDeposit)} />}
        {!!r.vaultDeposit && r.countedCash !== null && <Row label="Left in the drawer" value={formatMoney(r.countedCash - r.vaultDeposit)} />}
      </DrawerRows>
      {openingIsOff(r.openingCheck) && (
        <section>
          <Heading>Opening cash</Heading>
          <OpeningRows check={r.openingCheck} openingCash={r.openingFloat} />
        </section>
      )}
      <CashCountRows count={r.cashCount} />
    </div>
  </div>
);

const ShiftItem: React.FC<{ shift: DayShift; header: SlipHeader; focused: boolean }> = ({ shift, header, focused }) => {
  const [open, setOpen] = useState(focused);
  const item = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (focused) item.current?.scrollIntoView({ block: 'start' });
  }, [focused]);
  const x = shift.xReading;
  return (
    <li ref={item} className={`rounded-lg border p-3 ${focused ? 'border-brand' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <div className="font-medium text-ink-primary">{shift.cashier ?? 'Unknown cashier'}</div>
          <div className="text-xs text-ink-muted">
            {formatManilaTime(shift.openedAt)} to {shift.closedAt ? formatManilaTime(shift.closedAt) : 'now'}
          </div>
        </div>
        <div className="text-right text-sm">
          {shift.status === 'open' ? (
            <>
              <StatusBadge tone="warn">Still open</StatusBadge>
              {openingIsOff(shift.openingCheck) && <div className="text-xs">Opening: <Difference variance={shift.openingCheck.variance} /></div>}
            </>
          ) : x ? (
            <>
              <div className="font-medium tabular-nums text-ink-primary">{formatMoney(x.netSales)}</div>
              <Difference variance={x.cashVariance} />
              {openingIsOff(x.openingCheck) && <div className="text-xs">Opening: <Difference variance={x.openingCheck.variance} /></div>}
              {!!x.vaultDeposit && <div className="text-xs text-ink-muted">Vault deposit {formatMoney(x.vaultDeposit)}</div>}
            </>
          ) : (
            <span className="text-ink-muted">No X-reading saved</span>
          )}
        </div>
      </div>
      {x?.varianceNote && <p className="mt-2 text-sm text-ink-secondary">Note: {x.varianceNote}</p>}
      {x && (x.countAttempts > 0 || x.forceClosed || (x.closedByName && x.closedByName !== x.cashier)) && (
        <p className="mt-1 text-xs text-ink-muted">
          {[
            x.countAttempts > 0 && `${x.countAttempts} ${x.countAttempts === 1 ? 'count' : 'counts'} did not match before closing`,
            x.forceClosed ? `Force-closed by ${x.closedByName}${shift.forceCloseReason ? ` (${shift.forceCloseReason})` : ''}` : x.closedByName && x.closedByName !== x.cashier && `Closed by ${x.closedByName}`,
          ]
            .filter(Boolean)
            .join('. ')}
        </p>
      )}
      {!x && shift.forceCloseReason && <p className="mt-1 text-xs text-ink-muted">Force-closed ({shift.forceCloseReason})</p>}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <button type="button" className={linkButton} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Show'} {x ? 'X-reading' : 'details'}
        </button>
        {x && (
          <SlipButton className={linkButton} title={`X-reading ${header.terminal} ${x.businessDate}`} lines={() => xReadingSlip(x, header, true)}>
            Preview and print
          </SlipButton>
        )}
      </div>
      {x && open && <ShiftFigures r={x} />}
      {!x && open && (
        <section className="mt-3 border-t border-line pt-3">
          {openingIsOff(shift.openingCheck) ? (
            <>
              <Heading>Opening cash</Heading>
              <OpeningRows check={shift.openingCheck} openingCash={shift.openingFloat ?? null} />
            </>
          ) : (
            <dl><Row label="Opening cash" value={formatMoney(shift.openingFloat)} /></dl>
          )}
        </section>
      )}
      {open && (
        <section className="mt-3">
          <Heading>Cash in, cash out and deposits</Heading>
          <CashMovements shiftId={shift.sessionId} />
        </section>
      )}
    </li>
  );
};

/** Every shift of a day, each with its X-reading. */
export const ShiftList: React.FC<{ shifts: DayShift[]; header: SlipHeader; focusShift?: string }> = ({ shifts, header, focusShift }) =>
  shifts.length === 0 ? (
    <p className="text-sm text-ink-muted">No shifts on this reading.</p>
  ) : (
    <ul className="space-y-2">
      {shifts.map((s) => (
        <ShiftItem key={s.sessionId} shift={s} header={header} focused={s.sessionId === focusShift} />
      ))}
    </ul>
  );

/** A saved Z-reading in full. */
export const ZDetails: React.FC<{ reading: ZReading; header: SlipHeader; focusShift?: string }> = ({ reading: r, header, focusShift }) => (
  <div className="space-y-4">
    <HoursRows hours={r.hours} />
    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <div className="space-y-3">
        <InvoiceRows r={r} />
        <SalesRows r={r} />
      </div>
      <div className="space-y-3">
        <PaymentRows payments={r.payments} total={r.netSales} />
        <DrawerRows r={r}>
          <Row label="Counted cash" value={r.countedCash === null ? 'Not counted' : formatMoney(r.countedCash)} />
          <Row
            label={overShortLabel(r.cashVariance)}
            value={r.cashVariance === null ? '-' : formatMoney(Math.abs(r.cashVariance))}
            strong
          />
        </DrawerRows>
        <CashCountRows count={r.cashCount} />
        <SinceOpeningRows r={r} total={r.grandAccumulatedTotal} label="New total" />
      </div>
    </div>
    {!r.cashRecounted && r.countedCash !== null && (
      <p className="text-xs text-ink-muted">The cash was not counted again for this Z-reading. It uses the last cashier's count.</p>
    )}
    {r.lateSaleCount > 0 && (
      <p className="text-xs text-ink-muted">
        Includes {r.lateSaleCount} late {r.lateSaleCount === 1 ? 'sale' : 'sales'} from an earlier day ({formatMoney(r.lateSaleAmount)}).
      </p>
    )}
    <div>
      <h3 className="mb-2 text-sm font-semibold text-ink-primary">Shifts</h3>
      <ShiftList shifts={r.shifts} header={header} focusShift={focusShift} />
    </div>
    <ReceiptsOfDay reading={r} header={header} />
  </div>
);
