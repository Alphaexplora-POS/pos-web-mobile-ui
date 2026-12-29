import { useState } from 'react';
import PageLayout from '../../../shared/components/PageLayout';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import Select from '../../../shared/components/Select';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { useTerminalsViewModel } from '../viewModels/useTerminalsViewModel';
import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import ChangesList from './ChangesList';
import ForceCloseDialog from './ForceCloseDialog';
import StatusBadge from './StatusBadge';
import { isLow, LeftBadge } from './SeriesStatus';
import TerminalTable, { terminalHeaders } from './TerminalTable';
import TerminalActions from './TerminalActions';
import type { TerminalAction } from './TerminalActions';
import type { BranchSeries, InvoiceDetails } from '../models/terminalTypes';
import EndOfDayDialog from './EndOfDayDialog';
import ReadingHistoryDialog from './ReadingHistoryDialog';
import EndOfDaySettingsForm from './EndOfDaySettingsForm';
import { formatBusinessDate, formatCutoff, formatMoney } from '../models/readingFormat';
import { useEndOfDaySettings } from '../viewModels/useReadings';

type Dialog =
  | { kind: 'settings' }
  | { kind: 'invoiceDetails' }
  | { kind: 'actions' | TerminalAction; row: TerminalRow };

const RowButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="rounded-md border border-line px-3 py-1 text-sm text-ink-secondary transition-colors hover:bg-canvas">
    {children}
  </button>
);

/** Only support can add a range, so say early that the numbers run out. */
const numbersWarning = (series: BranchSeries | null, rows: TerminalRow[]): string | null => {
  // terminals that all count by themselves show their own numbers on their cards
  if (rows.length > 0 && rows.every((r) => r.terminal.orSeries)) return null;
  if (!series) return 'This branch has no invoice numbers yet, so it cannot sell. Ask Steward support to set its series.';
  if (series.remaining === 0) return 'All invoice numbers of this branch are used, so each sale needs a manual invoice. Ask Steward support for a new range.';
  if (isLow(series.remaining)) return `Only ${series.remaining.toLocaleString()} invoice numbers are left. Ask Steward support to add a new range before they run out.`;
  return null;
};

/** The same for all branches together, by name. */
const branchesWarning = (rows: TerminalRow[]): string | null => {
  const found = new Map<string, string>();
  for (const { terminal: t, status: s, branchName } of rows) {
    if (!s || t.orSeries || !t.isActive) continue;
    const left = s.branchSeries?.remaining;
    if (left === undefined) found.set(branchName, 'not set, cannot sell');
    else if (left === 0) found.set(branchName, 'all used');
    else if (isLow(left)) found.set(branchName, `${left.toLocaleString()} left`);
  }
  if (found.size === 0) return null;
  return `Ask Steward support for invoice numbers: ${[...found].map(([name, why]) => `${name} (${why})`).join(', ')}.`;
};

const InvoiceDetailsView: React.FC<{ details: InvoiceDetails; birAccredited: boolean }> = ({ details: d, birAccredited }) => (
  <dl className="space-y-3 text-sm">
    {[
      ['Registered name', d.registeredName],
      ...(birAccredited ? [['TIN with branch code', d.tin]] : []),
      ['Registered address', d.registeredAddress],
      ...(birAccredited ? [['Lines at the bottom', d.footer]] : []),
    ].map(([label, value]) => (
      <div key={label}>
        <dt className="text-ink-muted">{label}</dt>
        <dd className="whitespace-pre-line text-ink-primary">{value || 'Not set, so it is not printed'}</dd>
      </div>
    ))}
  </dl>
);

