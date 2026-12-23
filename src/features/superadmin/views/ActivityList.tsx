import ErrorState from '../../../shared/components/ErrorState';
import Pagination from '../../../shared/components/Pagination';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import { activityReason, describeActivity } from '../models/businessesApi';
import { useActivityViewModel } from '../viewModels/useBusinessesViewModel';

/** What every super admin did, newest first. */
const ActivityList: React.FC = () => {
  const page = useActivityViewModel();

  if (page.error) return <ErrorState message={page.error} onRetry={page.refetch} />;
  return (
    <ViewportTable>
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        {page.loading && page.totalCount === 0 ? (
          <SkeletonTable headers={['When', 'Super admin', 'Business', 'What was done']} rows={5} />
        ) : page.items.length === 0 ? (
          <TableEmptyState message="Nothing has been done yet" />
        ) : (
          <table className="w-full text-base">
            <thead>
              <tr className="bg-canvas border-b border-line">
                <th className="py-3 pl-4 pr-3 text-left font-semibold text-ink-muted">When</th>
                <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Super admin</th>
                <th className="py-3 pr-3 text-left font-semibold text-ink-muted">Business</th>
                <th className="py-3 pr-4 text-left font-semibold text-ink-muted">What was done</th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((entry) => {
                const reason = activityReason(entry);
                return (
                  <tr key={entry.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap py-2.5 pl-4 pr-3 text-ink-secondary">{new Date(entry.createdAt).toLocaleString()}</td>
                    <td className="py-2.5 pr-3 text-ink-secondary">{entry.actorName ?? '—'}</td>
                    <td className="py-2.5 pr-3 font-medium text-ink-primary">{entry.tenantName ?? '—'}</td>
                    <td className="py-2.5 pr-4 text-ink-secondary">
                      {describeActivity(entry)}
                      {reason && <div className="text-sm text-ink-muted [overflow-wrap:anywhere]">Reason: {reason}</div>}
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
  );
};

export default ActivityList;
