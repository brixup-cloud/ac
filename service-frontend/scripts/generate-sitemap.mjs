import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/config.js';
import { PUBLIC_SITEMAP_ROUTES, buildLocalBusinessSchema } from '../src/utils/seoMeta.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const lastmod = new Date().toISOString().slice(0, 10);

const urlEntries = PUBLIC_SITEMAP_ROUTES.map((r) => {
  const loc = `${SITE_URL}${r.path === '/' ? '/' : r.path}`;
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${r.priority}</priority>\n  </url>`;
}).join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// Also keep dist/robots.txt aligned with SITE_URL from config
const robotsTxt = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /cart',
  'Disallow: /checkout',
  'Disallow: /my-orders',
  'Disallow: /admin',
  'Disallow: /login',
  '',
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  '',
].join('\n');
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

// Inject single LocalBusiness JSON-LD into dist/index.html for non-JS crawlers on home page
const indexHtmlPath = path.join(distDir, 'index.html');
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
const schemaScript = `<script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(
  buildLocalBusinessSchema()
).replace(/</g, '\\u003c')}</script>`;

if (!indexHtml.includes('application/ld+json')) {
  fs.writeFileSync(
    indexHtmlPath,
    indexHtml.replace('</head>', `  ${schemaScript}\n  </head>`),
    'utf8'
  );
}

console.log(`[Build] Generated sitemap.xml with ${PUBLIC_SITEMAP_ROUTES.length} routes at ${SITE_URL}`);
