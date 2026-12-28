import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingState from '../../../shared/components/LoadingState';
import { SlipButton } from '../../../shared/components/SlipPreview';
import { errorMessage } from '../../../shared/hooks/useResource';
import { formatBusinessDate, formatManilaTime, formatMoney } from '../models/readingFormat';
import { zReadingSlip } from '../models/readingSlip';
import type { SlipHeader } from '../models/readingSlip';
import { HISTORY_LIMIT } from '../models/readingTypes';
import { useReadingHistory } from '../viewModels/useReadings';
import { ZDetails } from './ReadingDetails';
import { Difference, linkButton } from './readingParts';

const dateInput = 'rounded-md border border-line bg-white px-3 py-1.5 text-sm text-ink-secondary focus:outline-none focus:border-brand';

/** Past Z-readings of a terminal, each with the X-readings of its shifts. */
const ReadingHistoryDialog: React.FC<{ terminalId: string; header: SlipHeader }> = ({ terminalId, header }) => {
  const [range, setRange] = useState({ from: '', to: '' });
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: readings, error, isPending, refetch } = useReadingHistory(terminalId, range);
  const opened = readings?.find((r) => r.readingId === openId);
  const filtered = range.from !== '' || range.to !== '';

  if (opened) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className={linkButton} onClick={() => setOpenId(null)}>
            Back to all readings
          </button>
          <SlipButton
            className={linkButton}
            title={`Z-reading ${opened.readingNumber} ${header.terminal}`}
            lines={() => zReadingSlip(opened, header, true)}
          >
            Preview and print
          </SlipButton>
        </div>
        <p className="text-sm text-ink-secondary">
          <span className="font-semibold text-ink-primary">
            Z-reading #{opened.readingNumber}, {formatBusinessDate(opened.businessDate)}
          </span>
          {opened.generatedByName && `, run by ${opened.generatedByName}`}
          {opened.createdAt && ` on ${formatManilaTime(opened.createdAt)}`}
        </p>
        <ZDetails reading={opened} header={header} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-secondary">
        <label className="flex items-center gap-2">
          From
          <input type="date" className={dateInput} value={range.from} max={range.to || undefined} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        </label>
        <label className="flex items-center gap-2">
          To
          <input type="date" className={dateInput} value={range.to} min={range.from || undefined} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        </label>
        {filtered && (
          <button type="button" className={linkButton} onClick={() => setRange({ from: '', to: '' })}>
            Clear dates
          </button>
        )}
      </div>

      {isPending ? (
        <LoadingState label="Loading readings..." />
      ) : error ? (
        <ErrorState message={errorMessage(error) ?? 'Could not load the readings'} onRetry={() => void refetch()} />
      ) : readings.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-muted">
          {filtered ? 'No Z-readings between these dates.' : 'No Z-readings yet. Shifts of the current day are under End of day.'}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-ink-muted">
                <th className="py-2 pl-4 pr-3 font-semibold">Z</th>
                <th className="py-2 pr-3 font-semibold">Business day</th>
                <th className="py-2 pr-3 text-right font-semibold">Net sales</th>
                <th className="py-2 pr-3 text-right font-semibold">Cash counted</th>
                <th className="py-2 pr-3 font-semibold">Difference</th>
                <th className="py-2 pr-3 font-semibold">Run by</th>
                <th className="py-2 pr-4">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {readings.map((r) => (
                <tr key={r.readingId} className="border-b border-line last:border-0">
                  <td className="py-2.5 pl-4 pr-3 font-medium text-ink-primary">#{r.readingNumber}</td>
                  <td className="whitespace-nowrap py-2.5 pr-3">{formatBusinessDate(r.businessDate)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(r.netSales)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(r.countedCash)}</td>
                  <td className="whitespace-nowrap py-2.5 pr-3">
                    <Difference variance={r.cashVariance} />
                  </td>
                  <td className="py-2.5 pr-3">{r.generatedByName ?? '-'}</td>
                  <td className="py-2.5 pr-4 text-right">
                    <button type="button" className={linkButton} onClick={() => setOpenId(r.readingId)}>
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {readings?.length === HISTORY_LIMIT && (
        <p className="text-xs text-ink-muted">Showing the latest {HISTORY_LIMIT}. Pick dates to see older ones.</p>
      )}
    </div>
  );
};

export default ReadingHistoryDialog;
