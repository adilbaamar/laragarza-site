// Liens courts vers les fiches Centris :
//   /23280793      -> /propriete/23280793/
//   /en/23280793   -> /en/propriete/23280793/   (idem pour /es/)
// Seuls les numéros de 6 à 10 chiffres sont visés. Redirection temporaire 302.
export default (request) => {
  const url = new URL(request.url);
  const m = url.pathname.match(/^\/(?:(en|es)\/)?(\d{6,10})\/?$/);
  if (!m) return;
  const [, lang, id] = m;
  url.pathname = `${lang ? `/${lang}` : ''}/propriete/${id}/`;
  return Response.redirect(url.toString(), 302);
};
export const config = { pattern: '^/(?:(?:en|es)/)?\\d{6,10}/?$' };
