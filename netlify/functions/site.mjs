// Pages en direct : accueil, ventes, locations, fiches, sitemap et état Centris.
// Les inscriptions sont lues dans Centris à la demande, puis mises en cache (mémoire + CDN Netlify) pendant 15 minutes.
import { getListings, status } from '../../lib/centris.mjs';
import { home, listPage, propertyPage, sitemapXml } from '../../lib/pages.mjs';
import { LANGS } from '../../content.mjs';

const TTL = 15 * 60 * 1000;
let cache = { at: 0, listings: null, promise: null };

async function listings() {
  const fresh = cache.listings && Date.now() - cache.at < TTL;
  if (fresh) return cache.listings;
  if (!cache.promise) cache.promise = getListings().then((l) => { cache = { at: Date.now(), listings: l, promise: null }; return l; }).catch((e) => { cache.promise = null; if (cache.listings) return cache.listings; throw e; });
  return cache.promise;
}

const html = (body, max = 900) => new Response(body, { headers: {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'Netlify-CDN-Cache-Control': `public, durable, s-maxage=${max}, stale-while-revalidate=86400`,
} });

export default async (req) => {
  const url = new URL(req.url);
  const m = url.pathname.match(/^\/(?:(en|es)\/?)?(?:(ventes|locations|sitemap\.xml|centris-status\.json)|propriete\/(\d+))?\/?$/);
  if (!m) return new Response('Not found', { status: 404 });
  const l = m[1] || 'fr', page = m[2], id = m[3];
  const list = await listings();
  if (page === 'centris-status.json') return new Response(JSON.stringify({ ...status, cachedAt: new Date(cache.at).toISOString(), mode: 'en direct' }, null, 2), { headers: { 'Content-Type': 'application/json', 'Netlify-CDN-Cache-Control': 'public, s-maxage=300' } });
  if (page === 'sitemap.xml') return new Response(sitemapXml(list), { headers: { 'Content-Type': 'application/xml', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=3600' } });
  if (id) {
    const x = list.find((y) => y.id === id);
    if (!x) return new Response(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${l === 'fr' ? '' : '/' + l}/ventes/">`, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    return html(propertyPage(l, x));
  }
  if (page) return html(listPage(l, page, list));
  return html(home(l, list));
};

export const config = {
  path: ['/', '/en', '/es', '/ventes', '/locations', '/en/ventes', '/en/locations', '/es/ventes', '/es/locations',
    '/propriete/:id', '/en/propriete/:id', '/es/propriete/:id', '/sitemap.xml', '/centris-status.json'],
  preferStatic: false,
};
