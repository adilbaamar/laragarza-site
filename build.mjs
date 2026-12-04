// Génère le site statique dans dist/ (node build.mjs). Aucune dépendance.
import { mkdirSync, writeFileSync, cpSync, rmSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { SITE, LANGS, LOCALE, LANG_NAME, SECTORS, T } from './content.mjs';
import { getListings, status } from './lib/centris.mjs';
import { PRIVACY } from './privacy.mjs';

const REVIEWS = JSON.parse(readFileSync(new URL('./data/reviews.json', import.meta.url), 'utf8'));
const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true });
cpSync('public', OUT, { recursive: true });

const listings = await getListings();
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pre = (l) => (l === 'fr' ? '' : '/' + l);
const href = (l, slug = '') => (pre(l) + '/' + slug).replace(/\/$/, '') || '/';
const year = new Date().getFullYear();
const sitemap = [];

const PAGES = {
  home: '', ventes: 'ventes', locations: 'locations', vendre: 'vendre', acheter: 'acheter',
  camion: 'camion-demenagement', cause: 'un-don-une-vie', contact: 'contact', merci: 'merci', privacy: 'politique-de-confidentialite',
};
const NAV = ['home', 'ventes', 'locations', 'vendre', 'acheter', 'camion', 'cause', 'contact'];

function money(n, l, rent) {
  const s = new Intl.NumberFormat(l === 'en' ? 'en-CA' : 'fr-CA', { maximumFractionDigits: 0 }).format(n);
  const v = l === 'en' ? `$${s}` : `${s} $`;
  return rent ? `${v} ${T[l].listings.month}` : v;
}

// ---------- Gabarit commun ----------
function layout(l, key, slug, body, opts = {}) {
  const t = T[l];
  const [title, desc] = opts.meta || t.meta[key];
  const url = SITE.url + href(l, slug);
  const alts = LANGS.map((x) => `<link rel="alternate" hreflang="${LOCALE[x]}" href="${SITE.url + href(x, slug)}">`).join('');
  if (key !== 'merci') sitemap.push(url);
  const ld = {
    '@context': 'https://schema.org', '@type': ['RealEstateAgent', 'LocalBusiness'], '@id': SITE.url + '/#lara-garza',
    name: 'Lara Garza — CENTURY 21 Collection', url: SITE.url, image: SITE.url + '/images/lara-garza-portrait.webp', logo: SITE.url + '/images/logo-lara-garza.png',
    telephone: '+1-514-677-5272', email: SITE.email, priceRange: '$$$', knowsLanguage: ['fr', 'en', 'es'],
    address: { '@type': 'PostalAddress', streetAddress: '685 rue Saint-Maurice', addressLocality: 'Montréal', postalCode: 'H3C 1L4', addressRegion: 'QC', addressCountry: 'CA' },
    areaServed: SECTORS.map((s) => ({ '@type': 'Place', name: s.name })).concat([{ '@type': 'City', name: 'Montréal' }, { '@type': 'Place', name: 'Rive-Sud' }]),
    parentOrganization: { '@type': 'Organization', name: 'CENTURY 21 Collection', url: 'https://www.century21collection.com' },
    employee: { '@type': 'Person', name: 'Lara Garza', jobTitle: t.title, knowsLanguage: ['fr', 'en', 'es'] },
  };
  const links = NAV.map((k) => `<a href="${href(l, PAGES[k])}"${k === key ? ' aria-current="page"' : ''}>${t.nav[k]}</a>`).join('');
  const langs = LANGS.map((x) => `<a hreflang="${LOCALE[x]}" href="${href(x, slug)}"${x === l ? ' aria-current="true"' : ''}>${LANG_NAME[x]}</a>`).join('');
  return `<!doctype html>
<html lang="${LOCALE[l]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${alts}<link rel="alternate" hreflang="x-default" href="${SITE.url + href('fr', slug)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:site_name" content="Lara Garza"><meta property="og:type" content="website"><meta property="og:image" content="${SITE.url}/images/lara-garza-partage.jpg"><meta name="twitter:card" content="summary_large_image">
${key === 'merci' ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/images/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Ibarra+Real+Nova:ital,wght@0,600;0,700;1,600;1,700&family=Wix+Madefor+Text:wght@400;500;600;700&family=Wix+Madefor+Display:wght@500;600;700&display=swap">
<link rel="stylesheet" href="/styles.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="header"><div class="wrap">
  <a class="brand-logo" href="${href(l)}" aria-label="CENTURY 21 Collection — Fine Homes &amp; Estates"><img class="logo-wide" src="${SITE.img.logoC21Wide}" alt="CENTURY 21 Collection — Fine Homes &amp; Estates" width="437" height="56"><img class="logo-square" src="${SITE.img.logoC21Square}" alt=""></a>
  <div class="head-right">
    <a class="sig" href="${href(l)}" tabindex="-1"><img class="sig-img" src="/images/logo-lara-garza.png" alt="Lara Garza Real Estate — ${esc(t.title)}" width="919" height="540"></a>
    <button class="menu-btn" aria-expanded="false" aria-controls="site-menu" aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span></button>
  </div>
</div>
<div id="site-menu" class="menu-panel" hidden><div class="wrap menu-grid">
  <nav class="menu-links" aria-label="Menu">${links}</nav>
  <div class="menu-side"><div class="menu-langs" role="group" aria-label="${t.lang}">${langs}</div>
  <a class="menu-phone" href="tel:${SITE.phoneHref}">${SITE.phone}</a><a class="menu-mail" href="mailto:${SITE.email}">${SITE.email}</a></div>
</div></div></header>
<main>${body}</main>
${footer(l)}
<script src="/site.js" defer></script>
</body></html>`;
}

