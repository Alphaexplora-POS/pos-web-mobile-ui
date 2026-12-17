import { PAYMENT_METHOD_TYPES, type PaymentMethod, type PaymentMethodType } from '../models/configTypes';
import TypeCards, { type TypeGroup } from './TypeCards';

const DESCRIPTIONS: Record<PaymentMethodType, string> = {
  Cash: 'Paid in cash at the drawer',
  Card: 'Credit and debit cards',
  'E-wallet': 'GCash, Maya and other wallets',
  'Bank transfer': 'Paid by bank transfer',
  Other: 'Anything else',
};

const GROUPS: TypeGroup[] = PAYMENT_METHOD_TYPES.map((t) => ({ value: t, label: t, description: DESCRIPTIONS[t] }));

/** A method whose type is not one of the known ones is shown under "Other" rather than disappearing. */
const groupOf = (m: PaymentMethod): PaymentMethodType =>
  (PAYMENT_METHOD_TYPES as readonly string[]).includes(m.type) ? (m.type as PaymentMethodType) : 'Other';

interface PaymentCardsProps {
  methods: PaymentMethod[];
  onAdd: (type: PaymentMethodType) => void;
  onEdit: (method: PaymentMethod) => void;
  onToggle: (method: PaymentMethod) => void;
}

/** Payment methods grouped by type (one card each); a card opens a drawer with the names. */
const PaymentCards: React.FC<PaymentCardsProps> = ({ methods, onAdd, onEdit, onToggle }) => (
  <TypeCards
    groups={GROUPS}
    items={methods}
    groupOf={groupOf}
    noun="payment method"
    drawerTitle={(g) => `${g.label} payment methods`}
    onAdd={(g) => onAdd(g as PaymentMethodType)}
    onEdit={onEdit}
    onToggle={onToggle}
  />
);

export default PaymentCards;
