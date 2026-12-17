import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { adminBookingsApi, getApiErrorMessage } from '../api';
import { ListSkeleton } from '../components/Skeletons';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/toastStore';
import { buildWhatsAppLink, formatDateTime, toTenDigits } from '../utils';

const BOOKING_FILTERS = ['all', 'pending', 'assigned', 'in_progress', 'completed', 'cancelled'];
const BOOKING_STATUSES = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];

export function BookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const initialStatus = searchParams.get('status');
  const activeStatus = BOOKING_FILTERS.includes(initialStatus) ? initialStatus : 'all';

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    adminBookingsApi
      .list(activeStatus)
      .then((list) => {
        if (!active) return;
        setBookings(list);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(getApiErrorMessage(err, 'Failed to load bookings.'));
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

  const handleStatusChange = async (booking, nextStatus) => {
    if (booking.status === nextStatus) return;
    setUpdatingId(booking.id);
    try {
      await adminBookingsApi.updateStatus(booking.id, nextStatus);
      setBookings((prev) => {
        const updated = prev.map((b) => (b.id === booking.id ? { ...b, status: nextStatus } : b));
        return activeStatus !== 'all' ? updated.filter((b) => b.status === activeStatus) : updated;
      });
      toast.success(`Booking #${booking.id} updated to ${nextStatus.replace('_', ' ')}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update booking status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Service Bookings
          </h1>
          <p className="text-sm text-slate-500">
            Manage technician assignments and customer service requests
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
        {BOOKING_FILTERS.map((st) => {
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
              {st.replace('_', ' ')}
            </button>
          );
        })}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">
            No bookings found{activeStatus !== 'all' ? ` with status "${activeStatus.replace('_', ' ')}"` : ''}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const isPending = b.status === 'pending';
            const digits = toTenDigits(b.phone);
            const waText = `Hello ${b.customer_name || ''}, regarding your ${
              b.brand ? `${b.brand} ` : ''
            }${b.appliance || 'appliance'} service booking #${b.id} with Sri Muruga Aircon Service.`;
            const waUrl = buildWhatsAppLink(b.phone, waText);

            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 shadow-2xs transition ${
                  isPending
                    ? 'border-amber-300 bg-amber-50/60 ring-1 ring-amber-200/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                        #{b.id}
                      </span>
                      <h2 className="text-base font-extrabold text-slate-900 break-words">
                        {b.customer_name}
                      </h2>
                      <StatusBadge status={b.status} />
                      <span className="text-xs font-medium text-slate-500">
                        {formatDateTime(b.created_at)}
                      </span>
                    </div>

                    <div className="grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
                      <p>
                        <span className="font-semibold text-slate-500">Appliance:</span>{' '}
                        <span className="font-bold text-slate-900">
                          {[b.brand, b.appliance].filter(Boolean).join(' · ') || '—'}
                        </span>
                      </p>
                      <p>
                        <span className="font-semibold text-slate-500">Phone:</span>{' '}
                        <span className="font-bold text-slate-900">{b.phone}</span>
                      </p>
                    </div>

                    <p className="text-sm text-slate-800 break-words">
                      <span className="font-semibold text-slate-500">Problem:</span> {b.problem}
                    </p>

                    <p className="flex items-start gap-1.5 text-xs text-slate-600 break-words">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        {b.address}
                        {b.pincode ? ` — ${b.pincode}` : ''}
                      </span>
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 lg:shrink-0 lg:flex-col lg:items-end">
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                      <a
                        href={`tel:${digits ? `+91${digits}` : b.phone}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition hover:border-sky-400 hover:text-sky-700 sm:flex-initial"
                      >
                        <Phone className="h-4 w-4 text-sky-600" />
                        Call
                      </a>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:flex-initial"
                      >
                        <MessageCircle className="h-4 w-4 text-emerald-600" />
                        WhatsApp
                      </a>
                    </div>

                    <div className="w-full sm:w-48">
                      <label htmlFor={`booking-status-${b.id}`} className="sr-only">
                        Update status for booking #{b.id}
                      </label>
                      <select
                        id={`booking-status-${b.id}`}
                        value={b.status}
                        disabled={updatingId === b.id}
                        onChange={(e) => handleStatusChange(b, e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold capitalize text-slate-800 focus:border-sky-500 focus:outline-none disabled:opacity-60 cursor-pointer"
                      >
                        {BOOKING_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
