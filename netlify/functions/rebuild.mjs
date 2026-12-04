// Reconstruction automatique quotidienne : rafraîchit les inscriptions Centris (lues à la construction du site).
// Déclenche le « build hook » Netlify dont l'URL est dans la variable d'environnement BUILD_HOOK_URL.
export default async () => {
  const hook = process.env.BUILD_HOOK_URL;
  if (!hook) return new Response('BUILD_HOOK_URL manquant', { status: 500 });
  const res = await fetch(hook, { method: 'POST', body: '{}' });
  return new Response(`Reconstruction demandée : ${res.status}`, { status: res.ok ? 200 : 502 });
};
// Tous les jours à 6 h et 18 h UTC (1 h et 13 h heure de Montréal)
export const config = { schedule: '0 6,18 * * *' };
