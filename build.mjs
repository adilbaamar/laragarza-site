// Génère les pages fixes du site dans dist/ (node build.mjs). Aucune dépendance.
// Les pages qui dépendent des inscriptions (accueil, ventes, locations, fiches) sont rendues en direct par netlify/functions/site.mjs.
import { mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { LANGS } from './content.mjs';
import { SITE } from './content.mjs';
import { href, PAGES, vendrePage, acheterPage, camionPage, causePage, contactPage, merciPage, privacyPage, formsPage } from './lib/pages.mjs';

const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true });
cpSync('public', OUT, { recursive: true });

const write = (path, html) => { const f = `${OUT}${path === '/' ? '' : path}/index.html`; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
let n = 0;
for (const l of LANGS) {
  write(href(l, PAGES.vendre), vendrePage(l));
  write(href(l, PAGES.acheter), acheterPage(l));
  write(href(l, PAGES.camion), camionPage(l));
  write(href(l, PAGES.cause), causePage(l));
  write(href(l, PAGES.contact), contactPage(l));
  write(href(l, PAGES.merci), merciPage(l));
  write(href(l, PAGES.privacy), privacyPage(l));
  n += 7;
}
write('/formulaires', formsPage());
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /formulaires\nSitemap: ${SITE.url}/sitemap.xml\n`);
console.log(`Pages fixes générées : ${n}. Les inscriptions sont servies en direct.`);