function footer(l) {
  const t = T[l], f = t.footer;
  const nav = NAV.map((k) => `<div><a href="${href(l, PAGES[k])}">${t.nav[k]}</a></div>`).join('');
  const social = SITE.social.map(([n, u]) => `<div><a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a></div>`).join('');
  return `<footer class="footer"><div class="wrap">
  <div class="cols">
    <div><img class="flogo" src="/images/logo-lara-garza-blanc.png" alt="Lara Garza Real Estate" width="190"><p>${f.tag}</p><p style="color:rgba(255,255,255,.7);font-size:.85rem">${t.title}<br>${t.agency}</p></div>
    <div><h4>${f.offices.toUpperCase()}</h4>${SITE.offices.map((o) => `<p>${o.street}<br>${o.city}</p>`).join('')}</div>
    <div><h4>${f.contact.toUpperCase()}</h4><p><a href="mailto:${SITE.email}">${SITE.email}</a><br><a href="tel:${SITE.phoneHref}">${SITE.phone}</a></p>${social}</div>
    <div><h4>${f.nav.toUpperCase()}</h4>${nav}</div>
  </div>
  <nav class="areas" aria-label="${f.areas}"><h4>${f.areas.toUpperCase()}</h4><div>${SECTORS.map((s) => `<span>${s.name}</span>`).join('')}</div></nav>
  <div class="legal"><span>© ${year} Lara Garza · ${t.title} · ${t.agency}. ${f.rights}.</span><span>${f.indep}</span><span><a href="${href(l, PAGES.privacy)}">${PRIVACY[l].nav}</a></span></div>
  <p class="fine">${f.fine}</p>
</div></footer>`;
}

