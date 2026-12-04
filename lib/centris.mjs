// Connecteur Centris (RESO Web API / OData) — même source que adilbaamar.com et century21collection.com.
//
//  - La clé est lue dans la variable d'environnement Netlify CENTRIS_API_KEY (secrète, jamais dans le code).
//  - Toutes les inscriptions actives de l'agence CENTRIS (ventes et locations) sont lues à la construction du site.
//  - Celles de Lara Garza sont repérées par le nom du courtier inscripteur et mises en avant.
//  - Si Centris ne répond pas, on se rabat sur le flux de adilbaamar.com, puis sur data/listings.json.
//
// Un petit rapport (sans aucune donnée secrète) est écrit dans dist/centris-status.json pour vérifier le branchement.

import LOCAL from '../data/listings.json' with { type: 'json' };

const ROOT = process.env.CENTRIS_API_URL || 'https://datadistributionqc.centris.ca/v1/odata';
const KEY = process.env.CENTRIS_API_KEY || '';
const ME = (process.env.LARA_AGENT_NAME || 'Lara Garza').toLowerCase();
export const status = { source: 'fichier local', count: 0, mine: 0, errors: [], sampleFields: [], withPhotos: 0, members: 0, memberFields: [] };
const MEMBERS = new Map();
// Courtiers dont les inscriptions ne doivent jamais paraître sur le site de Lara (comparaison sans accents ni majuscules)
const EXCLUDED_AGENTS = ['elodie girard']; // couvre Hélodie, Helodie, Élodie, Elodie Girard(-Desmarais)
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const isExcluded = (l) => EXCLUDED_AGENTS.some((n) => norm(l.agent).includes(n) || norm(l.coAgent).includes(n));
const MEDIA_KINDS = {};

