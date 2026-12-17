import { SITE_CONFIG, SITE_URL } from '../config.js';

export const PUBLIC_SITEMAP_ROUTES = [
  { path: '/', priority: '1.0' },
  { path: '/book-service', priority: '0.9' },
  { path: '/spare-parts', priority: '0.9' },
];

export function buildLocalBusinessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: SITE_CONFIG.googleListingName,
    url: SITE_URL,
    telephone: SITE_CONFIG.phoneIntlDisplay,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Geethalay Theatre Road, Lakshmiyapuram',
      addressLocality: 'Sankarankoil',
      addressRegion: 'TN',
      postalCode: '627756',
      addressCountry: 'IN',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '08:00',
        closes: '21:00',
      },
    ],
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(SITE_CONFIG.googleRating),
      reviewCount: String(SITE_CONFIG.googleReviewCount),
    },
    sameAs: [SITE_CONFIG.instagramUrl, SITE_CONFIG.googleMapsUrl],
  };
}

export function getSeoMetadataForRoute(pathname) {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  if (clean === '/login') {
    return {
      title: `Staff Login | ${SITE_CONFIG.fullBrandName}`,
      description: `Private staff sign-in page for ${SITE_CONFIG.fullBrandName}.`,
      canonical: `${SITE_URL}/login`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    };
  }

  if (clean === '/admin' || clean.startsWith('/admin/')) {
    return {
      title: `Admin Panel | ${SITE_CONFIG.fullBrandName}`,
      description: `Private administration portal for ${SITE_CONFIG.fullBrandName}.`,
      canonical: `${SITE_URL}${clean}`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    };
  }

  const routes = {
    '/': {
      title: `${SITE_CONFIG.fullBrandName} | AC, Fridge & Washing Machine Service & Spare Parts`,
      description: `${SITE_CONFIG.googleListingName} — ${SITE_CONFIG.yearsExperience} yrs experience, 5.0★ Google rating. Book AC, Washing Machine & Fridge repair or shop genuine spare parts.`,
      canonical: `${SITE_URL}/`,
      robots: 'index, follow',
      jsonLd: buildLocalBusinessSchema(),
    },
    '/book-service': {
      title: `Book Appliance Service | ${SITE_CONFIG.fullBrandName}`,
      description: `Book doorstep AC, Washing Machine or Refrigerator service in 1 minute without login. Call ${SITE_CONFIG.phoneDisplay} (${SITE_CONFIG.workingHours}).`,
      canonical: `${SITE_URL}/book-service`,
      robots: 'index, follow',
      jsonLd: null,
    },
    '/spare-parts': {
      title: `Shop AC, Washer & Fridge Spare Parts | ${SITE_CONFIG.fullBrandName}`,
      description: `Browse genuine AC capacitors, universal remotes, copper kits, washer drain pumps & fridge gaskets with delivery across India.`,
      canonical: `${SITE_URL}/spare-parts`,
      robots: 'index, follow',
      jsonLd: null,
    },
    '/my-orders': {
      title: `My Orders & Bookings | ${SITE_CONFIG.fullBrandName}`,
      description: `View your appliance service bookings and spare parts orders with ${SITE_CONFIG.fullBrandName}.`,
      canonical: `${SITE_URL}/my-orders`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    },
    '/cart': {
      title: `Shopping Cart | ${SITE_CONFIG.fullBrandName}`,
      description: `Review spare parts in your shopping cart before proceeding to guest checkout.`,
      canonical: `${SITE_URL}/cart`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    },
    '/checkout': {
      title: `Guest Checkout | ${SITE_CONFIG.fullBrandName}`,
      description: `Complete your spare parts order with Cash on Delivery anywhere in India.`,
      canonical: `${SITE_URL}/checkout`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    },
  };

  return (
    routes[clean] || {
      title: `Page Not Found | ${SITE_CONFIG.fullBrandName}`,
      description: `The requested page could not be found on ${SITE_CONFIG.fullBrandName}.`,
      canonical: `${SITE_URL}/`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    }
  );
}
