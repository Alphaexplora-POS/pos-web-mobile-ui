import { formatManilaTime } from '../models/readingFormat';
import { formatOrNumber } from '../models/orNumber';
import type { InvoiceBlock } from '../models/terminalTypes';

/** Which terminal got which numbers. Shows the accountant where a gap in the series comes from. */
const ReservedNumbers: React.FC<{ blocks: InvoiceBlock[] }> = ({ blocks }) => (
  <div className="space-y-3">
    <p className="text-sm text-ink-secondary">
      Each tablet reserves 200 numbers at a time, so it can sell with no internet. Numbers it has not used are kept for it, and are
      left unused if the tablet is lost or reset.
    </p>
    {blocks.length === 0 ? (
      <p className="text-sm text-ink-muted">No numbers reserved yet. A tablet does this by itself the next time it is online.</p>
    ) : (
      <div className="max-h-96 overflow-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-canvas border-b border-line text-left text-ink-muted">
              <th className="py-2 pl-3 pr-3 font-semibold">Terminal</th>
              <th className="py-2 pr-3 font-semibold">Numbers</th>
              <th className="py-2 pr-3 text-right font-semibold">Used</th>
              <th className="py-2 pr-3 font-semibold">Reserved</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((b) => (
              <tr key={b.id} className="border-b border-line last:border-0">
                <td className="py-2 pl-3 pr-3 text-ink-primary">{b.terminalName}</td>
                <td className="py-2 pr-3 font-mono text-xs text-ink-secondary">
                  {formatOrNumber(b.series, b.rangeStart)} to {formatOrNumber(b.series, b.rangeEnd)}
                </td>
                <td className="py-2 pr-3 text-right text-ink-secondary">
                  {b.used} of {b.rangeEnd - b.rangeStart + 1}
                </td>
                <td className="py-2 pr-3 text-xs text-ink-muted">{formatManilaTime(b.reservedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    <p className="text-xs text-ink-muted">The latest 30. "Used" counts sales that have synced.</p>
  </div>
);

export default ReservedNumbers;
