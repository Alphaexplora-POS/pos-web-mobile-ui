import type { Transaction } from '../models/transactionTypes';
import { formatAmount } from '../../../shared/utils/formatCurrency';

interface TransactionDetailProps {
  transaction: Transaction;
}

const TransactionDetail: React.FC<TransactionDetailProps> = ({ transaction }) => {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-ink-primary">
          Transaction Details
          {transaction.status === 'voided' && (
            <span className="ml-2 align-middle text-xs px-2 py-1 rounded bg-error/10 text-error">Voided</span>
          )}
        </h3>
        <span className="text-sm text-ink-muted">
          {new Date(transaction.timestamp).toLocaleString()}
        </span>
      </div>
      <p className="text-sm text-ink-secondary mb-4">
        Branch: {transaction.branchName}
        {transaction.employeeName ? (
          <>
            {' · '}Cashier: <span className="font-medium text-ink-primary">{transaction.employeeName}</span>
          </>
        ) : null}
        <br />
        {transaction.manualInvoiceNumber ? 'Manual invoice No.: ' : 'Invoice No.: '}
        <span className="font-medium text-ink-primary">{transaction.orNumber || transaction.manualInvoiceNumber || 'None'}</span>
        {transaction.issuedAt ? <> {'· '}Invoice date: {new Date(transaction.issuedAt).toLocaleString()}</> : null}
        {transaction.prNumber ? (
          <>
            {' · '}PR No.: <span className="font-medium text-ink-primary">{transaction.prNumber}</span>
          </>
        ) : null}
        {transaction.returnNumber ? (
          <>
            {' · '}Exchange for return: <span className="font-medium text-ink-primary">{transaction.returnNumber}</span>
          </>
        ) : null}
      </p>
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-base">
          <thead>
            <tr className="bg-canvas border-b border-line">
              <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Item</th>
              <th className="py-3 text-left font-semibold text-ink-muted">SKU</th>
              <th className="py-3 text-left font-semibold text-ink-muted">Qty</th>
              <th className="py-3 text-left font-semibold text-ink-muted">Unit Price</th>
              {transaction.vatRemoved > 0 && <th className="py-3 text-left font-semibold text-ink-muted">Less VAT</th>}
              <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Discount</th>
            </tr>
          </thead>
          <tbody>
            {transaction.items.map((item, i) => (
              <tr key={i} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                <td className="py-3.5 pl-4">{item.productName}</td>
                <td className="py-3.5">{item.variantSku}</td>
                <td className="py-3.5">{item.quantity}</td>
                <td className="py-3.5">{formatAmount(item.unitPrice)}</td>
                {transaction.vatRemoved > 0 && <td className="py-3.5">{formatAmount(item.vatRemoved)}</td>}
                <td className="py-3.5 pr-4">{formatAmount(item.discount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {transaction.discountIdNumber && (
        <p className="mt-4 text-sm text-ink-secondary">
          {transaction.discountLabel} ID No.: <span className="font-medium text-ink-primary">{transaction.discountIdNumber}</span>
          {transaction.discountHolder ? <> {'· '}Name: <span className="font-medium text-ink-primary">{transaction.discountHolder}</span></> : null}
        </p>
      )}
      <div className="mt-4 border-t border-line pt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
        <div>
          <p className="text-ink-muted">Subtotal</p>
          <p className="font-medium text-ink-primary">{formatAmount(transaction.subtotal)}</p>
        </div>
        <div>
          <p className="text-ink-muted">{transaction.discountLabel ?? 'Discounts'}</p>
          <p className="font-medium text-ink-primary">-{formatAmount(transaction.discountTotal)}</p>
        </div>
        {transaction.vatRemoved > 0 && (
          <>
            <div>
              <p className="text-ink-muted">Less VAT</p>
              <p className="font-medium text-ink-primary">-{formatAmount(transaction.vatRemoved)}</p>
            </div>
            <div>
              <p className="text-ink-muted">VAT-exempt sales</p>
              <p className="font-medium text-ink-primary">{formatAmount(transaction.vatExemptSales)}</p>
            </div>
          </>
        )}
        <div>
          <p className="text-ink-muted">Payment</p>
          {transaction.payments.map((p, i) => (
            <p key={i} className="font-medium text-ink-primary [overflow-wrap:anywhere]">
              {p.method} {formatAmount(p.amount)}
              {p.reference && <span className="block text-xs font-normal text-ink-muted">Ref. {p.reference}</span>}
            </p>
          ))}
        </div>
        <div>
          <p className="text-ink-muted">Total</p>
          <p className={transaction.status === 'voided' ? 'text-ink-muted line-through' : 'font-semibold text-ink-primary'}>{formatAmount(transaction.total)}</p>
        </div>
      </div>
    </div>
  );
};

export default TransactionDetail;