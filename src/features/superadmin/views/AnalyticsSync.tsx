import { useState } from 'react';
import PageLayout from '../../../shared/components/PageLayout';
import ErrorState from '../../../shared/components/ErrorState';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import Modal from '../../../shared/components/Modal';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { INTERVAL_OPTIONS, useAnalyticsSyncViewModel } from '../viewModels/useAnalyticsSyncViewModel';
import type { RefreshRun, SyncMode, TenantSync } from '../models/analyticsSyncApi';

const formatDateTime = (value: string | null): string => {
  if (!value) return 'Never';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
};

const peso = (n: number): string => `₱${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const driftLabel = (net: number | null, tx: number | null): string => {
  if (net === null || tx === null) return '';
  if (net === 0 && tx === 0) return 'Exact';
  return `Corrected ${net < 0 ? '-' : '+'}${peso(net)} (${tx > 0 ? '+' : ''}${tx} sales)`;
};

const ActionButton: React.FC<{ children: React.ReactNode; onClick: () => void; disabled?: boolean }> = ({
  children,
  onClick,
  disabled = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="text-sm px-4 py-1.5 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors disabled:opacity-50"
  >
    {children}
  </button>
);

const selectClass =
  'rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink-primary disabled:opacity-50 disabled:bg-canvas';

type Pending =
  | { kind: 'mode'; tenant: TenantSync; syncMode: SyncMode }
  | { kind: 'refresh'; tenant: TenantSync };

const HistoryTable: React.FC<{ rows: RefreshRun[] }> = ({ rows }) => (
  <table className="w-full text-sm">
    <thead>
      <tr className="bg-canvas border-b border-line">
        <th className="py-2 pl-3 text-left font-semibold text-ink-muted">When</th>
        <th className="py-2 text-left font-semibold text-ink-muted">Type</th>
        <th className="py-2 text-left font-semibold text-ink-muted">Days covered</th>
        <th className="py-2 pr-3 text-left font-semibold text-ink-muted">Result</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((r) => (
        <tr key={`${r.ran_at}-${r.kind}`} className="border-b border-line last:border-0">
          <td className="py-2 pl-3 text-ink-secondary">{formatDateTime(r.ran_at)}</td>
          <td className="py-2 capitalize text-ink-secondary">{r.kind}</td>
          <td className="py-2 text-ink-secondary">
            {r.from_date} to {r.to_date}
          </td>
          <td className="py-2 pr-3 text-ink-secondary">{driftLabel(r.drift_net, r.drift_tx)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const AnalyticsSync: React.FC = () => {
  const vm = useAnalyticsSyncViewModel();
  const [pending, setPending] = useState<Pending | null>(null);

  const confirmPending = async () => {
    if (!pending) return;
    const ok =
      pending.kind === 'mode'
        ? await vm.changeSync(
            pending.tenant.tenant_id,
            pending.syncMode,
            pending.syncMode === 'scheduled' ? pending.tenant.interval_minutes : undefined,
          )
        : await vm.refreshNow(pending.tenant.tenant_id);
    if (ok) setPending(null);
  };

  const historyTenant = vm.tenants.find((t) => t.tenant_id === vm.historyTenantId) ?? null;
  const anyScheduled = vm.tenants.some((t) => t.sync_mode === 'scheduled');

  return (
    <PageLayout title="Analytics Sync">
      <p className="mb-4 max-w-3xl text-sm text-ink-secondary">
        <strong>Real-time</strong> updates the dashboard numbers with every sale. <strong>Scheduled</strong> keeps
        checkout lighter and rebuilds the numbers on a timer instead. <strong>Refresh now</strong> rebuilds the last 7
        days from the sales records at any time.
      </p>

      {vm.error && (
        <div className="mb-4">
          <ErrorState message={vm.error} onRetry={vm.reload} />
        </div>
      )}

      {vm.scheduler && (!vm.scheduler.available || !vm.scheduler.active) && (
        <div role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          {vm.scheduler.available
            ? 'The automatic refresh jobs are not running.'
            : 'Scheduled refresh is not available on this database.'}{' '}
          {anyScheduled
            ? 'Tenants set to Scheduled will not update on their own. Use Refresh now, or switch them back to Real-time.'
            : 'Keep tenants on Real-time until this is fixed.'}
        </div>
      )}

      <div className="bg-white rounded-lg border border-line p-6">
        {vm.isLoading ? (
          <SkeletonTable headers={['Business', 'Mode', 'Interval', 'Last refreshed', 'Last check', '']} rows={5} />
        ) : vm.tenants.length === 0 ? (
          <TableEmptyState message="No businesses yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Business</th>
                  <th className="py-3 text-left font-semibold text-ink-muted">Mode</th>
                  <th className="py-3 text-left font-semibold text-ink-muted">Refresh every</th>
                  <th className="py-3 text-left font-semibold text-ink-muted">Last refreshed</th>
                  <th className="py-3 text-left font-semibold text-ink-muted">Last check</th>
                  <th className="py-3 pr-4 text-right font-semibold text-ink-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vm.tenants.map((t) => {
                  const busy = vm.busyTenantId === t.tenant_id;
                  return (
                    <tr key={t.tenant_id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                      <td className="py-3.5 pl-4 font-medium text-ink-primary">
                        {t.tenant_name}
                        {!t.is_active && <span className="ml-2 text-xs text-ink-muted">(inactive)</span>}
                      </td>
                      <td className="py-3.5">
                        <select
                          aria-label={`Sync mode for ${t.tenant_name}`}
                          className={selectClass}
                          value={t.sync_mode}
                          disabled={busy}
                          onChange={(e) => setPending({ kind: 'mode', tenant: t, syncMode: e.target.value as SyncMode })}
                        >
                          <option value="realtime">Real-time</option>
                          <option value="scheduled">Scheduled</option>
                        </select>
                      </td>
                      <td className="py-3.5">
                        <select
                          aria-label={`Refresh interval for ${t.tenant_name}`}
                          className={selectClass}
                          value={t.interval_minutes}
                          disabled={busy || t.sync_mode !== 'scheduled'}
                          onChange={(e) => void vm.changeSync(t.tenant_id, 'scheduled', Number(e.target.value))}
                        >
                          {INTERVAL_OPTIONS.some((o) => o.value === t.interval_minutes) ? null : (
                            <option value={t.interval_minutes}>{t.interval_minutes} minutes</option>
                          )}
                          {INTERVAL_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 text-ink-secondary">
                        {t.sync_mode === 'realtime' ? 'Live' : formatDateTime(t.last_refreshed_at)}
                      </td>
                      <td className="py-3.5 text-ink-secondary">
                        {t.last_run_at ? (
                          <>
                            <span className="capitalize">{t.last_run_kind}</span>, {formatDateTime(t.last_run_at)}
                            <br />
                            <span className="text-xs text-ink-muted">{driftLabel(t.last_run_drift_net, t.last_run_drift_tx)}</span>
                          </>
                        ) : (
                          'Never'
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center justify-end gap-2">
                          <ActionButton disabled={busy} onClick={() => setPending({ kind: 'refresh', tenant: t })}>
                            {busy ? 'Working…' : 'Refresh now'}
                          </ActionButton>
                          <ActionButton disabled={busy} onClick={() => vm.openHistory(t.tenant_id)}>
                            History
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {vm.scheduler && <p className="mt-4 text-xs text-ink-muted">{vm.scheduler.note}</p>}
      </div>

      {pending && (
        <ConfirmModal
          title={pending.kind === 'refresh' ? 'Refresh analytics' : 'Change sync mode'}
          message={
            pending.kind === 'refresh'
              ? `Rebuild the last 7 days of analytics for ${pending.tenant.tenant_name} from its sales records?`
              : pending.syncMode === 'scheduled'
                ? `Switch ${pending.tenant.tenant_name} to Scheduled? Dashboard numbers will refresh every ${pending.tenant.interval_minutes} minutes instead of with every sale.`
                : `Switch ${pending.tenant.tenant_name} back to Real-time? Sales made while it was scheduled are caught up first.`
          }
          confirmLabel={pending.kind === 'refresh' ? 'Refresh' : 'Switch'}
          onConfirm={confirmPending}
          onClose={() => setPending(null)}
        />
      )}

      {historyTenant && (
        <Modal title={`Refresh history: ${historyTenant.tenant_name}`} size="lg" onClose={vm.closeHistory}>
          {vm.historyError ? (
            <ErrorState message={vm.historyError} />
          ) : vm.isHistoryLoading ? (
            <p className="text-sm text-ink-secondary">Loading…</p>
          ) : vm.history.length === 0 ? (
            <TableEmptyState message="No refreshes yet" />
          ) : (
            <HistoryTable rows={vm.history} />
          )}
        </Modal>
      )}
    </PageLayout>
  );
};

export default AnalyticsSync;
