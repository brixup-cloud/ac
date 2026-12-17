import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Menu, Phone, ShoppingCart, Wrench, X } from 'lucide-react';
import logoImg from '../../assets/logo.svg';
import { SITE_CONFIG } from '../../config';
import { useCart } from '../../hooks/useCart';
import { Button } from '../ui/Button';
import { InstagramIcon } from '../ui/InstagramIcon';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/book-service', label: 'Book Service' },
  { to: '/spare-parts', label: 'Spare Parts' },
  { to: '/my-orders', label: 'My Orders' },
];

export function Navbar() {
  const [openForPath, setOpenForPath] = useState(null);
  const { count } = useCart();
  const location = useLocation();
  const drawerOpen = openForPath === location.pathname;

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenForPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-sky-50 text-sky-700'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="hidden bg-slate-950 text-xs text-slate-300 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            {SITE_CONFIG.address}
          </span>
          <span className="inline-flex items-center gap-4">
            <span>{SITE_CONFIG.workingHours}</span>
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-pink-300 hover:text-white"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              {SITE_CONFIG.instagramHandle}
            </a>
            <a href={SITE_CONFIG.phoneHref} className="font-semibold text-sky-300 hover:text-white">
              {SITE_CONFIG.phoneDisplay}
            </a>
          </span>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 focus-visible:rounded-lg">
          <img
            src={logoImg}
            alt="Sri Muruga Aircon Service logo"
            className="h-10 w-10 shrink-0 rounded-full object-cover shadow-sm"
          />
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              {SITE_CONFIG.brandName}{' '}
              <span className="text-sky-600">{SITE_CONFIG.brandSuffix}</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              AC · Fridge · Washing Machine &amp; Spares
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            aria-label={`Shopping cart with ${count} items`}
            className="relative inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold text-white shadow-xs">
                {count}
              </span>
            )}
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <Button href={SITE_CONFIG.phoneHref} variant="outline" size="sm" className="min-h-[44px]">
              <Phone className="h-4 w-4 text-sky-600" />
              {SITE_CONFIG.phoneDisplay}
            </Button>
            <Button to="/book-service" variant="primary" size="sm" className="min-h-[44px]">
              <Wrench className="h-4 w-4" />
              Book Service
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setOpenForPath(location.pathname)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpenForPath(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 right-0 flex w-[84%] max-w-xs flex-col bg-white p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <img
                    src={logoImg}
                    alt="Sri Muruga Aircon Service logo"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <span className="text-sm font-extrabold text-slate-900">
                    {SITE_CONFIG.fullBrandName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenForPath(null)}
                  aria-label="Close menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-4 flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-xl px-4 text-base font-semibold ${
                        isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <NavLink
                  to="/cart"
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center justify-between rounded-xl px-4 text-base font-semibold ${
                      isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  <span>Cart</span>
                  {count > 0 && (
                    <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-bold text-white">
                      {count}
                    </span>
                  )}
                </NavLink>
              </nav>

              <div className="mt-auto space-y-3 border-t border-slate-100 pt-4">
                <Button
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="outline"
                  className="w-full"
                >
                  <InstagramIcon className="h-4 w-4 text-pink-600" />
                  {SITE_CONFIG.instagramHandle}
                </Button>
                <Button href={SITE_CONFIG.phoneHref} variant="heat" className="w-full">
                  <Phone className="h-4 w-4" />
                  Call {SITE_CONFIG.phoneDisplay}
                </Button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
