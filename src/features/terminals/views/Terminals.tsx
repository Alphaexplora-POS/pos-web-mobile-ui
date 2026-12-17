import { useState } from 'react';
import PageLayout from '../../../shared/components/PageLayout';
import ErrorState from '../../../shared/components/ErrorState';
import Modal from '../../../shared/components/Modal';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import Select from '../../../shared/components/Select';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { useTerminalsViewModel } from '../viewModels/useTerminalsViewModel';
import type { TerminalRow } from '../viewModels/useTerminalsViewModel';
import { OR_LOW_THRESHOLD } from '../models/terminalTypes';
import TerminalForm from './TerminalForm';
import OrSeriesForm from './OrSeriesForm';
import ForceCloseDialog from './ForceCloseDialog';

type Dialog =
  | { kind: 'register' }
  | { kind: 'edit'; row: TerminalRow }
  | { kind: 'series'; row: TerminalRow }
  | { kind: 'force'; row: TerminalRow }
  | { kind: 'toggle'; row: TerminalRow };

const formatTime = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

const Badge: React.FC<{ tone: 'ok' | 'warn' | 'muted' | 'bad'; children: React.ReactNode }> = ({ tone, children }) => (
  <span
    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
      tone === 'ok'
        ? 'bg-green-100 text-green-800'
        : tone === 'warn'
          ? 'bg-amber-100 text-amber-800'
          : tone === 'bad'
            ? 'bg-error/10 text-error'
            : 'bg-canvas text-ink-muted'
    }`}
  >
    {children}
  </span>
);

const RowButton: React.FC<{ onClick: () => void; children: React.ReactNode; danger?: boolean }> = ({ onClick, children, danger = false }) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-sm px-3 py-1 rounded-md border transition-colors ${
      danger ? 'border-error text-error hover:bg-error/5' : 'border-line text-ink-secondary hover:bg-canvas'
    }`}
  >
    {children}
  </button>
);

const orBadge = (row: TerminalRow) => {
  const t = row.terminal;
  if (!t.orSeries) return <Badge tone="warn">No OR series</Badge>;
  const left = t.orRemaining ?? 0;
  if (left === 0) return <Badge tone="bad">Range used up</Badge>;
  if (left <= OR_LOW_THRESHOLD) return <Badge tone="warn">{left.toLocaleString()} left</Badge>;
  return <Badge tone="ok">{left.toLocaleString()} left</Badge>;
};

const Terminals: React.FC = () => {
  const vm = useTerminalsViewModel();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const noBranch = vm.branchId === '';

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

        {vm.error ? (
          <ErrorState message={vm.error instanceof Error ? vm.error.message : 'Could not load terminals'} onRetry={vm.reload} />
        ) : vm.isLoading ? (
          <SkeletonTable headers={['Terminal', 'Shift', 'End of day', 'OR series', 'Actions']} />
        ) : vm.rows.length === 0 ? (
          <TableEmptyState message={noBranch ? 'Choose a branch to see its terminals.' : 'No terminals yet. Register the first one for this branch.'} />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-canvas border-b border-line text-left text-ink-muted">
                  <th className="py-2 pl-4 font-semibold">Terminal</th>
                  <th className="py-2 font-semibold">Shift</th>
                  <th className="py-2 font-semibold">End of day</th>
                  <th className="py-2 font-semibold">OR series</th>
                  <th className="py-2 pr-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vm.rows.map((row) => {
                  const { terminal: t, status: s } = row;
                  return (
                    <tr key={t.id} className="border-b border-line last:border-0 align-top">
                      <td className="py-3 pl-4">
                        <div className="font-medium text-ink-primary">
                          {t.name} {!t.isActive && <Badge tone="muted">Deactivated</Badge>}
                        </div>
                        <div className="text-xs text-ink-muted font-mono">MIN {t.min ?? 'not set'}</div>
                        <div className="text-xs text-ink-muted">{t.deviceId ? 'Tablet linked' : 'No tablet linked yet'}</div>
                      </td>
                      <td className="py-3">
                        {s?.status === 'open' ? (
                          <>
                            <Badge tone="ok">Open</Badge>
                            <div className="mt-1 text-ink-secondary">{s.cashier}</div>
                            <div className="text-xs text-ink-muted">since {formatTime(s.shiftStartedAt)}</div>
                          </>
                        ) : (
                          <Badge tone="muted">No open shift</Badge>
                        )}
                      </td>
                      <td className="py-3">
                        {s?.zDoneToday ? <Badge tone="ok">Z-reading done</Badge> : <Badge tone="muted">Not yet today</Badge>}
                        <div className="mt-1 text-xs text-ink-muted">Z #{t.zCounter} so far</div>
                      </td>
                      <td className="py-3">
                        {orBadge(row)}
                        {t.orSeries && (
                          <div className="mt-1 text-xs text-ink-muted font-mono">
                            {t.orSeries} · next {t.orNextNumber} / {t.orRangeEnd}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <RowButton onClick={() => setDialog({ kind: 'series', row })}>{t.orSeries ? 'Renew OR series' : 'Set OR series'}</RowButton>
                          <RowButton onClick={() => setDialog({ kind: 'edit', row })}>Edit</RowButton>
                          {s?.status === 'open' && s.sessionId && (
                            <RowButton danger onClick={() => setDialog({ kind: 'force', row })}>
                              Force-close shift
                            </RowButton>
                          )}
                          <RowButton onClick={() => setDialog({ kind: 'toggle', row })}>{t.isActive ? 'Deactivate' : 'Activate'}</RowButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-ink-muted">Shift status refreshes every 30 seconds.</p>
      </div>

      {dialog?.kind === 'register' && (
        <Modal title="Register terminal" onClose={close} size="sm">
          <TerminalForm
            onClose={close}
            onSubmit={(d) => vm.register({ branchId: vm.branchId, name: d.name, min: d.min, deviceId: d.deviceId })}
          />
        </Modal>
      )}
      {dialog?.kind === 'edit' && (
        <Modal title={`Edit ${dialog.row.terminal.name}`} onClose={close} size="sm">
          <TerminalForm initial={dialog.row.terminal} onClose={close} onSubmit={(d) => vm.update(dialog.row.terminal.id, { name: d.name, min: d.min })} />
        </Modal>
      )}
      {dialog?.kind === 'series' && (
        <Modal title={`OR series: ${dialog.row.terminal.name}`} onClose={close} size="sm">
          <OrSeriesForm terminal={dialog.row.terminal} onClose={close} onSubmit={(input) => vm.saveSeries(dialog.row.terminal.id, input)} />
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
