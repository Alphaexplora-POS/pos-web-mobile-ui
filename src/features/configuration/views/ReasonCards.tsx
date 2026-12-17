import type { ReasonCode, ReasonCodeType } from '../models/configTypes';
import TypeCards, { type TypeGroup } from './TypeCards';

export const REASON_TYPES: (TypeGroup & { value: ReasonCodeType })[] = [
  { value: 'refund', label: 'Refund', description: 'Why a customer is refunded' },
  { value: 'inventory', label: 'Inventory', description: 'Stock adjustments and write-offs' },
  { value: 'cash', label: 'Cash in / out', description: 'Why cash goes into or out of a drawer' },
  { value: 'shift', label: 'Force-close shift', description: 'Why a manager closes a shift that was left open' },
];

interface ReasonCardsProps {
  reasons: ReasonCode[];
  onAdd: (type: ReasonCodeType) => void;
  onEdit: (reason: ReasonCode) => void;
  onToggle: (reason: ReasonCode) => void;
}

/** Reason codes grouped by type (one card each); a card opens a drawer with the names. */
const ReasonCards: React.FC<ReasonCardsProps> = ({ reasons, onAdd, onEdit, onToggle }) => (
  <TypeCards
    groups={REASON_TYPES}
    items={reasons}
    groupOf={(r) => r.type}
    noun="reason"
    drawerTitle={(g) => `${g.label} reasons`}
    onAdd={(g) => onAdd(g as ReasonCodeType)}
    onEdit={onEdit}
    onToggle={onToggle}
  />
);

export default ReasonCards;
