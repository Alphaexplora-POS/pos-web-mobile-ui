import { SkeletonTable } from './Skeletons';

const TableLoadingState = ({ columns }: { columns: number }) => (
  <div className="min-h-96" aria-hidden="true">
    <SkeletonTable headers={Array.from({ length: columns }, (_, index) => String(index))} rows={5} />
  </div>
);

export default TableLoadingState;
