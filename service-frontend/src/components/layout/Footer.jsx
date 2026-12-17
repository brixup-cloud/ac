import { Link } from 'react-router-dom';
import { Clock, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import logoImg from '../../assets/logo.svg';
import { SITE_CONFIG } from '../../config';
import { InstagramIcon } from '../ui/InstagramIcon';

export function Footer() {
  const whatsappUrl = `${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
    `Hi ${SITE_CONFIG.fullBrandName}, I need appliance repair service or spare parts assistance.`
  )}`;

  return (
    <footer className="bg-slate-950 pb-24 text-slate-300 md:pb-10">
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src={logoImg}
                alt="Sri Muruga Aircon Service logo"
                className="h-11 w-11 rounded-full object-cover ring-2 ring-sky-500/40"
              />
              <div>
                <span className="block text-base font-extrabold text-white">
                  {SITE_CONFIG.fullBrandName}
                </span>
                <span className="block text-xs text-sky-400">{SITE_CONFIG.tagline}</span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Multi-brand doorstep service for AC, Washing Machine &amp; Fridge plus genuine spare
              parts shipped across India. {SITE_CONFIG.yearsExperience} years of experience.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={SITE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-500/40"
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {SITE_CONFIG.googleRating.toFixed(1)} ({SITE_CONFIG.googleReviewCount} Google reviews)
              </a>
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-pink-300 hover:border-pink-500/40"
              >
                <InstagramIcon className="h-3.5 w-3.5" />
                {SITE_CONFIG.instagramHandle}
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-sky-400">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/book-service" className="hover:text-sky-400">
                  Book Appliance Service
                </Link>
              </li>
              <li>
                <Link to="/spare-parts" className="hover:text-sky-400">
                  Shop Spare Parts
                </Link>
              </li>
              <li>
                <Link to="/my-orders" className="hover:text-sky-400">
                  My Orders
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-sky-400">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">Contact Us</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{SITE_CONFIG.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-sky-400" />
                <a href={SITE_CONFIG.phoneHref} className="font-semibold text-white hover:text-sky-400">
                  {SITE_CONFIG.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  WhatsApp ({SITE_CONFIG.phoneIntlDisplay})
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <InstagramIcon className="h-4 w-4 shrink-0 text-pink-400" />
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-pink-300"
                >
                  Instagram {SITE_CONFIG.instagramHandle}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-orange-400" />
                <span>{SITE_CONFIG.workingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.googleListingName}. All rights reserved.
          </p>
          <p>{SITE_CONFIG.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
