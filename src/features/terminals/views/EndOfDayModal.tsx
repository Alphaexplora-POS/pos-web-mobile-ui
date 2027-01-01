import { useState } from 'react';
import Modal from '../../../shared/components/Modal';
import type { SlipHeader } from '../models/readingSlip';
import type { DayActions } from '../viewModels/useDayActions';
import EndOfDayDialog from './EndOfDayDialog';
import ForceCloseDialog from './ForceCloseDialog';

interface EndOfDayModalProps {
  terminalId: string;
  header: SlipHeader;
  actions: DayActions;
  /** A shift to show open, from a link. */
  focusShift?: string;
  onClose: () => void;
}

/** A day without a Z-reading: its shifts and totals, the Z-reading itself, and closing a shift that was left open. */
const EndOfDayModal: React.FC<EndOfDayModalProps> = ({ terminalId, header, actions, focusShift, onClose }) => {
  const [forcing, setForcing] = useState<{ sessionId: string; cashier: string | null } | null>(null);
  if (forcing) {
    return (
      <Modal title="Force-close shift" onClose={onClose} size="sm">
        <ForceCloseDialog
          status={{ name: header.terminal, cashier: forcing.cashier }}
          reasons={actions.shiftReasons}
          onClose={onClose}
          onConfirm={(reasonId) => actions.forceClose(forcing.sessionId, reasonId)}
        />
      </Modal>
    );
  }
  return (
    <Modal title={`End of day: ${header.terminal}`} onClose={onClose} size="lg">
      <EndOfDayDialog
        terminalId={terminalId}
        header={header}
        printedBy={actions.userName}
        focusShift={focusShift}
        onRunZ={(count) => actions.runZ(terminalId, count)}
        onReopen={() => actions.reopenDay(terminalId)}
        onForceClose={setForcing}
        onClose={onClose}
      />
    </Modal>
  );
};

export default EndOfDayModal;
