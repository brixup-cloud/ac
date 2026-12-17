import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Wrench,
} from 'lucide-react';
import { myActivityApi } from '../services/api';
import { clearSavedPhone, readSavedCustomer, saveCustomerInfo } from '../utils/customerStorage';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Section';

const STATUS_TONE = {
  pending: 'amber',
  assigned: 'sky',
  confirmed: 'sky',
  in_progress: 'orange',
  shipped: 'orange',
  completed: 'emerald',
  delivered: 'emerald',
  cancelled: 'rose',
};

const BOOKING_STEPS = [
  { key: 'pending', label: 'Received' },
  { key: 'assigned', label: 'Technician assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
];

const ORDER_STEPS = [
  { key: 'pending', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const PHONE_RE = /^[6-9]\d{9}$/;

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRupees(value) {
  const num = Number(value || 0);
  return `₹${(Number.isFinite(num) ? num : 0).toLocaleString('en-IN')}`;
}

function sortNewestFirst(list) {
  return [...(list || [])].sort((a, b) => {
    const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (tB !== tA) return tB - tA;
    return Number(b.id || 0) - Number(a.id || 0);
  });
}

function resolveActivityError(err) {
  const status = err?.response?.status;
  if (status === 429) {
    return 'Too many attempts, try again later';
  }
  if (!err?.response) {
    return 'Server not reachable. Please check your internet connection and try again.';
  }
  return err?.response?.data?.message || 'Could not load your orders right now.';
}

function ProgressLine({ steps, status }) {
  if (status === 'cancelled') {
    return (
      <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
        Cancelled
      </div>
    );
  }

  const activeIdx = steps.findIndex((s) => s.key === status);

  return (
    <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2">
      {steps.map((step, idx) => {
        const done = activeIdx >= idx;
        return (
          <div key={step.key} className="text-center">
            <div className={`h-2 rounded-full ${done ? 'bg-sky-600' : 'bg-slate-200'}`} />
            <span
              className={`mt-1.5 block text-[10px] leading-tight font-semibold sm:text-[11px] ${
                done ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function MyOrdersPage() {
  const initialPhone = (() => {
    const saved = readSavedCustomer();
    const digits = String(saved?.phone || '').replace(/\D/g, '').slice(-10);
    return PHONE_RE.test(digits) ? digits : '';
  })();

  const phoneInputRef = useRef(null);
  const [phone, setPhone] = useState(initialPhone);
  const [activePhone, setActivePhone] = useState(initialPhone);
  const [hasPrefilled] = useState(Boolean(initialPhone));
  const [editingPhone, setEditingPhone] = useState(!initialPhone);
  const [tab, setTab] = useState('bookings');

  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(Boolean(initialPhone));
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const runFetch = useCallback((targetPhone) => {
    setError('');
    setLoading(true);
    setActivePhone(targetPhone);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!activePhone || !PHONE_RE.test(activePhone)) return undefined;
    let active = true;

    myActivityApi
      .getByPhone(activePhone)
      .then((data) => {
        if (!active) return;
        const sortedBookings = sortNewestFirst(data.bookings);
        const sortedOrders = sortNewestFirst(data.orders);
        setBookings(sortedBookings);
        setOrders(sortedOrders);
        setLoaded(true);
        if (sortedBookings.length === 0 && sortedOrders.length > 0) {
          setTab('orders');
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(resolveActivityError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activePhone, reloadKey]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!PHONE_RE.test(digits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    saveCustomerInfo({ phone: digits });
    setEditingPhone(false);
    runFetch(digits);
  };

  const handleChangeNumber = () => {
    clearSavedPhone();
    setPhone('');
    setActivePhone('');
    setBookings([]);
    setOrders([]);
    setLoaded(false);
    setError('');
    setEditingPhone(true);
    window.setTimeout(() => phoneInputRef.current?.focus(), 0);
  };

  const handleCopyTracking = async (orderId, trackingNumber) => {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopiedId(orderId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === orderId ? null : curr));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const showSavedBanner = Boolean(activePhone && !editingPhone && (loaded || hasPrefilled));

  return (
    <Section
      eyebrow="Customer Activity"
      title="My Orders & Service Bookings"
      subtitle="Enter your 10-digit mobile number to view your service bookings and spare part orders."
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {showSavedBanner ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Showing activity for
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900">+91 {activePhone}</p>
                <button
                  type="button"
                  onClick={handleChangeNumber}
                  className="mt-1 text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  Not you? Change number
                </button>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => runFetch(activePhone)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="mo-phone" className="mb-1.5 block text-sm font-bold text-slate-800">
                  Mobile Number *
                </label>
                <input
                  ref={phoneInputRef}
                  id="mo-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter your 10-digit mobile number"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                <Search className="h-4 w-4" />
                {loading ? 'Loading...' : 'Show my orders'}
              </Button>
            </form>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
            >
              {error}
            </div>
          )}
        </div>

        {loading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-4 w-36 rounded bg-slate-200" />
                  <div className="h-6 w-20 rounded-full bg-slate-200" />
                </div>
                <div className="h-3.5 w-3/4 rounded bg-slate-100" />
                <div className="grid grid-cols-4 gap-2 pt-2">
                  <div className="h-2 rounded-full bg-slate-200" />
                  <div className="h-2 rounded-full bg-slate-200" />
                  <div className="h-2 rounded-full bg-slate-200" />
                  <div className="h-2 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && loaded && (
          <>
            {/* Two Tabs */}
            <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTab('bookings')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  tab === 'bookings' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Wrench className="h-4 w-4 shrink-0" />
                <span>Service bookings</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    tab === 'bookings'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {bookings.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  tab === 'orders' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>Spare orders</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    tab === 'orders' ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {orders.length}
                </span>
              </button>
            </div>

            {tab === 'bookings' ? (
              bookings.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <Wrench className="mx-auto h-9 w-9 text-slate-400" />
                  <p className="mt-3 text-base font-bold text-slate-800">
                    No service bookings found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Need AC, washing machine, or fridge repair? Book a technician in under a minute.
                  </p>
                  <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                    <Button to="/book-service" variant="primary">
                      Book a service
                    </Button>
                    <Button to="/spare-parts" variant="outline">
                      Shop spare parts
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((b) => (
                    <article
                      key={b.id}
                      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-400">#{b.id}</span>
                            <span className="text-xs font-medium text-slate-500">
                              {formatDate(b.created_at)}
                            </span>
                          </div>
                          <h2 className="mt-1 text-base font-extrabold text-slate-900">
                            {[b.brand, b.appliance].filter(Boolean).join(' ') || 'Appliance Service'}
                          </h2>
                        </div>
                        <Badge tone={STATUS_TONE[b.status] || 'slate'}>
                          {String(b.status || '').replace('_', ' ')}
                        </Badge>
                      </div>

                      <p className="mt-2 text-sm text-slate-700 break-words">{b.problem}</p>

                      <ProgressLine steps={BOOKING_STEPS} status={b.status} />
                    </article>
                  ))}
                </div>
              )
            ) : orders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Package className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 text-base font-bold text-slate-800">
                  No spare part orders found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Browse genuine AC, fridge, and washing machine spare parts with Cash on Delivery.
                </p>
                <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                  <Button to="/spare-parts" variant="primary">
                    Shop spare parts
                  </Button>
                  <Button to="/book-service" variant="outline">
                    Book a service
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => {
                  const itemsList = Array.isArray(o.items) ? o.items : [];
                  return (
                    <article
                      key={o.id}
                      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-400">#{o.id}</span>
                            <span className="text-xs font-medium text-slate-500">
                              {formatDate(o.created_at)}
                            </span>
                          </div>
                          <p className="mt-1 text-base font-extrabold text-slate-900">
                            {formatRupees(o.total)}
                          </p>
                        </div>
                        <Badge tone={STATUS_TONE[o.status] || 'slate'}>{o.status}</Badge>
                      </div>

                      {itemsList.length > 0 && (
                        <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                          {itemsList.map((it, idx) => (
                            <li key={idx} className="flex justify-between gap-2">
                              <span className="break-words">
                                {it.name}{' '}
                                <span className="font-bold text-slate-900">
                                  × {it.quantity ?? it.qty ?? 1}
                                </span>
                              </span>
                              <span className="shrink-0 font-semibold text-slate-900">
                                {formatRupees((Number(it.price) || 0) * (it.quantity ?? it.qty ?? 1))}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <span>
                          Subtotal: <strong className="text-slate-900">{formatRupees(o.subtotal)}</strong>
                        </span>
                        <span>
                          Shipping:{' '}
                          <strong className="text-slate-900">
                            {Number(o.shipping_charge) === 0
                              ? 'Free'
                              : formatRupees(o.shipping_charge)}
                          </strong>
                        </span>
                        <span>
                          Total: <strong className="text-slate-900">{formatRupees(o.total)}</strong>
                        </span>
                      </div>

                      {(o.courier_name || o.tracking_number) && (
                        <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs">
                          <div className="flex items-center gap-1.5 font-bold text-sky-800">
                            <Truck className="h-4 w-4 text-sky-600" />
                            <span>Dispatch Details</span>
                          </div>
                          <div className="mt-1.5 space-y-1.5 text-slate-700">
                            {o.courier_name && (
                              <p>
                                <span className="font-semibold text-slate-500">Courier:</span>{' '}
                                <strong className="text-slate-900">{o.courier_name}</strong>
                              </p>
                            )}
                            {o.tracking_number && (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p>
                                  <span className="font-semibold text-slate-500">Tracking #:</span>{' '}
                                  <span className="font-mono font-bold text-slate-900">
                                    {o.tracking_number}
                                  </span>
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleCopyTracking(o.id, o.tracking_number)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                                >
                                  {copiedId === o.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      Copy
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <ProgressLine steps={ORDER_STEPS} status={o.status} />
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </Section>
  );
}
