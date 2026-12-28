import { useState } from 'react';
import { SlipButton } from '../../../shared/components/SlipPreview';
import StatusBadge from './StatusBadge';
import { formatManilaTime, formatMoney, overShortLabel } from '../models/readingFormat';
import { xReadingSlip } from '../models/readingSlip';
import type { SlipHeader } from '../models/readingSlip';
import type { DayShift, DrawerFigures, MethodTotal, ShiftReading, ZReading } from '../models/readingTypes';

export const linkButton = 'text-sm font-medium text-brand underline underline-offset-2 hover:text-brand-dark';

export const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong = false }) => (
  <div className={`flex justify-between gap-4 py-1 text-sm ${strong ? 'font-semibold text-ink-primary' : 'text-ink-secondary'}`}>
    <dt>{label}</dt>
    <dd className="text-right tabular-nums">{value}</dd>
  </div>
);

/** Over / short, coloured so a problem stands out in a list. */
export const Difference: React.FC<{ variance: number | null }> = ({ variance }) => {
  const label = overShortLabel(variance);
  if (variance === null || label === 'Balanced') return <span className="text-ink-muted">{label}</span>;
  return (
    <span className={`tabular-nums ${label === 'Short' ? 'text-error' : 'text-warning'}`}>
      {label} {formatMoney(Math.abs(variance))}
    </span>
  );
};

export const SalesRows: React.FC<{ r: Pick<ZReading, 'grossSales' | 'vatableSales' | 'vat' | 'vatExemptSales' | 'vatRemoved' | 'scPwdDiscount' | 'otherDiscounts' | 'voidAmount' | 'refundAmount' | 'netSales' | 'saleCount'> }> = ({ r }) => (
  <dl>
    {r.saleCount !== undefined && <Row label="Sales recorded" value={String(r.saleCount)} />}
    <Row label="Gross sales" value={formatMoney(r.grossSales)} />
    <Row label="VATable sales" value={formatMoney(r.vatableSales)} />
    <Row label="VAT (12%)" value={formatMoney(r.vat)} />
    <Row label="VAT-exempt sales" value={formatMoney(r.vatExemptSales)} />
    <Row label="Less VAT (SC/PWD)" value={formatMoney(r.vatRemoved)} />
    <Row label="SC/PWD discount" value={formatMoney(r.scPwdDiscount)} />
    <Row label="Other discounts" value={formatMoney(r.otherDiscounts)} />
    <Row label="Voids" value={formatMoney(r.voidAmount)} />
    <Row label="Refunds" value={formatMoney(r.refundAmount)} />
    <Row label="Net sales" value={formatMoney(r.netSales)} strong />
  </dl>
);

const Heading: React.FC<{ children: string }> = ({ children }) => <h4 className="mb-1 text-sm font-semibold text-ink-primary">{children}</h4>;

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

/** Adds up to the expected cash, line by line. */
export const DrawerRows: React.FC<{ r: DrawerFigures; children?: React.ReactNode }> = ({ r, children }) => (
  <section>
    <Heading>Cash in the drawer</Heading>
    <dl>
      <Row label="Opening cash" value={formatMoney(r.openingFloat)} />
      <Row label="Cash sales" value={formatMoney(r.cashSales)} />
      {!!r.cashAdditions && <Row label="Cash in" value={formatMoney(r.cashAdditions)} />}
      {!!r.cashDisbursements && <Row label="Cash out" value={formatMoney(-r.cashDisbursements)} />}
      {!!r.cashRefunds && <Row label="Cash refunds" value={formatMoney(-r.cashRefunds)} />}
      <Row label="Expected cash" value={formatMoney(r.expectedCash)} strong />
      {children}
    </dl>
  </section>
);

const ShiftFigures: React.FC<{ r: ShiftReading }> = ({ r }) => (
  <div className="mt-3 grid gap-x-8 gap-y-3 border-t border-line pt-3 sm:grid-cols-2">
    <SalesRows r={r} />
    <div className="space-y-3">
      <PaymentRows payments={r.payments} total={r.netSales} />
      <DrawerRows r={r}>
        <Row label="Counted cash" value={r.countedCash === null ? 'Not counted' : formatMoney(r.countedCash)} strong />
      </DrawerRows>
    </div>
  </div>
);

const ShiftItem: React.FC<{ shift: DayShift; header: SlipHeader }> = ({ shift, header }) => {
  const [open, setOpen] = useState(false);
  const x = shift.xReading;
  return (
    <li className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <div className="font-medium text-ink-primary">{shift.cashier ?? 'Unknown cashier'}</div>
          <div className="text-xs text-ink-muted">
            {formatManilaTime(shift.openedAt)} to {shift.closedAt ? formatManilaTime(shift.closedAt) : 'now'}
          </div>
        </div>
        <div className="text-right text-sm">
          {shift.status === 'open' ? (
            <StatusBadge tone="warn">Still open</StatusBadge>
          ) : x ? (
            <>
              <div className="font-medium tabular-nums text-ink-primary">{formatMoney(x.netSales)}</div>
              <Difference variance={x.cashVariance} />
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
            x.forceClosed ? `Force-closed by ${x.closedByName}` : x.closedByName && x.closedByName !== x.cashier && `Closed by ${x.closedByName}`,
          ]
            .filter(Boolean)
            .join('. ')}
        </p>
      )}
      {x && (
        <div className="mt-2 flex gap-4">
          <button type="button" className={linkButton} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide X-reading' : 'Show X-reading'}
          </button>
          <SlipButton className={linkButton} title={`X-reading ${header.terminal} ${x.businessDate}`} lines={() => xReadingSlip(x, header, true)}>
            Preview and print
          </SlipButton>
        </div>
      )}
      {x && open && <ShiftFigures r={x} />}
    </li>
  );
};

/** Every shift of a day, each with its X-reading. */
export const ShiftList: React.FC<{ shifts: DayShift[]; header: SlipHeader }> = ({ shifts, header }) =>
  shifts.length === 0 ? (
    <p className="text-sm text-ink-muted">No shifts on this reading.</p>
  ) : (
    <ul className="space-y-2">
      {shifts.map((s) => (
        <ShiftItem key={s.sessionId} shift={s} header={header} />
      ))}
    </ul>
  );

/** A saved Z-reading in full. */
export const ZDetails: React.FC<{ reading: ZReading; header: SlipHeader }> = ({ reading: r, header }) => (
  <div className="space-y-4">
    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <SalesRows r={r} />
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
        <dl>
          <Row label="Grand total" value={formatMoney(r.grandAccumulatedTotal)} strong />
        </dl>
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
      <ShiftList shifts={r.shifts} header={header} />
    </div>
  </div>
);
