import { useState } from 'react';
import PageLayout from '../../../shared/components/PageLayout';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import Select from '../../../shared/components/Select';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonCards } from '../../../shared/components/Skeletons';
import { useTerminalsViewModel } from '../viewModels/useTerminalsViewModel';
import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import type { BranchSeries } from '../models/terminalTypes';
import TerminalForm from './TerminalForm';
import OrSeriesForm from './OrSeriesForm';
import InvoiceDetailsForm from './InvoiceDetailsForm';
import ReservedNumbers from './ReservedNumbers';
import ForceCloseDialog from './ForceCloseDialog';
import PairTabletDialog from './PairTabletDialog';
import StatusBadge from './StatusBadge';
import { LeftBadge } from './SeriesStatus';
import TerminalCard from './TerminalCard';
import TerminalActions from './TerminalActions';
import type { TerminalAction } from './TerminalActions';
import EndOfDayDialog from './EndOfDayDialog';
import ReadingHistoryDialog from './ReadingHistoryDialog';
import EndOfDaySettingsForm from './EndOfDaySettingsForm';
import { formatBusinessDate, formatCutoff, formatMoney } from '../models/readingFormat';
import { useEndOfDaySettings } from '../viewModels/useReadings';

type Dialog =
  | { kind: 'register' }
  | { kind: 'settings' }
  | { kind: 'branchSeries' }
  | { kind: 'invoiceDetails' }
  | { kind: 'reserved' }
  | { kind: 'actions' | TerminalAction; row: TerminalRow };

