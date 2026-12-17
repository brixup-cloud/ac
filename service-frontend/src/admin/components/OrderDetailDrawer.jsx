import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  Save,
  Truck,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config';
import { adminOrdersApi, getApiErrorMessage } from '../api';
import { buildWhatsAppLink, formatDateTime, formatRupees } from '../utils';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBadge } from './StatusBadge';
import { useToast } from './toastStore';

const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

function ShippingSlipPrintView({ order }) {
  if (!order || typeof document === 'undefined') return null;

  const items = Array.isArray(order.items) ? order.items : [];

  return createPortal(
    <div
      id="admin-print-slip"
      className="hidden bg-white p-6 text-slate-900 print:block"
    >
      <div className="mx-auto max-w-2xl border-2 border-slate-900 p-6">
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">
              Shipping Label &amp; Packing Slip
            </p>
            <h1 className="mt-1 text-xl font-extrabold">{SITE_CONFIG.fullBrandName}</h1>
            <p className="mt-0.5 text-xs text-slate-600">{SITE_CONFIG.address}</p>
            <p className="text-xs text-slate-600">Phone: {SITE_CONFIG.phoneDisplay}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-slate-500 uppercase">Order ID</p>
            <p className="text-2xl font-extrabold">#{order.id}</p>
            <p className="mt-1 text-xs text-slate-600">{formatDateTime(order.created_at)}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-300 pb-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Ship To</p>
            <p className="mt-1 text-base font-extrabold">{order.customer_name}</p>
            <p className="text-sm font-semibold">Phone: {order.phone}</p>
            <p className="mt-1 text-sm whitespace-pre-line">{order.address}</p>
            <p className="text-sm font-bold">
              {[order.state, order.pincode].filter(Boolean).join(' - ')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Dispatch Info
            </p>
            <p className="mt-1 text-sm">
              <span className="font-semibold">Status:</span>{' '}
              <span className="uppercase">{order.status}</span>
            </p>
            {order.courier_name && (
              <p className="text-sm">
                <span className="font-semibold">Courier:</span> {order.courier_name}
              </p>
            )}
            {order.tracking_number && (
              <p className="text-sm">
                <span className="font-semibold">Tracking #:</span> {order.tracking_number}
              </p>
            )}
            <p className="mt-2 inline-block border border-slate-900 px-2 py-0.5 text-xs font-bold uppercase">
              {order.payment_method ? String(order.payment_method).toUpperCase() : 'COD'}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-900 text-left text-xs uppercase">
                <th className="py-2 pr-2">Item</th>
                <th className="py-2 px-2 text-center">Qty</th>
                <th className="py-2 px-2 text-right">Price</th>
                <th className="py-2 pl-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const qty = Number(item.quantity ?? item.qty ?? 0);
                const price = Number(item.price ?? 0);
                return (
                  <tr key={item.product_id || idx} className="border-b border-slate-200">
                    <td className="py-2 pr-2 font-semibold">{item.name}</td>
                    <td className="py-2 px-2 text-center">{qty}</td>
                    <td className="py-2 px-2 text-right">{formatRupees(price)}</td>
                    <td className="py-2 pl-2 text-right font-semibold">
                      {formatRupees(qty * price)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <div className="w-56 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span>{formatRupees(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Shipping</span>
              <span>
                {Number(order.shipping_charge) === 0
                  ? 'FREE'
                  : formatRupees(order.shipping_charge)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-900 pt-1.5 text-base font-extrabold">
              <span>Total</span>
              <span>{formatRupees(order.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function OrderDetailDrawer({ orderId, onClose, onUpdated }) {
  if (!orderId) return null;
  return (
    <OrderDetailDrawerContent
      key={orderId}
      orderId={orderId}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function OrderDetailDrawerContent({ orderId, onClose, onUpdated }) {
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('pending');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminOrdersApi
      .getById(orderId)
      .then((data) => {
        if (cancelled) return;
        setOrder(data);
        setStatus(data.status || 'pending');
        setCourierName(data.courier_name || '');
        setTrackingNumber(data.tracking_number || '');
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(getApiErrorMessage(err, 'Failed to load order details.'));
        onClose();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, onClose, toast]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !confirmCancelOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmCancelOpen, onClose]);

  const isAlreadyCancelled = order?.status === 'cancelled';
  const showShippingInputs =
    status === 'shipped' ||
    status === 'delivered' ||
    Boolean(courierName.trim() || trackingNumber.trim());
  const highlightShippingInputs = status === 'shipped';

  const handleStatusSelect = (nextStatus) => {
    if (nextStatus === 'cancelled' && order?.status !== 'cancelled') {
      setConfirmCancelOpen(true);
      return;
    }
    setStatus(nextStatus);
  };

  const persistUpdate = async (targetStatus) => {
    if (!order) return;
    setSaving(true);
    try {
      const payload = {
        status: targetStatus,
        courier_name: courierName.trim(),
        tracking_number: trackingNumber.trim(),
      };
      await adminOrdersApi.update(order.id, payload);
      const updatedOrder = {
        ...order,
        status: targetStatus,
        courier_name: payload.courier_name || order.courier_name,
        tracking_number: payload.tracking_number || order.tracking_number,
      };
      setOrder(updatedOrder);
      setStatus(targetStatus);
      toast.success(`Order #${order.id} updated`);
      onUpdated?.(updatedOrder);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update order.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'cancelled' && order?.status !== 'cancelled') {
      setConfirmCancelOpen(true);
      return;
    }
    await persistUpdate(status);
  };

  const handleConfirmCancel = async () => {
    setConfirmCancelOpen(false);
    await persistUpdate('cancelled');
  };

  const handlePrintSlip = () => {
    if (!order) return;
    document.body.classList.add('admin-printing-slip');
    const cleanup = () => {
      document.body.classList.remove('admin-printing-slip');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1000);
  };

  const waMessage = order
    ? [
        `Hello ${order.customer_name || ''},`,
        `Update on your Sri Muruga Aircon Service Order #${order.id}:`,
        `Status: ${String(status).toUpperCase()}`,
        courierName.trim() ? `Courier: ${courierName.trim()}` : '',
        trackingNumber.trim() ? `Tracking Number: ${trackingNumber.trim()}` : '',
        `Order Total: ${formatRupees(order.total)}`,
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end print:hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Order #${orderId} details`}
      >
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          onClick={onClose}
        />

        <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-extrabold text-slate-900">Order #{orderId}</h2>
              {order && <StatusBadge status={order.status} />}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {loading || !order ? (
              <div className="animate-pulse space-y-4">
                <div className="h-24 rounded-2xl bg-slate-100" />
                <div className="h-36 rounded-2xl bg-slate-100" />
                <div className="h-40 rounded-2xl bg-slate-100" />
              </div>
            ) : (
              <>
                {/* Customer & Address */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-extrabold text-slate-900">
                      {order.customer_name}
                    </p>
                    <span className="text-xs font-medium text-slate-500">
                      {formatDateTime(order.created_at)}
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <Phone className="h-4 w-4 text-sky-600" />
                    <a href={`tel:${order.phone}`} className="hover:underline">
                      {order.phone}
                    </a>
                  </p>
                  <p className="flex items-start gap-1.5 text-sm text-slate-700 break-words">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>
                      {order.address}
                      <br />
                      <span className="font-semibold">
                        {[order.state, order.pincode].filter(Boolean).join(' – ')}
                      </span>
                    </span>
                  </p>
                </div>

                {/* Items */}
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold tracking-wider text-slate-600 uppercase">
                    <Package className="h-3.5 w-3.5 text-sky-600" />
                    Items ({order.items?.length || 0})
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(order.items || []).map((item, idx) => {
                      const qty = Number(item.quantity ?? item.qty ?? 0);
                      const price = Number(item.price ?? 0);
                      return (
                        <div
                          key={item.product_id || idx}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 break-words">{item.name}</p>
                            <p className="text-xs text-slate-500">
                              {qty} × {formatRupees(price)}
                            </p>
                          </div>
                          <span className="font-bold text-slate-900 shrink-0">
                            {formatRupees(qty * price)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 space-y-1 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-semibold">{formatRupees(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping charge</span>
                      <span className="font-semibold">
                        {Number(order.shipping_charge) === 0
                          ? 'FREE'
                          : formatRupees(order.shipping_charge)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-extrabold text-slate-900">
                      <span>Total</span>
                      <span>{formatRupees(order.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Status & Courier Update Form */}
                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="order-status-select"
                      className="mb-1.5 block text-sm font-bold text-slate-800"
                    >
                      Order Status
                    </label>
                    <select
                      id="order-status-select"
                      value={status}
                      disabled={isAlreadyCancelled || saving}
                      onChange={(e) => handleStatusSelect(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold capitalize text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 cursor-pointer"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {isAlreadyCancelled && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600">
                        Cancelled orders cannot be reopened.
                      </p>
                    )}
                  </div>

                  {showShippingInputs && (
                    <div
                      className={`space-y-3 rounded-xl border p-3.5 transition ${
                        highlightShippingInputs
                          ? 'border-sky-400 bg-sky-50/70 ring-2 ring-sky-200'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-800">
                        <Truck className="h-4 w-4 text-sky-600" />
                        <span>
                          {highlightShippingInputs
                            ? 'Enter courier & tracking details for shipped order'
                            : 'Shipping & Courier Details'}
                        </span>
                      </div>

                      <div>
                        <label
                          htmlFor="order-courier-name"
                          className="mb-1 block text-xs font-bold text-slate-700"
                        >
                          Courier name
                        </label>
                        <input
                          id="order-courier-name"
                          type="text"
                          value={courierName}
                          onChange={(e) => setCourierName(e.target.value)}
                          placeholder="e.g., ST Courier, India Post, DTDC"
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="order-tracking-number"
                          className="mb-1 block text-xs font-bold text-slate-700"
                        >
                          Tracking number
                        </label>
                        <input
                          id="order-tracking-number"
                          type="text"
                          value={trackingNumber}
                          onChange={(e) => setTrackingNumber(e.target.value)}
                          placeholder="e.g., ST123456789IN"
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving || isAlreadyCancelled}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Order Update'}
                  </button>
                </form>

                {/* Quick Utility Actions */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <a
                    href={buildWhatsAppLink(order.phone, waMessage)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    Send on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handlePrintSlip}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 transition hover:border-sky-400 hover:text-sky-700 cursor-pointer"
                  >
                    <Printer className="h-4 w-4 text-slate-600" />
                    Print slip
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        title={`Cancel Order #${order?.id}?`}
        message="Cancelling this order will return all ordered item quantities back to product stock. Cancelled orders cannot be reopened."
        confirmLabel="Yes, Cancel Order"
        cancelLabel="Keep Order"
        tone="danger"
        loading={saving}
        onConfirm={handleConfirmCancel}
        onCancel={() => setConfirmCancelOpen(false)}
      />

      <ShippingSlipPrintView order={order} />
    </>
  );
}
