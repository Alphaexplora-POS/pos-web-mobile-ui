import type { Employee } from '../models/branchTypes';
import { ActiveBadge, RoleBadge } from './Badges';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
    <dt className="text-sm text-ink-muted">{label}</dt>
    <dd className="min-w-0 break-words text-ink-primary">{children}</dd>
  </div>
);

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('en-PH', { dateStyle: 'medium' });
};

const EmployeeDetails: React.FC<{ employee: Employee; branchName: string }> = ({ employee: e, branchName }) => (
  <dl className="divide-y divide-line">
    <Row label="First name">{e.firstName}</Row>
    <Row label="Last name">{e.lastName}</Row>
    <Row label="Email">
      {e.email || <span className="text-ink-muted">None. Signs in with a PIN on the tablet only.</span>}
    </Row>
    <Row label="Role"><RoleBadge role={e.role} /></Row>
    <Row label="Branch">{branchName}</Row>
    <Row label="Status"><ActiveBadge isActive={e.isActive} /></Row>
    <Row label="Added on">{formatDate(e.createdAt)}</Row>
  </dl>
);

export default EmployeeDetails;