const RowButton: React.FC<{ onClick: () => void; children: React.ReactNode; danger?: boolean; primary?: boolean }> = ({ onClick, children, danger = false, primary = false }) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-sm px-3 py-1 rounded-md border transition-colors ${
      primary
        ? 'border-brand bg-brand text-white hover:bg-brand-dark'
        : danger
          ? 'border-error text-error hover:bg-error/5'
          : 'border-line text-ink-secondary hover:bg-canvas'
    }`}
  >
    {children}
  </button>
);

const ownSeries = ({ terminal: t }: TerminalRow) =>
  t.orSeries ? { series: t.orSeries, nextNumber: t.orNextNumber, rangeEnd: t.orRangeEnd, remaining: t.orRemaining } : null;

const useBranchMessage = ({ terminal: t }: TerminalRow, branch: BranchSeries | null): string =>
  branch
    ? `${t.name} will take its numbers from the branch series ${branch.series}. The ${(t.orRemaining ?? 0).toLocaleString()} unused numbers of its own series ${t.orSeries} will not be used.`
    : `This branch has no series yet, so ${t.orSeries} becomes the branch series, continuing at number ${t.orNextNumber}. All terminals of the branch will share it.`;

const Terminals: React.FC = () => {
  const vm = useTerminalsViewModel();
  const { data: endOfDay } = useEndOfDaySettings(vm.branchId);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => {
    setDialog(null);
    vm.setIsPairing(false);
  };
  const openAction = (kind: TerminalAction, row: TerminalRow) => {
    setDialog({ kind, row });
    vm.setIsPairing(kind === 'pair');
  };
  /** The list refreshes while a dialog is open, so show what the terminal is now. */
  const latest = (row: TerminalRow) => vm.rows.find((r) => r.terminal.id === row.terminal.id) ?? row;
  const noBranch = vm.branchId === '';
  const details = vm.invoice?.details;
  const detailsMissing = !details?.registeredName || !details.tin || !details.registeredAddress;
  const slipHeader = (row: TerminalRow) => ({
    business: vm.businessName, branch: vm.branchName, terminal: row.terminal.name, min: row.terminal.min,
    ptuNumber: row.terminal.ptuNumber, ptuIssuedOn: row.terminal.ptuIssuedOn,
  });

  const actions = (
    <button
      type="button"
      disabled={noBranch}
      onClick={() => setDialog({ kind: 'register' })}
      className="bg-brand text-white px-4 py-2 rounded-md hover:bg-brand-dark transition-colors disabled:opacity-60"
    >
      Register terminal
    </button>
  );

  return (
    <PageLayout title="Terminals" actions={actions}>
      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-4">
        {vm.isTenantWide && (
          <div className="flex items-center gap-3">
            <label className="text-sm text-ink-secondary">Branch</label>
            <Select
              value={vm.branchId}
              onChange={vm.setBranchId}
              options={vm.branches.map((b) => ({ value: b.id, label: b.name }))}
              placeholder="Choose a branch"
              className="w-64"
            />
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
            {vm.isTenantWide && (
              <RowButton primary={!vm.invoice.series} onClick={() => setDialog({ kind: 'branchSeries' })}>
                {vm.invoice.series ? 'Renew' : 'Set series'}
              </RowButton>
            )}
            <RowButton onClick={() => setDialog({ kind: 'reserved' })}>Reserved numbers</RowButton>
            <span className="flex items-center gap-2">
              Invoice details:
              {detailsMissing ? <StatusBadge tone="warn">Incomplete</StatusBadge> : <StatusBadge tone="ok">Set</StatusBadge>}
            </span>
            {vm.isTenantWide && <RowButton onClick={() => setDialog({ kind: 'invoiceDetails' })}>Edit details</RowButton>}
          </div>
        )}

        {vm.error ? (
          <ErrorState message={vm.error instanceof Error ? vm.error.message : 'Could not load terminals'} onRetry={vm.reload} />
        ) : vm.isLoading ? (
          <SkeletonCards />
        ) : vm.rows.length === 0 ? (
          <TableEmptyState message={noBranch ? 'Choose a branch to see its terminals.' : 'No terminals yet. Register the first one for this branch.'} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {vm.rows.map((row) => (
              <TerminalCard
                key={row.terminal.id}
                row={row}
                invoice={vm.invoice}
                onOpen={() => setDialog({ kind: 'actions', row })}
                onEndOfDay={() => setDialog({ kind: 'day', row })}
              />
            ))}
          </ul>
        )}
        <p className="text-xs text-ink-muted">Click a terminal to see what you can do with it. Shift status refreshes every 30 seconds.</p>
      </div>

      {dialog?.kind === 'register' && (
        <Modal title="Register terminal" onClose={close} size="sm">
          <TerminalForm
            onClose={close}
            onSubmit={(d) => vm.register({ ...d, branchId: vm.branchId })}
          />
        </Modal>
      )}
      {dialog?.kind === 'actions' && (
        <Modal title={dialog.row.terminal.name} onClose={close}>
          <TerminalActions
            row={latest(dialog.row)}
            isTenantWide={vm.isTenantWide}
            onPick={(action) => openAction(action, latest(dialog.row))}
          />
        </Modal>
      )}
      {dialog?.kind === 'edit' && (
        <Modal title={`Edit ${dialog.row.terminal.name}`} onClose={close} size="sm">
          <TerminalForm initial={dialog.row.terminal} onClose={close} onSubmit={(d) => vm.update(dialog.row.terminal.id, { name: d.name, min: d.min, ptuNumber: d.ptuNumber, serialNumber: d.serialNumber })} />
        </Modal>
      )}
      {dialog?.kind === 'series' && (
        <Modal title={`Own invoice series: ${dialog.row.terminal.name}`} onClose={close} size="sm">
          <OrSeriesForm
            current={ownSeries(dialog.row)}
            hint="Only for a terminal that must count by itself. Without its own series it shares the branch's, which is what most stores need."
            onClose={close} onSubmit={(input) => vm.saveSeries(dialog.row.terminal.id, input)} />
        </Modal>
      )}
      {dialog?.kind === 'branchSeries' && (
        <Modal title={`Invoice series: ${vm.branchName}`} onClose={close} size="sm">
          <OrSeriesForm
            current={vm.invoice?.series ?? null}
            hint="All terminals of this branch share it. Tablets reserve their numbers from it by themselves."
            onClose={close}
            onSubmit={vm.saveBranchSeries}
          />
        </Modal>
      )}
      {dialog?.kind === 'invoiceDetails' && vm.invoice && (
        <Modal title={`Invoice details: ${vm.branchName}`} onClose={close} size="sm">
          <InvoiceDetailsForm details={vm.invoice.details} onClose={close} onSubmit={vm.saveInvoiceDetails} />
        </Modal>
      )}
      {dialog?.kind === 'reserved' && vm.invoice && (
        <Modal title={`Reserved numbers: ${vm.branchName}`} onClose={close} size="lg">
          <ReservedNumbers blocks={vm.invoice.blocks} />
        </Modal>
      )}
      {dialog?.kind === 'useBranch' && (
        <ConfirmModal
          title="Use branch series"
          message={useBranchMessage(dialog.row, vm.invoice?.series ?? null)}
          confirmLabel="Use branch series"
          onClose={close}
          onConfirm={async () => {
            if (await vm.useBranchSeries(dialog.row.terminal.id)) close();
          }}
        />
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
              const { terminal, status } = dialog.row;
              if (status) setDialog({ kind: 'force', row: { terminal, status: { ...status, sessionId, cashier } } });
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
      {dialog?.kind === 'pair' && (
        <Modal title={`Pair tablet: ${dialog.row.terminal.name}`} onClose={close} size="sm">
          <PairTabletDialog
            terminal={latest(dialog.row).terminal}
            onRequestCode={() => vm.requestPairingCode(dialog.row.terminal.id)}
            onClose={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'unpair' && (
        <ConfirmModal
          title="Unpair tablet"
          message={`The tablet on ${dialog.row.terminal.name} will be signed out right away. Use this for a lost or replaced tablet. Sales it has not synced yet stay on it until it is paired again.`}
          confirmLabel="Unpair"
          onClose={close}
          onConfirm={async () => {
            if (await vm.unpair(dialog.row.terminal.id)) close();
          }}
        />
      )}
      {dialog?.kind === 'toggle' && (
        <ConfirmModal
          title={dialog.row.terminal.isActive ? 'Deactivate terminal' : 'Activate terminal'}
          message={
            dialog.row.terminal.isActive
              ? `${dialog.row.terminal.name} will no longer be able to open shifts or record sales.`
              : `${dialog.row.terminal.name} will be able to open shifts again.`
          }
          confirmLabel={dialog.row.terminal.isActive ? 'Deactivate' : 'Activate'}
          onClose={close}
          onConfirm={async () => {
            if (await vm.update(dialog.row.terminal.id, { isActive: !dialog.row.terminal.isActive })) close();
          }}
        />
      )}
    </PageLayout>
  );
};

export default Terminals;
