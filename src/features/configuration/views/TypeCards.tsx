import { useState } from 'react';
import Drawer from '../../../shared/components/Drawer';
import TableEmptyState from '../../../shared/components/TableEmptyState';

export interface TypeGroup {
  value: string;
  label: string;
  description: string;
}

export interface TypedItem {
  id: string;
  name: string;
  isActive: boolean;
}

interface TypeCardsProps<T extends TypedItem> {
  groups: readonly TypeGroup[];
  items: T[];
  /** Which group an item belongs to. */
  groupOf: (item: T) => string;
  /** Singular noun for the add button, e.g. "reason". */
  noun: string;
  drawerTitle: (group: TypeGroup) => string;
  onAdd: (group: string) => void;
  onEdit: (item: T) => void;
  onToggle: (item: T) => void;
}

const smallButton = 'text-sm px-3 py-1 rounded-md border transition-colors';

/** Items grouped by type: one card per type, and a drawer listing the names when a card is opened. */
const TypeCards = <T extends TypedItem>({ groups, items, groupOf, noun, drawerTitle, onAdd, onEdit, onToggle }: TypeCardsProps<T>) => {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const meta = groups.find((g) => g.value === openGroup) ?? null;
  const inGroup = openGroup ? items.filter((i) => groupOf(i) === openGroup) : [];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((g) => {
          const all = items.filter((i) => groupOf(i) === g.value);
          const active = all.filter((i) => i.isActive).length;
          return (
            <button
              key={g.value}
              type="button"
              onClick={() => setOpenGroup(g.value)}
              className="text-left rounded-lg border border-line bg-white p-5 transition hover:border-brand hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <div className="text-base font-semibold text-ink-primary">{g.label}</div>
              <p className="mt-1 text-sm text-ink-muted">{g.description}</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-semibold text-ink-primary">{active}</span>
                <span className="text-sm text-ink-secondary">active{all.length > active ? ` · ${all.length - active} inactive` : ''}</span>
              </div>
            </button>
          );
        })}
      </div>

      {meta && (
        <Drawer title={drawerTitle(meta)} onClose={() => setOpenGroup(null)}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">{meta.description}</p>
            <button
              type="button"
              className="shrink-0 bg-brand text-white px-4 py-1.5 rounded-md hover:bg-brand-dark transition-colors text-sm"
              onClick={() => onAdd(meta.value)}
            >
              Add {noun}
            </button>
          </div>
          {inGroup.length === 0 ? (
            <TableEmptyState message={`No ${noun}s of this type yet`} />
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {inGroup.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className={`truncate font-medium ${item.isActive ? 'text-ink-primary' : 'text-ink-muted line-through'}`}>{item.name}</div>
                    {!item.isActive && <div className="text-xs text-ink-muted">Inactive</div>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" className={`${smallButton} border-line text-ink-secondary hover:bg-canvas`} onClick={() => onEdit(item)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className={`${smallButton} ${item.isActive ? 'border-error text-error hover:bg-error/5' : 'border-success text-success hover:bg-success/5'}`}
                      onClick={() => onToggle(item)}
                    >
                      {item.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Drawer>
      )}
    </>
  );
};

export default TypeCards;
