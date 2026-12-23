import { useState } from 'react';
import { toast } from 'sonner';
import { useConfigViewModel } from '../viewModels/useConfigViewModel';
import PageLayout from '../../../shared/components/PageLayout';
import { ConfigurationSkeleton } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import Select from '../../../shared/components/Select';
import Modal from '../../../shared/components/Modal';
import LoadingButton from '../../../shared/components/LoadingButton';
import ConfirmModal from '../../../shared/components/ConfirmModal';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import { PAYMENT_METHOD_TYPES, type PaymentMethodType, type ReasonCodeType } from '../models/configTypes';
import { paymentMethodSchema, reasonCodeSchema, firstZodMessage } from '../../../shared/validation/schemas';
import ReasonCards, { REASON_TYPES } from './ReasonCards';
import PaymentCards from './PaymentCards';
import DiscountSettings from './DiscountSettings';
import { useRole } from '../../../shared/hooks/useRole';
import { useAuth } from '../../auth/hooks/useAuth';
import { businessTypeLabel } from '../../../shared/models/businessTypes';

type ReasonType = ReasonCodeType;

const ReasonOptions = REASON_TYPES.map(({ value, label }) => ({ value, label }));

const Configuration: React.FC = () => {
  const vm = useConfigViewModel();
  const { isOwner } = useRole();
  const { session } = useAuth();
  const [activeSection, setActiveSection] = useUrlSection<'payment' | 'reasons' | 'discounts'>(
    'section',
    'payment',
    (v) => (v === 'reasons' || v === 'discounts' ? v : 'payment'),
  );

  const loading = vm.isLoading;

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payName, setPayName] = useState('');
  const [payType, setPayType] = useState<PaymentMethodType>('Other');
  const [editingPayId, setEditingPayId] = useState<string | null>(null);
  const [editPayName, setEditPayName] = useState('');
  const [editPayType, setEditPayType] = useState<PaymentMethodType>('Other');

  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [reasonName, setReasonName] = useState('');
  const [reasonType, setReasonType] = useState<ReasonType>('refund');
  const [editingReasonId, setEditingReasonId] = useState<string | null>(null);
  const [editReasonName, setEditReasonName] = useState('');
  const [editReasonType, setEditReasonType] = useState<ReasonType>('refund');

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const [paySubmitting, setPaySubmitting] = useState(false);
  const [editPaySubmitting, setEditPaySubmitting] = useState(false);
  const [reasonSubmitting, setReasonSubmitting] = useState(false);
  const [editReasonSubmitting, setEditReasonSubmitting] = useState(false);

  if (loading) return <ConfigurationSkeleton />;
  const loadError = vm.error;
  if (loadError) return <ErrorState message={loadError} onRetry={() => {
    void vm.refresh();
  }} />;

  const editingPayment = vm.paymentMethods.find((m) => m.id === editingPayId);
  const editingReason = vm.reasonCodes.find((r) => r.id === editingReasonId);

  const openAddPayment = (type: PaymentMethodType = 'Other') => {
    setPayName('');
    setPayType(type);
    setPaymentModalOpen(true);
  };

  const openAddReason = (type: ReasonType = 'refund') => {
    setReasonName('');
    setReasonType(type);
    setReasonModalOpen(true);
  };

  const submitPayment = async () => {
    const check = paymentMethodSchema.safeParse({ name: payName, type: payType });
    if (!check.success) {
      toast.error(firstZodMessage(check.error));
      return;
    }
    setPaySubmitting(true);
    try {
      await vm.createPaymentMethod(payName, payType);
      setPaymentModalOpen(false);
    } finally {
      setPaySubmitting(false);
    }
  };

  const submitReason = async () => {
    const check = reasonCodeSchema.safeParse({ label: reasonName, type: reasonType });
    if (!check.success) {
      toast.error(firstZodMessage(check.error));
      return;
    }
    setReasonSubmitting(true);
    try {
      await vm.createReasonCode(reasonName, reasonType);
      setReasonModalOpen(false);
    } finally {
      setReasonSubmitting(false);
    }
  };

  return (
    <PageLayout title="Configuration">
      <p className="mb-4 text-sm text-ink-secondary">
        Business type: <span className="font-medium text-ink-primary">{businessTypeLabel(session?.businessType)}</span>
        <span className="text-ink-muted"> · set at sign-up, cannot be changed</span>
      </p>
      <div className="mb-6 inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
        <button
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeSection === 'payment'
              ? 'bg-brand text-white'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
          }`}
          onClick={() => setActiveSection('payment')}
        >
          Payment Methods
        </button>
        <button
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeSection === 'reasons'
              ? 'bg-brand text-white'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
          }`}
          onClick={() => setActiveSection('reasons')}
        >
          Reason Codes
        </button>
        <button
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeSection === 'discounts'
              ? 'bg-brand text-white'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
          }`}
          onClick={() => setActiveSection('discounts')}
        >
          Discounts
        </button>
      </div>

      {activeSection === 'payment' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-ink-primary">Payment Methods</h2>
              <p className="text-sm text-ink-muted">Open a card to see and manage its payment methods.</p>
            </div>
            <button
              className="bg-brand text-white px-4 py-1.5 rounded-md hover:bg-brand-dark transition-colors"
              onClick={() => openAddPayment()}
            >
              Add Payment Method
            </button>
          </div>

          <PaymentCards
            methods={vm.paymentMethods}
            onAdd={(type) => openAddPayment(type)}
            onEdit={(m) => {
              setEditingPayId(m.id);
              setEditPayName(m.name);
              setEditPayType(m.type as PaymentMethodType);
            }}
            onToggle={(m) =>
              setConfirmState({
                title: m.isActive ? 'Deactivate Payment Method' : 'Reactivate Payment Method',
                message: `${m.isActive ? 'Deactivate' : 'Reactivate'} payment method "${m.name}"?`,
                confirmLabel: m.isActive ? 'Deactivate' : 'Reactivate',
                onConfirm: () => vm.togglePaymentMethod(m.id, !m.isActive),
              })
            }
          />
        </div>
      )}

      {activeSection === 'reasons' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-ink-primary">Reason Codes</h2>
              <p className="text-sm text-ink-muted">Open a card to see and manage its reasons.</p>
            </div>
            <button
              className="bg-brand text-white px-4 py-1.5 rounded-md hover:bg-brand-dark transition-colors"
              onClick={() => openAddReason()}
            >
              Add Reason Code
            </button>
          </div>
          <ReasonCards
            reasons={vm.reasonCodes}
            onAdd={(type) => openAddReason(type)}
            onEdit={(r) => {
              setEditingReasonId(r.id);
              setEditReasonName(r.name);
              setEditReasonType(r.type);
            }}
            onToggle={(r) =>
              setConfirmState({
                title: r.isActive ? 'Deactivate Reason Code' : 'Reactivate Reason Code',
                message: `${r.isActive ? 'Deactivate' : 'Reactivate'} reason code "${r.name}"?`,
                confirmLabel: r.isActive ? 'Deactivate' : 'Reactivate',
                onConfirm: () => vm.toggleReasonCode(r.id, !r.isActive),
              })
            }
          />
        </div>
      )}

      {activeSection === 'discounts' && (
        <div className="bg-white rounded-lg border border-line p-6">
          <h2 className="text-lg font-semibold text-ink-primary">Discounts</h2>
          <p className="mb-4 text-sm text-ink-muted">Only one discount applies to a sale.</p>
          {vm.discountsError ? (
            <ErrorState message={vm.discountsError} onRetry={() => void vm.refreshDiscounts()} />
          ) : vm.discountsLoading ? (
            <p className="text-sm text-ink-muted">Loading…</p>
          ) : (
            <DiscountSettings
              key={String(vm.studentDiscount)}
              studentPercent={vm.studentDiscount}
              canEdit={isOwner}
              onSave={vm.saveStudentDiscount}
            />
          )}
        </div>
      )}

      {paymentModalOpen && (
        <Modal title="Add payment method" onClose={() => setPaymentModalOpen(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitPayment();
            }}
          >
            <div>
              <label className="block text-sm text-ink-secondary">Name</label>
              <input
                value={payName}
                onChange={(e) => setPayName(e.target.value)}
                placeholder="e.g. GCash, Visa, Cash"
                required
                autoFocus
                className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-ink-secondary">Type</label>
              <Select
                value={payType}
                onChange={(v) => setPayType(v)}
                options={PAYMENT_METHOD_TYPES.map((t) => ({ value: t, label: t }))}
                className="mt-1 w-full"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="text-sm px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                onClick={() => setPaymentModalOpen(false)}
              >
                Cancel
              </button>
              <LoadingButton loading={paySubmitting} loadingLabel="Adding…" className="text-sm px-4 py-2">
                Add
              </LoadingButton>
            </div>
          </form>
        </Modal>
      )}

      {editingPayment && (
        <Modal title="Edit payment method" onClose={() => setEditingPayId(null)}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const check = paymentMethodSchema.safeParse({ name: editPayName, type: editPayType });
              if (!check.success) {
                toast.error(firstZodMessage(check.error));
                return;
              }
              setEditPaySubmitting(true);
              try {
                await vm.updatePaymentMethod(editingPayment.id, editPayName, editPayType);
                          setEditingPayId(null);
              } finally {
                setEditPaySubmitting(false);
              }
            }}
          >
            <div>
              <label className="block text-sm text-ink-secondary">Name</label>
              <input
                value={editPayName}
                onChange={(e) => setEditPayName(e.target.value)}
                required
                autoFocus
                className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-ink-secondary">Type</label>
              <Select
                value={editPayType}
                onChange={(v) => setEditPayType(v)}
                options={PAYMENT_METHOD_TYPES.map((t) => ({ value: t, label: t }))}
                className="mt-1 w-full"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="text-sm px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                onClick={() => setEditingPayId(null)}
              >
                Cancel
              </button>
              <LoadingButton loading={editPaySubmitting} loadingLabel="Saving…" className="text-sm px-4 py-2">
                Save
              </LoadingButton>
            </div>
          </form>
        </Modal>
      )}

      {reasonModalOpen && (
        <Modal title="Add reason code" onClose={() => setReasonModalOpen(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitReason();
            }}
          >
            <div>
              <label className="block text-sm text-ink-secondary">Name</label>
              <input
                value={reasonName}
                onChange={(e) => setReasonName(e.target.value)}
                placeholder="e.g. Damaged item, Restock"
                required
                autoFocus
                className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-ink-secondary">Type</label>
              <Select
                value={reasonType}
                onChange={(v) => setReasonType(v)}
                options={ReasonOptions}
                className="mt-1 w-full"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="text-sm px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                onClick={() => setReasonModalOpen(false)}
              >
                Cancel
              </button>
              <LoadingButton loading={reasonSubmitting} loadingLabel="Adding…" className="text-sm px-4 py-2">
                Add
              </LoadingButton>
            </div>
          </form>
        </Modal>
      )}

      {editingReason && (
        <Modal title="Edit reason code" onClose={() => setEditingReasonId(null)}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const check = reasonCodeSchema.safeParse({ label: editReasonName, type: editReasonType });
              if (!check.success) {
                toast.error(firstZodMessage(check.error));
                return;
              }
              setEditReasonSubmitting(true);
              try {
                await vm.updateReasonCode(editingReason.id, editReasonName, editReasonType);
                          setEditingReasonId(null);
              } finally {
                setEditReasonSubmitting(false);
              }
            }}
          >
            <div>
              <label className="block text-sm text-ink-secondary">Name</label>
              <input
                value={editReasonName}
                onChange={(e) => setEditReasonName(e.target.value)}
                required
                autoFocus
                className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-ink-secondary">Type</label>
              <Select
                value={editReasonType}
                onChange={(v) => setEditReasonType(v)}
                options={ReasonOptions}
                className="mt-1 w-full"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="text-sm px-4 py-2 rounded-md border border-line text-ink-secondary hover:bg-canvas transition-colors"
                onClick={() => setEditingReasonId(null)}
              >
                Cancel
              </button>
              <LoadingButton loading={editReasonSubmitting} loadingLabel="Saving…" className="text-sm px-4 py-2">
                Save
              </LoadingButton>
            </div>
          </form>
        </Modal>
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={async () => {
            await confirmState.onConfirm();
            setConfirmState(null);
          }}
          onClose={() => setConfirmState(null)}
        />
      )}
    </PageLayout>
  );
};

export default Configuration;
