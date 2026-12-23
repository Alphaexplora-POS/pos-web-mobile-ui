import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import Pagination from '../../../shared/components/Pagination';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import { SERVER_PAGE_SIZE, useServerPagination } from '../../../shared/hooks/useServerPagination';
import { fetchPrescriptionsPage } from '../models/transactionsApi';
import type { TransactionFilters } from '../models/transactionTypes';

const HEADERS = ['Date', 'Patient', 'Doctor', 'Medicine', 'Invoice No.', 'Cashier'];

/** The prescription book: who bought prescription medicine, and on whose prescription. */
const PrescriptionList: React.FC<{ filters: TransactionFilters }> = ({ filters }) => {
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  const key = [filters.range, filters.startDate ?? '', filters.endDate ?? '', filters.branchId ?? '', search];
  const page = useServerPagination((n) => fetchPrescriptionsPage(n, filters, search, SERVER_PAGE_SIZE), SERVER_PAGE_SIZE, {
    fetchSize: SERVER_PAGE_SIZE, deps: key, queryKey: ['prescriptions', ...key], showPendingPage: true,
  });

  if (page.error) return <ErrorState message={page.error} onRetry={() => page.refetch()} />;

  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-primary">
          Prescriptions <span className="ml-2 text-sm font-normal text-ink-muted">{page.totalCount} found</span>
        </h2>
        <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(typed.trim()); }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={100} aria-label="Search prescriptions"
            placeholder="Patient, doctor, license or invoice" className="w-72 max-w-full rounded-md border border-line px-3 py-2 text-sm" />
          <button className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark">Search</button>
        </form>
      </div>
      <div className="overflow-x-auto" aria-busy={page.pageLoading}>
        {page.loading || page.pageLoading ? (
          <TableLoadingState columns={HEADERS.length} />
        ) : page.items.length === 0 ? (
          <TableEmptyState message={search ? 'Nothing matches in this period' : 'No prescriptions in this period'} />
        ) : (
          <table className="w-full text-base">
            <thead>
              <tr className="border-b border-line bg-canvas">
                {HEADERS.map((h) => <th key={h} className="py-3 pr-4 text-left font-semibold text-ink-muted first:pl-4">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {page.items.map((p) => (
                <tr key={p.id} className="border-b border-line align-top text-ink-secondary last:border-0">
                  <td className="py-3 pl-4 pr-4">{new Date(p.soldAt).toLocaleString()}</td>
                  <td className="py-3 pr-4 font-medium text-ink-primary">{p.patientName}</td>
                  <td className="py-3 pr-4">
                    <p>{p.doctorName}</p>
                    <p className="text-xs text-ink-muted">
                      License {p.doctorLicense}{p.prescribedOn ? ` · written ${p.prescribedOn}` : ''}
                    </p>
                  </td>
                  <td className="py-3 pr-4">
                    {p.items.map((i, n) => <p key={n}>{i.quantity} × {i.productName} {i.variantLabel}</p>)}
                  </td>
                  <td className="py-3 pr-4">
                    {p.saleNumber ?? '—'}
                    {p.saleStatus === 'voided' && <span className="ml-2 rounded bg-error/10 px-2 py-0.5 text-xs font-medium text-error">Voided</span>}
                  </td>
                  <td className="py-3 pr-4">{p.employeeName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {page.totalCount > 0 && (
        <Pagination page={page.page} totalPages={page.totalPages} onPageChange={page.goToPage} totalCount={page.totalCount}
          pageStart={page.pageStart} pageEnd={page.pageEnd} loading={page.pageLoading} />
      )}
    </div>
  );
};

export default PrescriptionList;
