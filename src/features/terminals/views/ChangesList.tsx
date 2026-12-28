import ErrorState from '../../../shared/components/ErrorState';
import LoadingState from '../../../shared/components/LoadingState';
import Pagination from '../../../shared/components/Pagination';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { formatManilaTime } from '../models/readingFormat';
import { changedFields, CHANGES_PAGE_SIZE, fetchTerminalChanges, terminalActionText, type TerminalChange } from '../models/terminalChanges';
import { TERMINALS_KEY } from '../viewModels/useTerminalsViewModel';

const ROLES: Record<string, string> = {
  superadmin: 'Steward support',
  owner: 'Owner',
  area_manager: 'Area manager',
  manager: 'Manager',
  supervisor: 'Supervisor',
  terminal: 'Tablet',
};

const ChangeItem: React.FC<{ change: TerminalChange }> = ({ change: c }) => {
  const fields = changedFields(c);
  const role = c.byRole ? (ROLES[c.byRole] ?? c.byRole) : null;
  return (
    <li className="rounded-lg border border-line p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-medium text-ink-primary">{terminalActionText(c.action) ?? c.action}</span>
        <span className="text-xs text-ink-muted">{formatManilaTime(c.at)}</span>
      </div>
      <p className="text-xs text-ink-muted">{[c.byName, role].filter(Boolean).join(', ') || 'Unknown'}</p>
      <p className="mt-1 text-ink-secondary [overflow-wrap:anywhere]">Reason: {c.reason || 'not recorded'}</p>
      {fields.length > 0 && (
        <table className="mt-2 w-full text-xs">
          <thead>
            <tr className="text-left text-ink-muted">
              <th className="w-1/3 py-1 pr-3 font-semibold">Changed</th>
              <th className="w-1/3 py-1 pr-3 font-semibold">Old</th>
              <th className="py-1 font-semibold">New</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.label} className="border-t border-line align-top [overflow-wrap:anywhere]">
                <td className="py-1 pr-3 text-ink-secondary">{f.label}</td>
                <td className="py-1 pr-3 text-ink-muted">{f.from}</td>
                <td className="py-1 text-ink-primary">{f.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </li>
  );
};

/** What changed on a terminal, who changed it, when and why. `tenantId` is for the super admin. */
const ChangesList: React.FC<{ terminalId: string; tenantId?: string }> = ({ terminalId, tenantId }) => {
  const page = useServerPagination((p) => fetchTerminalChanges(terminalId, p, tenantId), CHANGES_PAGE_SIZE, {
    fetchSize: CHANGES_PAGE_SIZE,
    queryKey: [...TERMINALS_KEY, 'changes', terminalId],
  });

  if (page.error) return <ErrorState message={page.error} onRetry={page.refetch} />;
  if (page.loading) return <LoadingState label="Loading the changes..." />;
  if (page.items.length === 0) return <p className="py-8 text-center text-sm text-ink-muted">No changes yet.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-secondary">Also shows changes to the invoice series and invoice details of its branch.</p>
      <ul className="space-y-2">
        {page.items.map((c) => (
          <ChangeItem key={c.id} change={c} />
        ))}
      </ul>
      <Pagination
        page={page.page}
        totalPages={page.totalPages}
        onPageChange={page.goToPage}
        totalCount={page.totalCount}
        pageStart={page.pageStart}
        pageEnd={page.pageEnd}
      />
    </div>
  );
};

export default ChangesList;