const Terminals: React.FC = () => {
  const vm = useTerminalsViewModel();
  const { data: endOfDay } = useEndOfDaySettings(vm.branchId);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  /** The list refreshes while a dialog is open, so show what the terminal is now. */
  const latest = (row: TerminalRow) => vm.rows.find((r) => r.terminal.id === row.terminal.id) ?? row;
  const allBranches = vm.branchId === '';
  const warning = allBranches ? branchesWarning(vm.rows) : vm.invoice && numbersWarning(vm.invoice.series, vm.rows);
  const details = vm.invoice?.details;
  const birAccredited = vm.invoice?.birAccredited !== false;
  const detailsMissing = !details?.registeredName || !details.registeredAddress || (birAccredited && !details.tin);
  const slipHeader = (row: TerminalRow) => ({
    business: vm.businessName, branch: row.branchName, terminal: row.terminal.name, min: row.terminal.min,
    ptuNumber: row.terminal.ptuNumber, ptuIssuedOn: row.terminal.ptuIssuedOn, birAccredited: row.status?.birAccredited !== false,
  });

  return (
    <PageLayout title="Terminals">
      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-4">
        {vm.hasBranches && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-ink-secondary">Branch</label>
            <Select
              value={vm.branchId}
              onChange={vm.setBranchId}
              options={[{ value: '', label: 'All branches' }, ...vm.branches.map((b) => ({ value: b.id, label: b.name }))]}
              title="Filter by branch"
              className="w-64"
            />
            {allBranches && <span className="text-sm text-ink-muted">Choose a branch to see and change its settings.</span>}
          </div>
        )}

        {endOfDay && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary">
            <span>
              Business day starts at <span className="font-medium text-ink-primary">{formatCutoff(endOfDay.dayCutoff)}</span>
              {endOfDay.nextDayCutoff && ` (${formatCutoff(endOfDay.nextDayCutoff)} from ${formatBusinessDate(endOfDay.nextDayCutoffFrom)})`}
            </span>
            <span>
              Cash difference that needs a note: <span className="font-medium text-ink-primary">{formatMoney(endOfDay.cashVarianceLimit)}</span>
            </span>
            <span>
              Opening hours:{' '}
              <span className="font-medium text-ink-primary">
                {endOfDay.opensAt && endOfDay.closesAt ? `${formatCutoff(endOfDay.opensAt)} to ${formatCutoff(endOfDay.closesAt)}` : 'not set'}
              </span>
            </span>
            <span>
              Inventory on the tablet: <span className="font-medium text-ink-primary">{endOfDay.tabletInventory ? 'on' : 'off'}</span>
            </span>
            <span>
              Totals for cashiers: <span className="font-medium text-ink-primary">{endOfDay.hideCashierTotals ? 'hidden' : 'shown'}</span>
            </span>
            <span>
              Split payment: <span className="font-medium text-ink-primary">{endOfDay.splitPayment ? 'on' : 'off'}</span>
            </span>
            {vm.isTenantWide && <RowButton onClick={() => setDialog({ kind: 'settings' })}>Change</RowButton>}
          </div>
        )}

        {vm.invoiceError && !vm.invoice && <p className="text-sm text-error">Could not load the invoice settings of this branch.</p>}
        {vm.invoice && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
            <span className="flex flex-wrap items-center gap-2">
              Invoice series:
              {vm.invoice.series ? (
                <>
                  <span className="font-mono font-medium text-ink-primary">{vm.invoice.series.series}</span>
                  <span>
                    next {vm.invoice.series.nextNumber.toLocaleString()} of {vm.invoice.series.rangeEnd.toLocaleString()}
                  </span>
                  <LeftBadge left={vm.invoice.series.remaining} />
                </>
              ) : (
                <StatusBadge tone="bad">Not set</StatusBadge>
              )}
            </span>
            <span className="flex items-center gap-2">
              Invoice details:
              {detailsMissing ? <StatusBadge tone="warn">Incomplete</StatusBadge> : <StatusBadge tone="ok">Set</StatusBadge>}
            </span>
            <RowButton onClick={() => setDialog({ kind: 'invoiceDetails' })}>View details</RowButton>
          </div>
        )}
        {warning && (
          <p className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-800" role="alert">
            {warning}
          </p>
        )}
        <p className="text-sm text-ink-secondary">
          Steward support (super admin) registers and pairs terminals and changes invoice numbers and invoice details. Contact them with the
          reason, and you will see each change under a terminal's "Changes".
        </p>

        {vm.error ? (
          <ErrorState message={vm.error instanceof Error ? vm.error.message : 'Could not load terminals'} onRetry={vm.reload} />
        ) : vm.isLoading ? (
          <SkeletonTable headers={terminalHeaders(vm.hasBranches)} rows={6} />
        ) : vm.rows.length === 0 ? (
          <TableEmptyState message={`No terminals yet. Steward support adds the first one${allBranches ? '' : ' for this branch'}.`} />
        ) : (
          <TerminalTable
            rows={vm.rows}
            showBranch={vm.hasBranches}
            onOpen={(row) => setDialog({ kind: 'actions', row })}
            onEndOfDay={(row) => setDialog({ kind: 'day', row })}
          />
        )}
        <p className="text-xs text-ink-muted">
          A sale made with no internet prints a PR slip, which is not an invoice. It gets its invoice number when the tablet is online again, so it
          can have a later number than newer sales.
        </p>
        <p className="text-xs text-ink-muted">Click a terminal to see what you can do with it. Shift status refreshes every 30 seconds.</p>
      </div>

      {dialog?.kind === 'actions' && (
        <Modal title={vm.hasBranches ? `${dialog.row.terminal.name}, ${dialog.row.branchName}` : dialog.row.terminal.name} onClose={close}>
          <TerminalActions
            row={latest(dialog.row)}
            birAccredited={latest(dialog.row).status?.birAccredited !== false}
            onPick={(kind) => setDialog({ kind, row: latest(dialog.row) })}
          />
        </Modal>
      )}
      {dialog?.kind === 'invoiceDetails' && vm.invoice && (
        <Modal title={`Invoice details: ${vm.branchName}`} onClose={close} size="sm">
          <InvoiceDetailsView details={vm.invoice.details} birAccredited={birAccredited} />
        </Modal>
      )}
      {dialog?.kind === 'changes' && (
        <Modal title={`Changes: ${dialog.row.terminal.name}`} onClose={close} size="lg">
          <ChangesList terminalId={dialog.row.terminal.id} />
        </Modal>
      )}
      {dialog?.kind === 'force' && dialog.row.status?.sessionId && (
        <Modal title="Force-close shift" onClose={close} size="sm">
          <ForceCloseDialog
            status={dialog.row.status}
            reasons={vm.shiftReasons}
            onClose={close}
            onConfirm={(reasonId) => vm.forceClose(dialog.row.status!.sessionId as string, reasonId)}
          />
        </Modal>
      )}
      {dialog?.kind === 'settings' && endOfDay && (
        <Modal title={`Branch settings: ${vm.branchName}`} onClose={close}>
          <EndOfDaySettingsForm settings={endOfDay} isOwner={vm.isOwner} onClose={close} onSubmit={vm.saveEndOfDay} />
        </Modal>
      )}
      {dialog?.kind === 'day' && (
        <Modal title={`End of day: ${dialog.row.terminal.name}`} onClose={close} size="lg">
          <EndOfDayDialog
            terminalId={dialog.row.terminal.id}
            header={slipHeader(dialog.row)}
            printedBy={vm.userName}
            onRunZ={(countedCash) => vm.runZ(dialog.row.terminal.id, countedCash)}
            onReopen={() => vm.reopenDay(dialog.row.terminal.id)}
            onForceClose={({ sessionId, cashier }) => {
              // from the dialog, which may know of a newer shift than the list does
              const { row } = dialog;
              if (row.status) setDialog({ kind: 'force', row: { ...row, status: { ...row.status, sessionId, cashier } } });
            }}
            onClose={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'history' && (
        <Modal title={`Readings: ${dialog.row.terminal.name}`} onClose={close} size="xl">
          <ReadingHistoryDialog terminalId={dialog.row.terminal.id} header={slipHeader(dialog.row)} />
        </Modal>
      )}
    </PageLayout>
  );
};

export default Terminals;