// ---------- Blocs réutilisables ----------
const hidden = (name, l, extra = '') => `<input type="hidden" name="form-name" value="${name}"><input type="hidden" name="langue" value="${l}">${extra}<input class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" name="site_web">`;
const fld = (label, name, type = 'text', req = false, ac = '') => `<label class="lbl">${label}${req ? ' *' : ''}<input class="field" type="${type}" name="${name}"${req ? ' required' : ''}${ac ? ` autocomplete="${ac}"` : ''}></label>`;
const sel = (label, name, opts, full = false) => `<label class="lbl${full ? ' full' : ''}">${label}<select class="field" name="${name}"><option value="">—</option>${opts.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label>`;
const msgArea = (t, req = false) => `<label class="lbl full">${t.contact.msg}${req ? ' *' : ''}<textarea class="field" name="message" rows="4"${req ? ' required' : ''}></textarea></label>`;
const people = (t) => fld(t.contact.first, 'prenom', 'text', true, 'given-name') + fld(t.contact.last, 'nom', 'text', false, 'family-name') + fld(t.contact.email, 'email', 'email', true, 'email') + fld(t.contact.phone, 'telephone', 'tel', false, 'tel');
const ok = (t) => `<div class="form-ok" role="status"><h3>${t.contact.okH}</h3><p>${t.contact.okP}</p></div>`;
const form = (name, l, inner, extraHidden = '') => `<form action='${href(l, 'merci')}' class='form' method='POST' name='${name}'>${hidden(name, l, extraHidden)}${inner}<div class="full" style="margin-top:18px"><button type="submit" class="btn solid">${T[l].contact.send}</button></div></form>${ok(T[l])}`;

function card(x, l) {
  const t = T[l].listings, rent = x.status === 'location';
  const meta = [x.bedrooms && `${x.bedrooms} ${t.bd}`, x.bathrooms && `${x.bathrooms} ${t.ba}`, x.powderRooms && `${x.powderRooms} ${t.pr}`, x.area && `${x.area} ${t.sqft}`].filter(Boolean).join(' · ');
  const search = [x.address, x.city, x.secteur].join(' ').toLowerCase();
  const fb = x.photos[1] ? ` data-fallback="${esc(x.photos[1])}"` : '';
  return `<a class="card" href="${href(l, 'propriete/' + x.id)}" data-listing data-mine="${x.mine ? 1 : 0}" data-type="${x.type}" data-ch="${x.bedrooms || 0}" data-price="${x.price}" data-search="${esc(search)}">
<div class="thumb"><img src="${x.photos[0] || SITE.img.centreVille}" alt="${esc(t[x.type] + ' — ' + x.city)}" loading="lazy"${fb}><span class="tag">${rent ? t.rent : t.sale}</span></div>
<div class="body"><div class="price">${money(x.price, l, rent)}</div><div class="addr">${t[x.type]} · ${esc(x.city)}</div><div class="meta">${esc(x.address)}${meta ? ' — ' + meta : ''}</div></div></a>`;
}

const contactSection = (l) => {
  const t = T[l], c = t.contact;
  return `<section class="section" id="contact"><div class="wrap split" style="align-items:start">
<div><span class="eyebrow">${c.eyebrow}</span><h2>${c.h2}</h2><p class="lead">${c.lead}</p>
<p style="margin-top:32px">${c.call} <a href="tel:${SITE.phoneHref}" style="font-weight:600;border-bottom:1px solid var(--gold)">[ ${SITE.phone} ]</a></p>
<p><a href="mailto:${SITE.email}" class="link">${SITE.email}</a></p></div>
<div class="contact-box">${form('contact', l, people(t) + sel(c.project, 'projet', c.projects) + sel(c.sector, 'secteur', SECTORS.map((s) => s.name).concat(c.other)) + msgArea(t, true))}</div>
</div></section>`;
};

const engagements = (l) => {
  const e = T[l].eng;
  const c = (cls, url, img, [k, h, p, cta]) => `<a class="eng-card ${cls}" href="${url}"><img src="${img}" alt="" loading="lazy"><div class="eng-body"><span class="eng-kicker">${k}</span><h3>${h}</h3><p>${p}</p><span class="eng-cta">${cta} <span aria-hidden="true">→</span></span></div></a>`;
  return `<section class="section soft"><div class="wrap"><div class="center"><span class="eyebrow">${e.eyebrow}</span><h2 style="margin-bottom:40px">${e.h2}</h2></div>
<div class="eng-grid">${c('eng-cause', href(l, PAGES.cause), SITE.img.centreVille, e.cause)}${c('eng-camion', href(l, PAGES.camion), SITE.img.camion, e.camion)}${c('eng-wide', href(l, PAGES.vendre), '/images/lara-garza-bureau.webp', e.eval)}</div></div></section>`;
};

