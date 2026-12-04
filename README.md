# laragarza.com

Site de Lara Garza (CENTURY 21 Collection). Générateur statique sans dépendance : `node build.mjs` → `dist/`.

- Inscriptions : API Centris (RESO/OData), clé dans la variable Netlify `CENTRIS_API_KEY` (jamais dans le code).
- Les inscriptions sont lues à la construction ⇒ `netlify/functions/rebuild.mjs` déclenche une reconstruction 2×/jour via `BUILD_HOOK_URL`.
- Inscriptions d'Élodie Girard-Desmarais exclues (`lib/centris.mjs`, `EXCLUDED_AGENTS`).
- Formulaires Netlify → lara.garza@century21.ca. Liens courts `/ID` → `/propriete/ID/` (edge function).
