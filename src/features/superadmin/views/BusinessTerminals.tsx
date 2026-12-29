import { useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import Select from '../../../shared/components/Select';
import { SkeletonCards } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { businessTypeLabel } from '../../../shared/models/businessTypes';
import { formatBusinessDate, formatManilaTime } from '../../terminals/models/readingFormat';
import type { Terminal } from '../../terminals/models/terminalTypes';
import ChangesList from '../../terminals/views/ChangesList';
import SeriesStatus, { LeftBadge } from '../../terminals/views/SeriesStatus';
import type { BusinessBranch } from '../models/terminalAdminApi';
import { useBusinessTerminals } from '../viewModels/useBusinessTerminals';
import InvoiceDetailsForm from './InvoiceDetailsForm';
import OrSeriesForm from './OrSeriesForm';
import PairTabletDialog from './PairTabletDialog';
import { ActionButton, OWNER_SEES_REASON, ReasonModal, StatusPill } from './parts';
import TerminalForm from './TerminalForm';

type TerminalAction = 'edit' | 'pair' | 'unpair' | 'useBranch' | 'toggle' | 'changes';
type Dialog = { kind: 'register' | 'branchSeries' | 'invoiceDetails' | 'bir' } | { kind: TerminalAction; terminal: Terminal };

const useBranchMessage = (t: Terminal, branch: BusinessBranch): string =>
  branch.series
    ? `${t.name} will take its numbers from the branch series ${branch.series.series}. The ${(t.orRemaining ?? 0).toLocaleString()} unused numbers of its own series ${t.orSeries} will not be used.`
    : `This branch has no series yet, so ${t.orSeries} becomes the branch series, continuing at number ${t.orNextNumber}. All terminals of the branch will share it.`;

const Detail: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[6.5rem_1fr] gap-2">
    <dt className="text-ink-muted">{label}</dt>
    <dd className="min-w-0 text-ink-primary [overflow-wrap:anywhere]">{children}</dd>
  </div>
);

interface TerminalItemProps {
  terminal: Terminal;
  branch: BusinessBranch;
  birAccredited: boolean;
  onPick: (action: TerminalAction) => void;
}

const TerminalItem: React.FC<TerminalItemProps> = ({ terminal: t, branch, birAccredited, onPick }) => (
  <li className="flex flex-col rounded-lg border border-line bg-white p-5 text-sm">
    <div className="flex items-start justify-between gap-3">
      <h3 className="min-w-0 break-words text-lg font-semibold text-ink-primary">{t.name}</h3>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {!t.isActive && <StatusPill tone="bad">Deactivated</StatusPill>}
        <StatusPill tone={t.isPaired ? 'good' : 'wait'}>{t.isPaired ? 'Tablet paired' : 'No tablet paired'}</StatusPill>
      </div>
    </div>
    <dl className="mb-4 mt-4 space-y-2 border-t border-line pt-4">
      {birAccredited && (
        <>
          <Detail label="MIN">{t.min ?? 'Not set'}</Detail>
          <Detail label="Permit to Use">
            {t.ptuNumber ?? 'Not set'}
            {t.ptuNumber && t.ptuIssuedOn && <span className="text-ink-muted">, issued {formatBusinessDate(t.ptuIssuedOn)}</span>}
          </Detail>
          <Detail label="Serial no.">{t.serialNumber ?? 'Not set'}</Detail>
        </>
      )}
      {t.isPaired && (
        <Detail label="Paired">
          {formatManilaTime(t.pairedAt)}
          {t.pairedByName && ` by ${t.pairedByName}`}
        </Detail>
      )}
      <Detail label="Invoices">
        <SeriesStatus terminal={t} invoice={{ ...branch, birAccredited }} />
      </Detail>
    </dl>
    <div className="mt-auto flex flex-wrap gap-2">
      <ActionButton onClick={() => onPick('edit')}>Edit details</ActionButton>
      {t.isActive && <ActionButton onClick={() => onPick('pair')}>{t.isPaired ? 'Pair another tablet' : 'Pair tablet'}</ActionButton>}
      {t.isPaired && (
        <ActionButton variant="danger" onClick={() => onPick('unpair')}>
          Unpair
        </ActionButton>
      )}
      {t.orSeries && <ActionButton onClick={() => onPick('useBranch')}>Use branch series</ActionButton>}
      <ActionButton onClick={() => onPick('changes')}>Changes</ActionButton>
      <ActionButton variant={t.isActive ? 'danger' : 'neutral'} onClick={() => onPick('toggle')}>
        {t.isActive ? 'Deactivate' : 'Activate'}
      </ActionButton>
    </div>
  </li>
);

interface BranchInvoicesProps {
  branch: BusinessBranch;
  birAccredited: boolean;
  onSeries: () => void;
  onDetails: () => void;
}