const RV = {
  fr: { eyebrow: 'Avis clients', h2: 'Ce que disent <em>mes clients</em>', count: 'avis Google', g: 'Avis Google', all: 'Voir tous les avis sur Google', more: 'Lire la suite', prev: 'Avis précédents', next: 'Avis suivants' },
  en: { eyebrow: 'Client reviews', h2: 'What <em>my clients</em> say', count: 'Google reviews', g: 'Google review', all: 'See all reviews on Google', more: 'Read more', prev: 'Previous reviews', next: 'Next reviews' },
  es: { eyebrow: 'Opiniones de clientes', h2: 'Lo que dicen <em>mis clientes</em>', count: 'reseñas en Google', g: 'Reseña de Google', all: 'Ver todas las reseñas en Google', more: 'Leer más', prev: 'Reseñas anteriores', next: 'Reseñas siguientes' },
};
const GLOGO = '<svg class="rv-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const reviewsSection = (l) => {
  const t = RV[l], R = REVIEWS;
  const rating = R.rating.toLocaleString(l === 'en' ? 'en-CA' : 'fr-CA', { minimumFractionDigits: 1 });
  const cards = R.reviews.map((r) => `<article class="rv-card"><div class="rv-who"><span class="rv-av" aria-hidden="true">${esc(r.name.trim()[0].toUpperCase())}</span><div><b>${esc(r.name)}</b><small>${GLOGO}${t.g}</small></div></div><div class="rv-stars" aria-label="5/5">★★★★★</div><p class="rv-text" lang="${r.lang}">${esc(r.text)}</p>${r.text.length > 260 ? `<button type="button" class="rv-more">${t.more}</button>` : ''}</article>`).join('');
  return `<section class="section rv" id="avis"><div class="wrap">
<span class="eyebrow">${t.eyebrow}</span>
<div class="rv-head"><div><h2>${t.h2}</h2><a class="rv-score" href="${R.url}" target="_blank" rel="noopener">${GLOGO}<b>${rating}</b><span class="rv-stars" aria-hidden="true">★★★★★</span><u>${R.count} ${t.count}</u></a></div>
<div class="rv-nav"><button type="button" class="rv-arrow" data-dir="-1" aria-label="${t.prev}">←</button><button type="button" class="rv-arrow" data-dir="1" aria-label="${t.next}">→</button></div></div>
<div class="rv-track" tabindex="0">${cards}</div>
<div class="center" style="margin-top:36px"><a class="btn solid" href="${R.url}" target="_blank" rel="noopener">${t.all} →</a></div>
</div></section>`;
};

