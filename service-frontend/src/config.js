export const SITE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  (typeof globalThis !== 'undefined' && globalThis.process?.env?.VITE_SITE_URL) ||
  'https://srimurugaairconservice.in';

export function filesUrl(path) {
  if (!path) return '';
  const raw = String(path).trim();
  if (!raw) return '';
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw;
  }
  const envFiles =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_FILES_URL : undefined;
  const envApi =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_API_URL : undefined;
  const baseHost = (envFiles || (envApi || 'http://localhost:5000/api').replace(/\/api\/?$/, ''))
    .replace(/\/+$/, '');
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${baseHost}${normalizedPath}`;
}

export const SITE_CONFIG = {
  brandName: 'Sri Muruga',
  brandSuffix: 'Aircon Service',
  fullBrandName: 'Sri Muruga Aircon Service',
  googleListingName: 'Sri Muruga Aircon Service & spares',
  tagline: 'Cool Service... Better Comfort...',

  // Verified from Google Business Profile & Instagram bio (wa.me/919894916420)
  phoneDisplay: '098949 16420',
  phoneIntlDisplay: '+91 98949 16420',
  phoneHref: 'tel:+919894916420',
  whatsappNumber: '919894916420',
  whatsappUrl: 'https://wa.me/919894916420',

  // Verified from Google Business Profile
  address: 'Geethalay Theatre Road, Lakshmiyapuram, Sankarankoil, Tamil Nadu 627756',
  plusCode: '5GFQ+W2 Sankarankoil, Tamil Nadu',
  workingHours: 'Mon – Sun: 8:00 AM – 9:00 PM',
  googleRating: 5.0,
  googleReviewCount: 44,
  googleMapsUrl: 'https://share.google/RcITR9SNAFA3CuXsu',

  // Verified from Instagram (@srimurugaairconservice)
  instagramHandle: '@srimurugaairconservice',
  instagramUrl: 'https://www.instagram.com/srimurugaairconservice/',
  yearsExperience: '13+',

  // Missing on Google Business Profile / Instagram — marked TODO
  email: 'TODO',
};