const BranchInvoices: React.FC<BranchInvoicesProps> = ({ branch, birAccredited, onSeries, onDetails }) => {
  const { series, details: d } = branch;
  const complete = d.registeredName && d.registeredAddress && (d.tin || !birAccredited);
  return (
    <div className="grid gap-4 rounded-lg border border-line bg-white p-5 text-sm sm:grid-cols-2">
      <div className="space-y-2">
        <h3 className="font-semibold text-ink-primary">Invoice series of the branch</h3>
        {series ? (
          <p className="text-ink-secondary">
            <span className="font-mono font-medium text-ink-primary">{series.series}</span>, next {series.nextNumber.toLocaleString()} of{' '}
            {series.rangeEnd.toLocaleString()} <LeftBadge left={series.remaining} />
          </p>
        ) : (
          <p className="text-ink-secondary">Not set. Its terminals cannot sell without one.</p>
        )}
        <ActionButton onClick={onSeries}>{series ? 'Renew series' : 'Set series'}</ActionButton>
      </div>
      <div className="space-y-2">
        <h3 className="flex items-center gap-2 font-semibold text-ink-primary">
          Invoice details {!complete && <StatusPill tone="wait">Incomplete</StatusPill>}
        </h3>
        <p className="whitespace-pre-line text-ink-secondary">{[d.registeredName, birAccredited && d.tin, d.registeredAddress].filter(Boolean).join('\n') || 'Not set'}</p>
        <ActionButton onClick={onDetails}>Edit invoice details</ActionButton>
      </div>
    </div>
  );
};

