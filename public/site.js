// Interactions du site (menu, apparitions, secteurs, filtres, formulaires Netlify)
(function () {
  var d = document;
  d.documentElement.classList.add('anim');

  // Menu
  var btn = d.querySelector('.menu-btn'), panel = d.getElementById('site-menu');
  if (btn && panel) {
    btn.addEventListener('click', function () {
      var open = panel.hasAttribute('hidden');
      if (open) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.querySelector('.burger').classList.toggle('x', open);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hasAttribute('hidden')) btn.click(); });
  }

  // En-tête compact au défilement
  var header = d.querySelector('.header');
  var onScroll = function () { if (header) header.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Apparition au défilement
  var sel = '.card,.contact-box,.gold-card,.c21-media,.section h2,.section .lead,.sector,.split>*,.stat,.steps>li,.tile,.eng-card';
  var els = d.querySelectorAll(sel);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });

  // Secteurs : description au clic (mobile)
  d.querySelectorAll('.sector').forEach(function (s) {
    s.addEventListener('click', function () { var o = s.classList.toggle('open'); s.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  });

  // Filtres des inscriptions
  var f = d.querySelector('[data-filters]');
  if (f) {
    var cards = d.querySelectorAll('[data-listing]'), empty = d.querySelector('[data-empty]');
    var apply = function () {
      var who = f.who ? f.who.value : '', q = (f.q.value || '').toLowerCase().trim(), type = f.type.value, ch = +f.ch.value || 0, max = +f.max.value || 0, n = 0;
      cards.forEach(function (c) {
        var ok = (!who || c.dataset.mine === who) && (!q || c.dataset.search.indexOf(q) > -1) && (!type || c.dataset.type === type) && (+c.dataset.ch >= ch) && (!max || +c.dataset.price <= max);
        c.hidden = !ok; if (ok) n++;
      });
      if (empty) empty.hidden = n > 0;
    };
    f.addEventListener('input', apply); f.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
  }

  // Photo d'annonce qui ne charge pas : on essaie la suivante, sinon une image neutre
  d.querySelectorAll('img[data-fallback]').forEach(function (img) {
    var fix = function () { if (img.dataset.tried) return; img.dataset.tried = '1'; img.src = img.dataset.fallback; };
    img.addEventListener('error', fix); if (img.complete && !img.naturalWidth && img.src) fix();
  });

  // Galerie de la fiche propriété
  d.querySelectorAll('[data-gal]').forEach(function (g) {
    var imgs = g.querySelectorAll('.pgal-main img'), th = g.querySelectorAll('.pgal-thumbs button'), cnt = g.querySelector('.pgal-count'), i = 0;
    var show = function (n) {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach(function (im, k) { im.classList.toggle('on', k === i); if (k === i) im.loading = 'eager'; });
      th.forEach(function (b, k) { b.classList.toggle('on', k === i); if (k === i) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
      if (cnt) cnt.textContent = (i + 1) + ' / ' + imgs.length;
    };
    var p = g.querySelector('.prev'), n = g.querySelector('.next');
    if (p) p.addEventListener('click', function () { show(i - 1); });
    if (n) n.addEventListener('click', function () { show(i + 1); });
    th.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });
    g.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    // retirer une photo brisée de la galerie
    imgs.forEach(function (im, k) { im.addEventListener('error', function () { im.remove(); if (th[k]) th[k].remove(); imgs = g.querySelectorAll('.pgal-main img'); th = g.querySelectorAll('.pgal-thumbs button'); show(0); }); });
  });

  // Formulaires Netlify (envoi sans quitter la page)
  d.querySelectorAll('form[data-netlify]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (form.site_web && form.site_web.value) { e.preventDefault(); return; }
      e.preventDefault();
      var b = form.querySelector('button[type=submit]'); if (b) b.disabled = true;
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() })
        .then(function (r) { if (!r.ok) throw r; form.parentNode.classList.add('sent'); })
        .catch(function () { form.submit(); });
    });
  });
})();

// Carrousel des avis Google
(function () {
  var tr = document.querySelector('.rv-track'); if (!tr) return;
  document.querySelectorAll('.rv-arrow').forEach(function (b) {
    b.addEventListener('click', function () { var c = tr.querySelector('.rv-card'); tr.scrollBy({ left: (+b.dataset.dir) * (c ? c.offsetWidth + 18 : 300) * 2, behavior: 'smooth' }); });
  });
  tr.querySelectorAll('.rv-more').forEach(function (b) {
    var lbl = b.textContent; b.addEventListener('click', function () { var o = b.parentNode.classList.toggle('open'); b.textContent = o ? '–' : lbl; });
  });
})();
