import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, RefreshCw, Truck } from 'lucide-react';
import { adminOrdersApi, getApiErrorMessage } from '../api';
import { OrderDetailDrawer } from '../components/OrderDetailDrawer';
import { ListSkeleton } from '../components/Skeletons';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/toastStore';
import { formatDateTime, formatRupees } from '../utils';

const ORDER_FILTERS = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const initialStatus = searchParams.get('status');
  const activeStatus = ORDER_FILTERS.includes(initialStatus) ? initialStatus : 'all';

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    adminOrdersApi
      .list(activeStatus)
      .then((list) => {
        if (!active) return;
        setOrders(list);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(getApiErrorMessage(err, 'Failed to load orders.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeStatus, reloadKey, toast]);

  const selectFilter = (status) => {
    setLoading(true);
    if (status === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ status });
    }
  };

  const handleOrderUpdated = (updated) => {
    setOrders((prev) => {
      const mapped = prev.map((o) =>
        o.id === updated.id
          ? {
              ...o,
              status: updated.status,
              courier_name: updated.courier_name,
              tracking_number: updated.tracking_number,
            }
          : o
      );
      return activeStatus !== 'all' ? mapped.filter((o) => o.status === activeStatus) : mapped;
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Spare Parts Orders
          </h1>
          <p className="text-sm text-slate-500">
            Click any order to view items, update dispatch details, or print a packing slip
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-sky-700 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {ORDER_FILTERS.map((st) => {
          const active = activeStatus === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => selectFilter(st)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-bold capitalize transition cursor-pointer ${
                active
                  ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700'
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">
            No orders found{activeStatus !== 'all' ? ` with status "${activeStatus}"` : ''}.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`cursor-pointer transition hover:bg-sky-50/50 ${
                      order.status === 'pending' ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 font-extrabold text-slate-900">#{order.id}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{order.customer_name}</p>
                      {(order.courier_name || order.tracking_number) && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <Truck className="h-3 w-3 text-sky-600" />
                          {[order.courier_name, order.tracking_number].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">{order.phone}</td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-900">
                      {formatRupees(order.total)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-700">
                        Open
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderId(order.id)}
                className={`w-full rounded-2xl border p-4 text-left shadow-2xs transition cursor-pointer ${
                  order.status === 'pending'
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                    #{order.id}
                  </span>
                  <StatusBadge status={order.status} />
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <p className="text-base font-extrabold text-slate-900 break-words">
                    {order.customer_name}
                  </p>
                  <p className="text-base font-extrabold text-sky-700 shrink-0">
                    {formatRupees(order.total)}
                  </p>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-semibold">{order.phone}</span>
                  <span>{formatDateTime(order.created_at)}</span>
                </div>

                {(order.courier_name || order.tracking_number) && (
                  <p className="mt-2 flex items-center gap-1 text-xs font-medium text-sky-700">
                    <Truck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {[order.courier_name, order.tracking_number].filter(Boolean).join(' · ')}
                    </span>
                  </p>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      <OrderDetailDrawer
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        onUpdated={handleOrderUpdated}
      />
    </div>
  );
}