/** One business as the super admin sets it up: its branches' invoice numbers and its terminals. */
const BusinessTerminals: React.FC<{ tenantId: string; onBack: () => void }> = ({ tenantId, onBack }) => {
  const vm = useBusinessTerminals(tenantId);
  const { business, branch } = vm;
  const birAccredited = business?.birAccredited !== false;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => {
    setDialog(null);
    vm.setIsPairing(false);
  };
  const pick = (kind: TerminalAction, terminal: Terminal) => {
    setDialog({ kind, terminal });
    vm.setIsPairing(kind === 'pair');
  };
  /** The list refreshes while a dialog is open, so show what the terminal is now. */
  const latest = (t: Terminal) => vm.terminals.find((x) => x.id === t.id) ?? t;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-line bg-white p-6">
        <button type="button" onClick={onBack} className="mb-3 block text-sm font-medium text-ink-secondary hover:text-ink-primary hover:underline">
          ← All businesses
        </button>
        {business && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-semibold text-ink-primary">{business.name}</h2>
              <span className="text-sm text-ink-muted">{businessTypeLabel(business.businessType)}</span>
              {!business.isActive && <StatusPill tone="bad">{business.isClosed ? 'Closed by owner' : 'Suspended'}</StatusPill>}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
              <div>
                <p className="flex items-center gap-2 font-semibold text-ink-primary">
                  BIR accreditation <StatusPill tone={birAccredited ? 'good' : 'off'}>{birAccredited ? 'On' : 'Off'}</StatusPill>
                </p>
                <p className="mt-1 text-ink-muted">
                  {birAccredited
                    ? 'Its tablets print invoices with the TIN, MIN and Permit to Use.'
                    : 'Its tablets print sales slips without the TIN, MIN and Permit to Use.'}
                </p>
              </div>
              <ActionButton onClick={() => setDialog({ kind: 'bir' })}>{birAccredited ? 'Turn off' : 'Turn on'}</ActionButton>
            </div>
          </>
        )}
      </div>

      {vm.error ? (
        <ErrorState message={vm.error} onRetry={vm.reload} />
      ) : vm.isLoading ? (
        <SkeletonCards />
      ) : !branch ? (
        <TableEmptyState message="This business has no branches yet. Its owner adds them." />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink-secondary">Branch</span>
              <Select
                value={branch.branchId}
                onChange={vm.setBranchId}
                options={(business?.branches ?? []).map((b) => ({ value: b.branchId, label: b.isActive ? b.name : `${b.name} (inactive)` }))}
                className="w-64"
              />
            </div>
            <button
              type="button"
              onClick={() => setDialog({ kind: 'register' })}
              className="rounded-md bg-brand px-4 py-2 text-white transition-colors hover:bg-brand-dark"
            >
              Register terminal
            </button>
          </div>
          <BranchInvoices branch={branch} birAccredited={birAccredited} onSeries={() => setDialog({ kind: 'branchSeries' })} onDetails={() => setDialog({ kind: 'invoiceDetails' })} />
          {vm.terminals.length === 0 ? (
            <TableEmptyState message="No terminals yet. Register the first one for this branch." />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {vm.terminals.map((t) => (
                <TerminalItem key={t.id} terminal={t} branch={branch} birAccredited={birAccredited} onPick={(action) => pick(action, t)} />
              ))}
            </ul>
          )}
        </>
      )}

      {dialog?.kind === 'bir' && business && (
        <ConfirmModal
          title={birAccredited ? 'Turn off BIR accreditation' : 'Turn on BIR accreditation'}
          message={
            birAccredited
              ? `The tablets of "${business.name}" will print sales slips instead of invoices, without the TIN, MIN, serial number, Permit to Use and the lines at the bottom. Sales still get their numbers from the branch series. What was entered stays saved. Online tablets follow within a minute.`
              : `The tablets of "${business.name}" will print invoices again, with the TIN, MIN, serial number, Permit to Use and the lines at the bottom. Check first that these are filled in. Online tablets follow within a minute.`
          }
          confirmLabel={birAccredited ? 'Turn off' : 'Turn on'}
          onConfirm={async () => {
            if (await vm.setBir(!birAccredited)) close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'register' && branch && (
        <Modal title={`Register terminal: ${branch.name}`} onClose={close} size="sm">
          <TerminalForm birAccredited={birAccredited} onClose={close} onSubmit={vm.register} />
        </Modal>
      )}
      {dialog?.kind === 'branchSeries' && branch && (
        <Modal title={`Invoice series: ${branch.name}`} onClose={close} size="sm">
          <OrSeriesForm current={branch.series} hint="All terminals of this branch share it." onClose={close} onSubmit={vm.saveBranchSeries} />
        </Modal>
      )}
      {dialog?.kind === 'invoiceDetails' && branch && (
        <Modal title={`Invoice details: ${branch.name}`} onClose={close} size="sm">
          <InvoiceDetailsForm details={branch.details} birAccredited={birAccredited} onClose={close} onSubmit={vm.saveInvoiceDetails} />
        </Modal>
      )}
      {dialog && 'terminal' in dialog && branch && (
        <TerminalDialog dialog={{ ...dialog, terminal: latest(dialog.terminal) }} branch={branch} birAccredited={birAccredited} tenantId={tenantId} vm={vm} onClose={close} />
      )}
    </div>
  );
};

interface TerminalDialogProps {
  dialog: { kind: TerminalAction; terminal: Terminal };
  branch: BusinessBranch;
  birAccredited: boolean;
  tenantId: string;
  vm: ReturnType<typeof useBusinessTerminals>;
  onClose: () => void;
}

const TerminalDialog: React.FC<TerminalDialogProps> = ({ dialog: { kind, terminal: t }, branch, birAccredited, tenantId, vm, onClose }) => {
  switch (kind) {
    case 'edit':
      return (
        <Modal title={`Edit ${t.name}`} onClose={onClose} size="sm">
          <TerminalForm initial={t} birAccredited={birAccredited} onClose={onClose} onSubmit={(input) => vm.update(t.id, input)} />
        </Modal>
      );
    case 'pair':
      return (
        <Modal title={`Pair tablet: ${t.name}`} onClose={onClose} size="sm">
          <PairTabletDialog terminal={t} onRequestCode={(reason) => vm.requestPairingCode(t.id, reason)} onClose={onClose} />
        </Modal>
      );
    case 'changes':
      return (
        <Modal title={`Changes: ${t.name}`} onClose={onClose} size="lg">
          <ChangesList terminalId={t.id} tenantId={tenantId} />
        </Modal>
      );
    case 'unpair':
      return (
        <ReasonModal
          title="Unpair tablet"
          message={`The tablet on ${t.name} will be signed out right away. Use this for a lost or replaced tablet. Sales it has not synced yet stay on it until it is paired again.`}
          confirmLabel="Unpair"
          hint={OWNER_SEES_REASON}
          onConfirm={(reason) => vm.unpair(t.id, reason)}
          onClose={onClose}
        />
      );
    case 'useBranch':
      return (
        <ReasonModal
          title="Use branch series"
          message={useBranchMessage(t, branch)}
          confirmLabel="Use branch series"
          hint={OWNER_SEES_REASON}
          onConfirm={(reason) => vm.useBranchSeries(t.id, reason)}
          onClose={onClose}
        />
      );
    case 'toggle':
      return (
        <ReasonModal
          title={t.isActive ? 'Deactivate terminal' : 'Activate terminal'}
          message={t.isActive ? `${t.name} will no longer be able to open shifts or record sales.` : `${t.name} will be able to open shifts again.`}
          confirmLabel={t.isActive ? 'Deactivate' : 'Activate'}
          hint={OWNER_SEES_REASON}
          onConfirm={(reason) => vm.setActive(t.id, !t.isActive, reason)}
          onClose={onClose}
        />
      );
  }
};

export default BusinessTerminals;
