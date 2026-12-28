import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingState from '../../../shared/components/LoadingState';
import { SlipButton } from '../../../shared/components/SlipPreview';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatManilaTime, formatMoney } from '../models/readingFormat';
import type { SlipHeader } from '../models/readingSlip';
import type { ZReading } from '../models/readingTypes';
import { receiptsTotal, type Receipt } from '../models/receiptsApi';
import { receiptsSlip } from '../models/receiptsSlip';
import { useReceipts } from '../viewModels/useReadings';
import { linkButton, Row } from './readingParts';

interface ReceiptsOfDayProps {
  reading: ZReading;
  header: SlipHeader;
}

const ReceiptTable: React.FC<{ receipts: Receipt[] }> = ({ receipts }) => (
  <div className="max-h-80 overflow-auto rounded-lg border border-line">
    <table className="w-full text-sm">
      <thead className="sticky top-0">
        <tr className="border-b border-line bg-canvas text-left text-ink-muted">
          <th className="py-2 pl-3 pr-3 font-semibold">Receipt</th>
          <th className="py-2 pr-3 font-semibold">Time</th>
          <th className="py-2 pr-3 font-semibold">Cashier</th>
          <th className="py-2 pr-3 font-semibold">Paid with</th>
          <th className="py-2 pr-3 text-right font-semibold">Total</th>
        </tr>
      </thead>
      <tbody>
        {receipts.map((r) => (
          <tr key={r.id} className="border-b border-line last:border-0">
            <td className="py-2 pl-3 pr-3 font-mono text-xs text-ink-primary">{r.number}</td>
            <td className="whitespace-nowrap py-2 pr-3">{formatManilaTime(r.issuedAt)}</td>
            <td className="py-2 pr-3">{r.cashier || '-'}</td>
            <td className="py-2 pr-3">{r.paidWith || '-'}</td>
            <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">
              {r.voided ? (
                <>
                  <span className="text-error">Voided</span> <span className="text-ink-muted line-through">{formatMoney(r.total)}</span>
                </>
              ) : (
                formatMoney(r.total)
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ReceiptList: React.FC<ReceiptsOfDayProps> = ({ reading, header }) => {
  const { data: receipts, error, refetch } = useReceipts(reading.readingId);
  if (error) return <ErrorState message={errorMessage(error) ?? 'Could not load the receipts'} onRetry={() => void refetch()} />;
  if (!receipts) return <LoadingState label="Loading the receipts..." />;
  if (receipts.length === 0) return <p className="text-sm text-ink-muted">There were no sales on this reading.</p>;

  const total = receiptsTotal(receipts);
  const matches = reading.netSales === null || Math.abs(total - (reading.refundAmount ?? 0) - reading.netSales) < 0.005;
  return (
    <div className="space-y-3">
      <ReceiptTable receipts={receipts} />
      <dl className="ml-auto max-w-xs">
        <Row label={`Total of ${receipts.filter((r) => !r.voided).length} receipts`} value={formatMoney(total)} />
        <Row label="Less refunds" value={formatMoney(reading.refundAmount)} />
        <Row label="Net sales on the reading" value={formatMoney(reading.netSales)} strong />
      </dl>
      {!matches && (
        <p className="text-xs text-ink-muted">These two can differ when a sale was voided after the reading was saved. A saved reading never changes.</p>
      )}
      <SlipButton className={linkButton} title={`Receipts of Z-reading ${reading.readingNumber} ${header.terminal}`} lines={() => receiptsSlip(reading, receipts, header)}>
        Preview and print the list
      </SlipButton>
    </div>
  );
};

/** The sales behind a Z-reading. Loaded only when asked for: a busy day has hundreds. */
const ReceiptsOfDay: React.FC<ReceiptsOfDayProps> = (props) => {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink-primary">Receipts of this day</h3>
        <button type="button" className={linkButton} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      {open && <ReceiptList {...props} />}
    </section>
  );
};

export default ReceiptsOfDay;