const pick = (o, ...keys) => { for (const k of keys) { const v = o?.[k]; if (v !== undefined && v !== null && v !== '') return v; } return undefined; };
const num = (v) => { const n = Number(String(v ?? '').replace(/[^\d.]/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

function mapReso(r) {
  const id = String(pick(r, 'ListingId', 'ListingKey', 'ListingKeyNumeric') ?? '');
  if (!id) return null;
  const st = String(pick(r, 'StandardStatus', 'MlsStatus') ?? 'Active');
  if (!/active|actif|coming/i.test(st)) return null;
  const sub = String(pick(r, 'PropertySubType', 'PropertyType', 'StructureType') ?? '');
  const lease = num(pick(r, 'RentPrice', 'LeasePrice', 'MonthlyRent'));
  const rent = /lease|rent|locat/i.test(String(pick(r, 'PropertyType', 'TransactionType', 'ListingAgreement') ?? '')) || (lease > 0 && !num(r.ListPrice));
  const unit = pick(r, 'UnitNumber');
  const sn = pick(r, 'StreetNumberStart', 'StreetNumber'), se = pick(r, 'StreetNumberEnd');
  const street = [sn ? (se && se !== sn ? `${sn}-${se}` : sn) : '', pick(r, 'StreetShortName', 'StreetName')].filter(Boolean).join(' ');
  const address = street ? street + (unit ? `, app. ${unit}` : '') : String(pick(r, 'UnparsedAddress') ?? '').trim();
  const all = (pick(r, 'Media') || []).slice().sort((a, b) => (a.Order ?? 0) - (b.Order ?? 0));
  for (const m of all) { const u = String(m.MediaURL || ''); const k = `${m.MediaCategory ?? '-'}|${m.MediaType ?? '-'}|${u.split('/')[2] ?? '-'}`; MEDIA_KINDS[k] = (MEDIA_KINDS[k] || 0) + 1; }
  const isPhoto = (m) => {
    const u = String(m.MediaURL || m.MediaUrl || '');
    if (!/^https?:\/\//.test(u)) return false;
    if (/vimeo|youtu|matterport|visithome|kuula|iguide|tour|video/i.test(u)) return false;
    const cat = String(m.MediaCategory ?? m.MediaType ?? '');
    if (cat && /video|tour|virtual|document|pdf|floor|plan|link|url/i.test(cat)) return false;
    return /photo|image|jpe?g|png|webp/i.test(cat) || /centris|\.(jpe?g|png|webp)(\?|$)|media\.ashx/i.test(u);
  };
  const media = [...new Set(all.filter(isPhoto).map((m) => m.MediaURL || m.MediaUrl))];
  const tour = all.map((m) => String(m.MediaURL || '')).find((u) => /matterport|visithome|kuula|iguide|tour/i.test(u)) || '';
  const video = all.map((m) => String(m.MediaURL || '')).find((u) => /vimeo|youtu/i.test(u)) || '';
  const agent = String(pick(r, 'ListAgentFullName', 'ListAgentName') ?? MEMBERS.get(String(r.ListAgentKey)) ?? MEMBERS.get(String(r.ListAgentMlsId)) ?? '');
  const co = String(pick(r, 'CoListAgentFullName') ?? MEMBERS.get(String(r.CoListAgentKey)) ?? MEMBERS.get(String(r.CoListAgentMlsId)) ?? '');
  const fr = pick(r, 'PublicRemarks', 'PublicRemarksFr', 'Remarks') ?? '';
  const en = pick(r, 'PublicRemarksEn', 'PublicRemarksEnglish', 'SupplementalRemarks') ?? fr;
  return {
    id, status: rent ? 'location' : 'vente',
    type: /condo|apartment|appartement|copropri/i.test(sub) ? 'condo' : 'maison',
    price: rent ? (lease || num(r.ListPrice)) : num(r.ListPrice),
    address, city: String(pick(r, 'City', 'Municipality', 'Township') ?? ''), secteur: String(pick(r, 'NeighborhoodName', 'SubdivisionName') ?? ''),
    bedrooms: num(pick(r, 'BedroomsTotal', 'BedroomsAboveGrade')), bathrooms: num(pick(r, 'BathroomsFull', 'BathroomsTotalInteger')),
    powderRooms: num(pick(r, 'BathroomsHalf', 'BathroomsPartial')), area: num(pick(r, 'LivingArea', 'BuildingAreaTotal')) || null,
    photos: media, tour, video, description: { fr, en, es: en },
    agent, coAgent: co, office: String(pick(r, 'ListOfficeName') ?? ''),
    mine: (agent + ' ' + co).toLowerCase().includes(ME),
    date: String(pick(r, 'OnMarketTimestamp', 'OnMarketDate', 'ListingContractDate', 'ModificationTimestamp') ?? ''),
    sample: false,
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Centris ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
  return res.json();
}

async function loadMembers(raws) {
  const keys = [...new Set(raws.flatMap((r) => [r.ListAgentKey, r.CoListAgentKey]).filter((k) => k != null).map(String))];
  const keep = (m) => { if (!status.memberFields.length) status.memberFields = Object.keys(m); MEMBERS.set(String(m.MemberKey), String(m.MemberFullName ?? [m.MemberFirstName, m.MemberLastName].filter(Boolean).join(' ')).trim()); };
  // Par lots (une requête pour ~15 courtiers) pour rester rapide en direct ; repli clé par clé si le filtre groupé est refusé
  for (let i = 0; i < keys.length; i += 15) {
    const lot = keys.slice(i, i + 15);
    try {
      const d = await fetchJson(`${ROOT}/Member?$filter=${lot.map((k) => `MemberKey eq '${k}'`).join(' or ')}`);
      for (const m of d.value || []) keep(m);
    } catch (e) {
      status.errors.push('Member (lot): ' + String(e.message || e));
      for (const k of lot) {
        try { const m = ((await fetchJson(`${ROOT}/Member?$filter=MemberKey eq '${k}'`)).value || [])[0]; if (m) keep(m); } catch (e2) { status.errors.push('Member: ' + String(e2.message || e2)); }
        await new Promise((ok) => setTimeout(ok, 210));
      }
    }
    await new Promise((ok) => setTimeout(ok, 210));
  }
  status.members = MEMBERS.size;
}

async function fromCentris() {
  const tries = [`${ROOT}/Property?$expand=Media`, `${ROOT}/Property`];
  for (const first of tries) {
    try {
      const raws = []; let url = first;
      for (let p = 0; url && p < 60; p++) {
        const d = await fetchJson(url);
        const items = d.value ?? d.items ?? d.data ?? [];
        if (p === 0 && items[0]) { status.sampleFields = Object.keys(items[0]); status.sample = Object.fromEntries(Object.entries(items[0]).filter(([k, v]) => /Address|Street|Unit|City|Township|Region|Neighborhood|Postal|Price|Status|Type|Agent|Office|Remarks|Bed|Bath/i.test(k) && typeof v !== 'object').map(([k, v]) => [k, String(v).slice(0, 80)])); status.mediaType = typeof items[0].Media + (Array.isArray(items[0].Media) ? ':' + items[0].Media.length : ''); }
        raws.push(...items);
        url = d['@odata.nextLink'] || null;
        await new Promise((ok) => setTimeout(ok, 250)); // sous la limite de 5 requêtes/seconde
      }
      const active = raws.filter((r) => /active|coming/i.test(String(r.StandardStatus ?? 'Active')));
      await loadMembers(active);
      const out = active.map(mapReso).filter(Boolean);
      status.cities = [...new Set(out.map((l) => l.city))].slice(0, 40);
      // Photos absentes dans la réponse : on va chercher la ressource Media séparément pour chaque inscription
      if (out.length && !out.some((l) => l.photos.length)) await attachMedia(out);
      return out;
    } catch (e) { status.errors.push(String(e.message || e)); }
  }
  return [];
}

async function attachMedia(list) {
  for (const l of list) {
    try {
      const d = await fetchJson(`${ROOT}/Media?$filter=ResourceRecordKey eq '${l.id}'&$orderby=Order`);
      l.photos = (d.value || []).map((m) => m.MediaURL).filter(Boolean);
    } catch (e) { status.errors.push('Media: ' + String(e.message || e)); return; }
    await new Promise((ok) => setTimeout(ok, 220));
  }
}

// Flux public de adilbaamar.com (déjà normalisé) — secours si l'appel direct échoue
async function fromAdilFeed() {
  const out = [];
  for (const type of ['vente', 'location']) {
    try {
      const d = await (await fetch(`https://adilbaamar.netlify.app/api/inscriptions?type=${type}`)).json();
      for (const x of d.inscriptions || []) {
        out.push({
          id: String(x.id), status: x.type === 'location' ? 'location' : 'vente', type: /condo|appartement/i.test(x.titre || '') ? 'condo' : 'maison',
          price: num(x.prix), address: x.adresse || '', city: x.ville || '', secteur: x.quartier || '', bedrooms: num(x.chambres), bathrooms: num(x.salles_de_bain),
          powderRooms: 0, area: num(x.superficie_pi2) || null, photos: x.photos || [], description: { fr: x.description_fr || '', en: x.description_en || x.description_fr || '', es: x.description_en || '' },
          agent: x.courtier || '', coAgent: '', office: '', mine: String(x.courtier || '').toLowerCase().includes(ME), sample: false,
        });
      }
    } catch (e) { status.errors.push('Flux adilbaamar: ' + String(e.message || e)); }
  }
  return [...new Map(out.map((l) => [l.id, l])).values()];
}

export async function getListings() {
  let list = [];
  MEMBERS.clear(); status.errors = [];
  if (KEY) { list = await fromCentris(); if (list.length) status.source = 'API Centris'; }
  if (!list.length) { list = await fromAdilFeed(); if (list.length) status.source = 'flux adilbaamar.com'; }
  if (!list.length) list = LOCAL.map((l) => ({ ...l, mine: true, agent: 'Lara Garza', coAgent: '' }));
  const before = list.length; list = list.filter((l) => !isExcluded(l)); status.excluded = before - list.length;
  // Lara d'abord, puis les plus récentes / plus chères
  list.sort((a, b) => (b.mine - a.mine) || String(b.date || '').localeCompare(String(a.date || '')) || b.price - a.price);
  status.count = list.length; status.mine = list.filter((l) => l.mine).length;
  status.ventes = list.filter((l) => l.status === 'vente').length; status.locations = list.filter((l) => l.status === 'location').length;
  status.agents = [...new Set(list.map((l) => l.agent).filter(Boolean))]; status.withPhotos = list.filter((l) => l.photos.length).length; status.noPhoto = list.filter((l) => !l.photos.length).map((l) => l.id); status.mediaKinds = MEDIA_KINDS; status.noAgentKeys = list.filter((l) => !l.agent).length;
  return list;
}
