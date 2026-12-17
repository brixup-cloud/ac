import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, RefreshCw, ShoppingBag, Wrench } from 'lucide-react';
import { adminStatsApi, getApiErrorMessage } from '../api';
import { StatsSkeleton } from '../components/Skeletons';
import { useToast } from '../components/toastStore';

export function DashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    adminStatsApi
      .getStats()
      .then((data) => {
        if (!active) return;
        setStats({
          pending_bookings: Number(data?.pending_bookings ?? 0),
          pending_orders: Number(data?.pending_orders ?? 0),
          low_stock: Number(data?.low_stock ?? 0),
        });
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        const msg = getApiErrorMessage(err, 'Failed to load dashboard stats.');
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, toast]);

  const cards = [
    {
      title: 'Pending Bookings',
      value: stats?.pending_bookings ?? 0,
      subtitle: 'Service requests waiting for assignment',
      to: '/admin/bookings?status=pending',
      icon: Wrench,
      accent: 'border-amber-200 bg-amber-50 text-amber-700',
      valueColor: 'text-amber-700',
    },
    {
      title: 'Pending Orders',
      value: stats?.pending_orders ?? 0,
      subtitle: 'Spare part orders awaiting confirmation',
      to: '/admin/orders?status=pending',
      icon: ShoppingBag,
      accent: 'border-sky-200 bg-sky-50 text-sky-700',
      valueColor: 'text-sky-700',
    },
    {
      title: 'Low Stock Products',
      value: stats?.low_stock ?? 0,
      subtitle: 'Active products with stock ≤ 5',
      to: '/admin/products?filter=low_stock',
      icon: AlertTriangle,
      accent: 'border-rose-200 bg-rose-50 text-rose-700',
      valueColor: 'text-rose-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Live overview of pending bookings, orders, and low-stock parts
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

      {error && !loading && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <StatsSkeleton />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-slate-600">{card.title}</span>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <p className={`mt-4 text-3xl font-extrabold tracking-tight ${card.valueColor}`}>
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{card.subtitle}</p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-sky-700 group-hover:underline">
                  <span>View list</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
