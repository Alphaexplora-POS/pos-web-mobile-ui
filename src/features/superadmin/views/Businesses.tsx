import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import ErrorState from '../../../shared/components/ErrorState';
import PageLayout from '../../../shared/components/PageLayout';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { businessTypeLabel } from '../../../shared/models/businessTypes';
import { BUSINESS_STATUS_LABELS, type Business, type BusinessStatus } from '../models/businessesApi';
import { useBusinessesViewModel } from '../viewModels/useBusinessesViewModel';
import ActivityList from './ActivityList';
import BusinessTerminals from './BusinessTerminals';
import ChangeTypeModal from './ChangeTypeModal';
import { ActionButton, formatDate, ReasonModal, SearchBox, StatusPill } from './parts';

type Section = 'list' | 'activity';
const SECTIONS: { key: Section; label: string }[] = [
  { key: 'list', label: 'Businesses' },
  { key: 'activity', label: 'Activity log' },
];
const asSection = (value: string | null): Section | null => SECTIONS.find((s) => s.key === value)?.key ?? null;

const TONE: Record<BusinessStatus, 'good' | 'wait' | 'bad' | 'off'> = {
  active: 'good',
  pending: 'wait',
  rejected: 'bad',
  suspended: 'bad',
  closed: 'off',
};
const STATUS_OPTIONS: { value: BusinessStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(BUSINESS_STATUS_LABELS) as BusinessStatus[]).map((s) => ({ value: s, label: BUSINESS_STATUS_LABELS[s] })),
];

const BusinessList: React.FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
  const [target, setTarget] = useState<{ business: Business; action: 'suspend' | 'reactivate' | 'type' } | null>(null);
  const vm = useBusinessesViewModel();
  const { page } = vm;
  const close = () => setTarget(null);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox value={vm.search} onChange={vm.setSearch} label="Search business name" />
        <Select
          value={vm.status || 'all'}
          onChange={(v) => vm.setStatus(v === 'all' ? '' : v)}
          options={STATUS_OPTIONS}
          className="w-full sm:w-56"
        />
      </div>
      {page.error && (
        <div className="mb-4">
          <ErrorState message={page.error} onRetry={page.refetch} />
        </div>
      )}
      <ViewportTable>
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          {page.loading && page.totalCount === 0 ? (
            <SkeletonTable headers={['Business', 'Owner', 'Branches', 'Registered', 'Status', '']} rows={5} />
          ) : page.items.length === 0 ? (
            <TableEmptyState message={vm.search || vm.status ? 'No business matches' : 'No businesses yet'} />
          ) : (
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  <th className="py-3 pl-4 pr-3 text-left font-semibold text-ink-muted">Business</th>
                  <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Owner</th>
                  <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Branches</th>
                  <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Registered</th>
                  <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Status</th>
                  <th className="py-3 pr-4 text-right font-semibold text-ink-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((b) => {
                  const busy = vm.busyId === b.id;
                  return (
                    <tr key={b.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="font-medium text-ink-primary">{b.name}</div>
                        <div className="text-sm text-ink-muted">{businessTypeLabel(b.businessType)}{!b.birAccredited && ', no BIR accreditation'}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="text-ink-secondary">{b.owner?.name ?? '—'}</div>
                        <div className="text-sm text-ink-muted [overflow-wrap:anywhere]">{b.owner?.email}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-ink-secondary">{b._count?.branches ?? 0}</td>
                      <td className="py-2.5 pr-3 text-ink-secondary">{formatDate(b.createdAt)}</td>
                      <td className="py-2.5 pr-3">
                        <StatusPill tone={TONE[b.status]}>{BUSINESS_STATUS_LABELS[b.status]}</StatusPill>
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center justify-end gap-2">
                          <ActionButton onClick={() => onOpen(b.id)}>Terminals</ActionButton>
                          {b.status !== 'closed' && (
                            <ActionButton onClick={() => setTarget({ business: b, action: 'type' })} disabled={busy}>Change type</ActionButton>
                          )}
                          {b.status === 'active' && (
                            <ActionButton variant="danger" onClick={() => setTarget({ business: b, action: 'suspend' })} disabled={busy}>Suspend</ActionButton>
                          )}
                          {(b.status === 'suspended' || b.status === 'closed') && (
                            <ActionButton onClick={() => setTarget({ business: b, action: 'reactivate' })} disabled={busy}>
                              {b.status === 'closed' ? 'Reopen' : 'Reactivate'}
                            </ActionButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {page.totalCount > 0 && (
          <Pagination
            page={page.page}
            totalPages={page.totalPages}
            onPageChange={page.goToPage}
            totalCount={page.totalCount}
            pageStart={page.pageStart}
            pageEnd={page.pageEnd}
          />
        )}
      </ViewportTable>

      {target?.action === 'suspend' && (
        <ReasonModal
          title="Suspend business"
          message={`Suspend "${target.business.name}"? Its owner and managers cannot sign in, and its tablets stop selling, until you reactivate it. A tablet without internet only stops once it is online again. Nothing is deleted.`}
          confirmLabel="Suspend"
          onConfirm={(reason) => vm.suspend(target.business, reason)}
          onClose={close}
        />
      )}
      {target?.action === 'reactivate' && (
        <ConfirmModal
          title={target.business.status === 'closed' ? 'Reopen business' : 'Reactivate business'}
          message={
            target.business.status === 'closed'
              ? `The owner of "${target.business.name}" closed it. Open it again? Its people and tablets can then work as before.`
              : `Reactivate "${target.business.name}"? Its people and tablets can then work as before.`
          }
          confirmLabel={target.business.status === 'closed' ? 'Reopen' : 'Reactivate'}
          onConfirm={async () => {
            if (await vm.reactivate(target.business)) close();
          }}
          onClose={close}
        />
      )}
      {target?.action === 'type' && (
        <ChangeTypeModal business={target.business} onSave={(type) => vm.changeType(target.business, type)} onClose={close} />
      )}
    </>
  );
};

const Businesses: React.FC = () => {
  const [section, setSection] = useUrlSection<Section>('section', 'list', asSection);
  // The opened business is in the address, so refresh and the browser's Back button work.
  const [params, setParams] = useSearchParams();
  const opened = params.get('business');

  if (opened) {
    return (
      <PageLayout title="Terminals">
        <BusinessTerminals key={opened} tenantId={opened} onBack={() => setParams({})} />
      </PageLayout>
    );
  }
  return (
    <PageLayout title="Businesses">
      <div className="mb-4 inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setSection(s.key)}
            className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
              section === s.key ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-canvas'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-lg border border-line p-6">
        {section === 'list' ? <BusinessList onOpen={(id) => setParams({ business: id })} /> : <ActivityList />}
      </div>
    </PageLayout>
  );
};

export default Businesses;