// ---------- Pages ----------
function home(l) {
  const t = T[l], a = t.about, li = t.listings, c = t.c21, s = t.sectors;
  const feat = listings.slice(0, 6);
  const body = `
<section class="hero"><video class="media" src="${SITE.heroVideo}" poster="${SITE.img.heroPoster}" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>
<div class="wrap"><h1>${t.hero.h1}</h1><p>${t.hero.p}</p>
<div class="actions"><a class="btn gold" href="${href(l, PAGES.vendre)}">${t.hero.cta1}</a><a class="btn ghost" href="${href(l, PAGES.ventes)}">${t.hero.cta2}</a></div>
<a href="#a-propos" class="scroll-down" aria-label="${t.hero.more}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15m0 0-5-5m5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></a></div></section>

<section class="section" id="a-propos"><div class="wrap split">
<div><span class="eyebrow">${a.eyebrow}</span><h2>${a.h2}</h2><p class="lead">${a.lead}</p><p>${a.body}</p>
<div class="creds">${a.creds.map((x) => `<span>${x}</span>`).join('')}</div>
<a href="#contact" class="btn">${a.cta}</a></div>
<div class="media"><img src="/images/lara-garza-portrait.webp" alt="Lara Garza, ${t.agency}" width="1000" height="1200"></div>
</div></section>

<section class="section soft"><div class="wrap"><span class="eyebrow">${li.eyebrow}</span>
<div style="display:flex;justify-content:space-between;align-items:end;gap:24px;flex-wrap:wrap;margin-bottom:40px"><h2 style="margin:0">${li.h2}</h2><a class="btn" href="${href(l, PAGES.ventes)}">${li.all}</a></div>
<div class="grid">${feat.map((x) => card(x, l)).join('')}</div></div></section>

<section class="section"><div class="wrap">
<div class="split" style="align-items:stretch"><div class="c21-media"><img src="${SITE.img.brochure}" alt="CENTURY 21 Collection" loading="lazy"></div>
<div class="gold-card" style="display:flex;flex-direction:column;justify-content:center"><span class="eyebrow">${c.eyebrow}</span><h2>${c.h2}</h2><p>${c.p1}</p><p style="margin-bottom:0">${c.p2}</p></div></div>
<div class="center" style="margin-top:clamp(56px,7vw,96px)"><h2>${c.h2b}</h2></div>
<div class="network"><p class="network-since">${c.since}</p>
<div class="network-map"><img src="${SITE.img.carte}" alt="CENTURY 21" loading="lazy"><span class="pin" style="left:28%;top:38%"><span class="pin-dot"></span><span class="pin-label"><b>Montréal · Brossard</b><small>${c.pin}</small></span></span></div>
<div class="stats">${['+55', '+14 250', '+86', '+155 000'].map((v, i) => `<div class="stat"><div class="value">${v}</div><div class="label">${c.stats[i]}</div></div>`).join('')}</div></div>
</div></section>

<section class="section"><div class="wrap"><div class="center"><span class="eyebrow">${s.eyebrow}</span><h2>${s.h2}</h2><p class="lead">${s.lead}</p></div>
<div class="sectors">${SECTORS.map((x) => `<button type="button" class="sector" aria-expanded="false"><img src="${x.img}" alt="${x.name}" loading="lazy"><span class="region">${x.region}</span><div class="txt"><h3>${x.name}</h3><p>${x.t[l]}</p></div></button>`).join('')}</div></div></section>

${engagements(l)}
${reviewsSection(l)}
${contactSection(l)}`;
  return layout(l, 'home', '', body);
}

function listPage(l, key) {
  const t = T[l], li = t.listings, f = t.filters, rent = key === 'locations';
  const rows = listings.filter((x) => (rent ? x.status === 'location' : x.status === 'vente'));
  const anySample = rows.some((x) => x.sample);
  const body = `<section class="page-head"><div class="wrap"><span class="eyebrow">${rent ? li.rent : li.sale}</span><h1>${t.nav[key]}</h1></div></section>
<section style="padding-bottom:clamp(64px,8vw,112px)"><div class="wrap">
<form class="filters" data-filters>
<div><label for="f-w">${f.who}</label><select class="field" id="f-w" name="who"><option value="">${f.whoAll}</option><option value="1">${f.whoMine}</option></select></div>
<div><label for="f-q">${f.q}</label><input class="field" id="f-q" name="q" placeholder="${f.qph}"></div>
<div><label for="f-t">${f.type}</label><select class="field" id="f-t" name="type"><option value="">${f.any}</option><option value="condo">${li.condo}</option><option value="maison">${li.maison}</option></select></div>
<div><label for="f-c">${f.ch}</label><select class="field" id="f-c" name="ch"><option value="0">${f.any}</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></div>
<div><label for="f-m">${f.max}</label><select class="field" id="f-m" name="max"><option value="0">${f.any}</option>${(rent ? [2000, 3000, 4000, 6000] : [500000, 800000, 1200000, 2000000]).map((v) => `<option value="${v}">${money(v, l)}</option>`).join('')}</select></div>
</form>
${rows.length ? `<div class="grid">${rows.map((x) => card(x, l)).join('')}</div><div class="empty" data-empty hidden><p>${li.none}</p></div>` : `<div class="empty"><p>${rent ? li.noneRent : li.noneSale}</p><a class="btn" href="${href(l, PAGES.contact)}">${t.nav.contact}</a></div>`}
<p class="source">${anySample ? li.sample : li.agencyNote}</p>
</div></section>
${contactSection(l)}`;
  return layout(l, key, PAGES[key], body);
}

