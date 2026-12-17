import { Link } from 'react-router-dom';
import { ClipboardList, Package, Phone, Wrench } from 'lucide-react';
import { SITE_CONFIG } from '../../config';

export function MobileBottomBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 py-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1.5">
        <Link
          to="/book-service"
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl bg-sky-600 px-1 text-[11px] leading-tight font-bold text-white shadow-sm active:scale-[0.98]"
        >
          <Wrench className="h-4 w-4 shrink-0" />
          <span>Book</span>
        </Link>
        <Link
          to="/spare-parts"
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl bg-slate-900 px-1 text-[11px] leading-tight font-bold text-white shadow-sm active:scale-[0.98]"
        >
          <Package className="h-4 w-4 shrink-0" />
          <span>Parts</span>
        </Link>
        <Link
          to="/my-orders"
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-200 bg-white px-1 text-[11px] leading-tight font-bold text-slate-800 shadow-2xs active:scale-[0.98]"
        >
          <ClipboardList className="h-4 w-4 shrink-0 text-sky-600" />
          <span>My Orders</span>
        </Link>
        <a
          href={SITE_CONFIG.phoneHref}
          className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 px-1 text-[11px] leading-tight font-bold text-white shadow-sm active:scale-[0.98]"
        >
          <Phone className="h-4 w-4 shrink-0" />
          <span>Call</span>
        </a>
      </div>
    </div>
  );
}
