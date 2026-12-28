import ErrorState from '../../../shared/components/ErrorState';
import LoadingState from '../../../shared/components/LoadingState';
import Modal from '../../../shared/components/Modal';
import { SlipDialog } from '../../../shared/components/SlipPreview';
import { returnSlip } from '../models/returnSlip';
import type { Refund } from '../models/transactionTypes';
import { useReturnSlipHeader } from '../viewModels/useReturnSlipHeader';

export interface SlipOfRefund {
  refund: Refund;
  /** Anything but the slip that opens by itself when the refund is completed. */
  reprint: boolean;
}

const ReturnSlipDialog: React.FC<SlipOfRefund & { onClose: () => void }> = ({ refund, reprint, onClose }) => {
  const { header, error, retry } = useReturnSlipHeader(refund);

  if (header) return <SlipDialog title={`Return slip ${refund.returnNumber}`.trim()} lines={returnSlip(refund, header, reprint)} onClose={onClose} />;
  return (
    <Modal title="Return slip" size="sm" onClose={onClose}>
      {error ? <ErrorState message={error} onRetry={retry} /> : <LoadingState label="Loading the slip..." />}
    </Modal>
  );
};

export default ReturnSlipDialog;
