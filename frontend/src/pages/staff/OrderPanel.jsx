import { useState } from 'react';
import { staff } from '../../api/endpoints.js';
import Button from '../../components/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useToast } from '../../components/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  NEXT_STATUS,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  STAFF_CAN_CANCEL,
  formatTime,
  formatVND,
} from '../../utils/orderStatus.js';

export function OrderLines({ order }) {
  return (
    <ul className="divide-y divide-night-800">
      {order.items.map((i) => (
        <li key={i.menuItemId} className="flex items-baseline py-2 text-sm">
          <span className="w-9 text-cream-400 tabular-nums">{i.quantity}×</span>
          <span className="text-cream-50">{i.name}</span>
          <span className="leader" aria-hidden="true" />
          <span className="text-cream-200 tabular-nums">{formatVND(i.lineTotal)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function OrderPanel({ order, onClose, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');

  if (!order) return null;
  const next = NEXT_STATUS[order.status];
  const canAdvance = next && next.roles.includes(user.role);
  const canCancel = STAFF_CAN_CANCEL[order.status]?.includes(user.role);

  async function advance() {
    setBusy(true);
    try {
      const updated = await staff.setOrderStatus(order.id, next.status);
      toast.success(`${updated.orderCode} is now ${updated.status.toLowerCase()}`);
      onChanged(updated);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const updated = await staff.setOrderStatus(order.id, 'CANCELLED', reason.trim() || 'Cancelled by staff');
      toast.success(`${updated.orderCode} cancelled`);
      setCancelling(false);
      onChanged(updated);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Modal
        open={Boolean(order) && !cancelling}
        title={order.orderCode}
        onClose={onClose}
        footer={
          <>
            {canCancel && (
              <Button variant="danger" onClick={() => setCancelling(true)}>
                Cancel order
              </Button>
            )}
            {canAdvance && (
              <Button onClick={advance} loading={busy}>
                {next.label}
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-3 text-sm text-cream-400">
          <StatusBadge status={order.status} />
          <span>{formatTime(order.createdAt)}</span>
          <span>{ORDER_TYPE_LABEL[order.orderType]}</span>
          {order.tableCode && <span>Table {order.tableCode}</span>}
        </div>
        <p className="mt-3 text-sm text-cream-200">
          {order.customerName}
          {order.customerPhone ? ` · ${order.customerPhone}` : ''}
        </p>
        <div className="mt-4">
          <OrderLines order={order} />
        </div>
        {order.note && (
          <p className="mt-3 rounded border border-night-700 bg-night-900 px-3 py-2 text-sm text-gold-200">
            Note: {order.note}
          </p>
        )}
        <dl className="mt-4 space-y-1 text-sm">
          {order.discount > 0 && (
            <div className="flex justify-between text-cream-400">
              <dt>Discount {order.voucherCode}</dt>
              <dd className="tabular-nums">−{formatVND(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-cream-400">
            <dt>VAT</dt>
            <dd className="tabular-nums">{formatVND(order.vat)}</dd>
          </div>
          <div className="flex justify-between text-base">
            <dt className="text-cream-50">Total, {PAYMENT_METHOD_LABEL[order.paymentMethod].toLowerCase()}</dt>
            <dd className="font-semibold text-gold-300 tabular-nums">{formatVND(order.total)}</dd>
          </div>
        </dl>
        {order.cancelReason && <p className="mt-3 text-sm text-danger-300">Cancelled: {order.cancelReason}</p>}
      </Modal>
      <ConfirmDialog
        open={cancelling}
        title={`Cancel ${order.orderCode}?`}
        message="Reserved ingredients go back to stock and the table is freed. The customer sees the reason below."
        confirmText="Cancel order"
        danger
        loading={busy}
        onConfirm={cancel}
        onCancel={() => setCancelling(false)}
      >
        <div className="mt-4">
          <Field label="Reason" htmlFor="cancel-reason">
            <input
              id="cancel-reason"
              className="field"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Out of an ingredient"
              maxLength={200}
            />
          </Field>
        </div>
      </ConfirmDialog>
    </>
  );
}