function gallery(x) {
  const ph = x.photos.length ? x.photos : [SITE.img.centreVille];
  const main = ph.map((u, i) => `<img src="${esc(u)}" alt="${esc(x.address)} — ${i + 1}"${i ? ' loading="lazy"' : ''} class="${i ? '' : 'on'}">`).join('');
  const thumbs = ph.map((u, i) => `<button type="button"${i ? '' : ' class="on"'} aria-label="${i + 1}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('');
  return `<div class="pgal" data-gal><div class="pgal-main">${main}<button type="button" class="pgal-arrow prev" aria-label="‹">‹</button><button type="button" class="pgal-arrow next" aria-label="›">›</button><span class="pgal-count">1 / ${ph.length}</span></div><div class="pgal-thumbs">${thumbs}</div></div>`;
}

function propertyPage(l, x) {
  const t = T[l], p = t.prop, li = t.listings, rent = x.status === 'location';
  const title = `${li[x.type]} — ${x.address}, ${x.city}`;
  const facts = [[money(x.price, l, rent), p.price], [x.bedrooms, p.bd], [x.bathrooms + (x.powderRooms ? ` + ${x.powderRooms}` : ''), p.ba], [x.area ? `${x.area} ${li.sqft}` : x.id, x.area ? p.area : p.mls]];
  const agentLine = x.agent ? `<p style="margin-top:24px">${p.agent} : <b>${esc(x.agent)}</b>, CENTURY 21 Collection · ${p.mls} ${x.id} · <a class="link" href="https://www.centris.ca/${p.centrisLang}/${x.id}" target="_blank" rel="noopener">${p.centris}</a></p>` : `<p style="margin-top:24px"><a class="link" href="https://www.centris.ca/${p.centrisLang}/${x.id}" target="_blank" rel="noopener">${p.centris}</a> · ${p.mls} ${x.id}</p>`;
  const body = `<section class="page-head" style="padding-bottom:24px"><div class="wrap"><a href="${href(l, rent ? PAGES.locations : PAGES.ventes)}" class="link">${p.back}</a>
<h1 style="margin-top:20px;font-size:clamp(2rem,4vw,3.2rem)">${esc(x.address)}</h1><p class="lead">${li[x.type]} · ${esc(x.city)} · <b>${rent ? li.rent : li.sale}</b></p></div></section>
<section style="padding-bottom:clamp(64px,8vw,112px)"><div class="wrap">${gallery(x)}
<div class="listing-layout" style="margin-top:40px"><div>
<div class="facts">${facts.map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
<h2 style="font-size:1.8rem">${p.desc}</h2><p>${esc(x.description?.[l] || x.description?.fr || '')}</p>
${x.tour ? `<p><a class="link" href="${esc(x.tour)}" target="_blank" rel="noopener">Visite virtuelle</a></p>` : ''}
${agentLine}
</div>
<aside><div class="agent-mini"><img src="/images/lara-garza-portrait.webp" alt="Lara Garza"><div><b>Lara Garza</b><span>${SITE.phone}</span></div></div>
<h3>${p.ask}</h3><p style="color:var(--muted);font-size:.95rem">${p.askP}</p>
<div>${form('visite', l, fld(t.contact.first, 'prenom', 'text', true, 'given-name') + fld(t.contact.phone, 'telephone', 'tel', true, 'tel') + `<div class="full">${fld(t.contact.email, 'email', 'email', true, 'email')}</div>` + msgArea(t), `<input type="hidden" name="propriete" value="${esc(x.id + ' — ' + x.address)}">`)}</div>
</aside></div></div></section>`;
  return layout(l, 'ventes', 'propriete/' + x.id, body, { meta: [`${title} | Lara Garza`, `${title}. ${money(x.price, l, rent)}. ${(x.description?.[l] || '').slice(0, 160)}`] });
}

function vendrePage(l) {
  const t = T[l], v = t.vendre;
  const body = `<section class="sec-hero"><img src="/images/lara-garza-bureau.webp" alt=""><div class="wrap"><span class="eyebrow">${v.eyebrow}</span><h1>${v.h1}</h1><p>${v.p}</p><div class="sec-cta"><a class="btn gold" href="#formulaire">${v.cta}</a></div></div></section>
<section class="section"><div class="wrap split" style="align-items:start">
<div><span class="eyebrow">${v.why}</span><h2>${t.eng.eval[1]}</h2><ul class="checks">${v.items.map((i) => `<li>${i}</li>`).join('')}</ul></div>
<div class="contact-box" id="formulaire"><h3>${v.formH}</h3><p style="color:var(--muted)">${v.formP}</p>
${form('evaluation', l, people(t) + `<div class="full">${fld(v.address, 'adresse', 'text', true, 'street-address')}</div>` + sel(v.ptype, 'type_propriete', v.ptypes) + sel(v.when, 'echeance', v.whens) + msgArea(t))}</div>
</div></section>
${engagements(l)}`;
  return layout(l, 'vendre', PAGES.vendre, body);
}

function acheterPage(l) {
  const t = T[l], a = t.acheter;
  const body = `<section class="sec-hero"><img src="${SITE.img.griffintown}" alt=""><div class="wrap"><span class="eyebrow">${a.eyebrow}</span><h1>${a.h1}</h1><p>${a.p}</p><div class="sec-cta"><a class="btn gold" href="#formulaire">${a.cta}</a><a class="btn ghost" href="${href(l, PAGES.ventes)}">${t.hero.cta2}</a></div></div></section>
<section class="section"><div class="wrap"><ol class="steps" style="margin-top:0">${a.steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div></section>
<section class="section soft" id="formulaire"><div class="wrap split" style="align-items:start">
<div><span class="eyebrow">${a.eyebrow}</span><h2>${a.formH}</h2><p class="lead">${a.formP}</p></div>
<div class="contact-box" style="background:var(--white)">${form('guide-acheteur', l, people(t) + sel(a.budget, 'budget', a.budgets) + sel(t.contact.sector, 'secteur', SECTORS.map((s) => s.name).concat(t.contact.other)) + msgArea(t))}</div>
</div></section>`;
  return layout(l, 'acheter', PAGES.acheter, body);
}

function camionPage(l) {
  const t = T[l], c = t.camion;
  const body = `<section class="sec-hero"><img src="${SITE.img.camion}" alt=""><div class="wrap"><span class="eyebrow">${c.eyebrow}</span><h1>${c.h1}</h1><p>${c.p}</p><div class="sec-cta"><a class="btn gold" href="#formulaire">${c.cta}</a></div></div></section>
<section class="section"><div class="wrap"><div class="split"><div><span class="eyebrow">${c.how}</span><h2>${t.eng.camion[1]}</h2><ol class="steps" style="grid-template-columns:1fr;margin-top:24px">${c.steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div>
<div><img class="truck-photo" src="${SITE.img.camion}" alt="${t.eng.camion[1]} — CENTURY 21 Collection"></div></div>
<div class="conditions"><p>${c.cond}</p></div></div></section>
<section class="section soft" id="formulaire"><div class="wrap split" style="align-items:start"><div><span class="eyebrow">${c.eyebrow}</span><h2>${c.formH}</h2></div>
<div class="contact-box" style="background:var(--white)">${form('camion', l, people(t) + `<div class="full">${fld(c.date, 'date_demenagement', 'date', true)}</div>` + fld(c.from, 'ville_depart') + fld(c.to, 'ville_arrivee') + msgArea(t))}</div></div></section>`;
  return layout(l, 'camion', PAGES.camion, body);
}

function causePage(l) {
  const t = T[l], c = t.cause;
  const body = `<section class="sec-hero cause"><img src="${SITE.img.centreVille}" alt=""><div class="wrap"><span class="eyebrow">${c.eyebrow}</span><h1>${c.h1}</h1><p>${c.p}</p><div class="sec-cta"><a class="btn gold" href="#formulaire">${c.cta}</a><a class="btn ghost" href="https://www.hema-quebec.qc.ca/" target="_blank" rel="noopener">Héma-Québec</a></div></div></section>
<section class="section"><div class="wrap"><div class="tiles">${c.stats.map(([b, p]) => `<div class="tile"><div class="big">${b}</div><p>${p}</p></div>`).join('')}</div>
<p class="source">${c.source}</p>
<div style="margin-top:clamp(56px,7vw,96px)"><span class="eyebrow">${c.how}</span><h2>${c.h1}</h2><ol class="steps">${c.steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
<p style="margin-top:32px"><a class="link" href="https://www.hema-quebec.qc.ca/" target="_blank" rel="noopener">${c.hema}</a></p></div>
<div class="conditions"><h3>${c.next}</h3><p>${c.nextP}</p></div></div></section>
<section class="section soft" id="formulaire"><div class="wrap split" style="align-items:start"><div><span class="eyebrow">${c.eyebrow}</span><h2>${c.formH}</h2></div>
<div class="contact-box" style="background:var(--white)">${form('un-don-une-vie', l, people(t) + sel(c.role, 'participation', c.roles, true) + sel(t.contact.sector, 'secteur', SECTORS.map((s) => s.name).concat(t.contact.other), true) + msgArea(t))}</div></div></section>`;
  return layout(l, 'cause', PAGES.cause, body);
}

function contactPage(l) {
  const t = T[l];
  const body = `<section class="page-head" style="padding-bottom:0"><div class="wrap"><span class="eyebrow">${t.nav.contact}</span><h1>Lara Garza</h1><p class="lead">${t.title} · ${t.agency}</p></div></section>${contactSection(l)}`;
  return layout(l, 'contact', PAGES.contact, body);
}

function merciPage(l) {
  const m = T[l].merci;
  return layout(l, 'merci', PAGES.merci, `<section class="section center"><div class="wrap"><h1>${m.h1}</h1><p class="lead">${m.p}</p><a class="btn" href="${href(l)}">${m.back}</a></div></section>`);
}

function privacyPage(l) {
  const p = PRIVACY[l];
  const body = `<section class="page-head"><div class="wrap"><span class="eyebrow">Lara Garza · CENTURY 21 Collection</span><h1>${p.h1}</h1><p class="source" style="margin-top:8px">${p.updated}</p></div></section>
<section style="padding-bottom:clamp(64px,8vw,112px)"><div class="wrap"><div class="prose"><p class="lead">${p.intro}</p>
${p.sections.map(([h, ps]) => `<h2>${h}</h2>${ps.map((x) => `<p>${x}</p>`).join('')}`).join('')}
</div></div></section>`;
  return layout(l, 'privacy', PAGES.privacy, body, { meta: p.meta });
}

// ---------- Écriture ----------
const write = (path, html) => { const f = `${OUT}${path === '/' ? '' : path}/index.html`; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
for (const l of LANGS) {
  write(href(l), home(l));
  write(href(l, PAGES.ventes), listPage(l, 'ventes'));
  write(href(l, PAGES.locations), listPage(l, 'locations'));
  write(href(l, PAGES.vendre), vendrePage(l));
  write(href(l, PAGES.acheter), acheterPage(l));
  write(href(l, PAGES.camion), camionPage(l));
  write(href(l, PAGES.cause), causePage(l));
  write(href(l, PAGES.contact), contactPage(l));
  write(href(l, PAGES.merci), merciPage(l));
  write(href(l, PAGES.privacy), privacyPage(l));
  for (const x of listings) write(href(l, 'propriete/' + x.id), propertyPage(l, x));
}
// Formulaires détectés par Netlify : une copie statique de chaque formulaire
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemap.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`);
writeFileSync(`${OUT}/centris-status.json`, JSON.stringify({ ...status, builtAt: new Date().toISOString() }, null, 2));
console.log(`Site généré : ${sitemap.length} pages, ${listings.length} inscriptions (${status.source}).`);
