/* LOKUP — pages publiques */
(function () {
'use strict';
const LK = window.LK, D = document, B = D.body;
const { html, raw, icon } = LK;
const P = {};

/* ---------- morceaux communs ---------- */
const title = s => html`${s.title} ${s.accent && html`<span class="ac">${s.accent}</span>`}`;
const buttons = list => (list || []).map(b => html`<a class="btn ${b.style === 'primary' && 'primary'}" href="${LK.href(b.href)}">${b.label}${icon('arrow')}</a>`);
const head = (s, o = {}) => html`<div class="sec-head" data-reveal="${o.dir || 'up'}"><div>${s.kicker && html`<p class="kicker">${s.kicker}</p>`}<h2>${title(s)}</h2>${s.text && html`<p>${s.text}</p>`}</div>${s.buttons && html`<div class="row">${buttons(s.buttons)}</div>`}</div>`;
const pic = (ref, alt = '') => { const r = LK.ref(ref); if (!r) return ''; return r.startsWith('idb:') ? html`<img data-idb="${r.slice(4)}" alt="${alt}">` : html`<img src="${LK.src(r)}" alt="${alt}">`; };
const loopVideo = (ref, poster) => { const r = LK.ref(ref); return html`<video muted loop playsinline ${!LK.reduced && raw('autoplay')} preload="metadata" ${poster && LK.src(poster) && raw(`poster="${LK.esc(LK.src(poster))}"`)} ${r.startsWith('idb:') ? raw(`data-idb="${LK.esc(r.slice(4))}"`) : raw(`src="${LK.esc(LK.src(r))}"`)}></video>`; };
const isDemo = ref => LK.ref(ref).startsWith('demo/');
const cityOptions = () => [['', 'Toutes les villes'], ...LK.db.cities.map(c => [c.id, c.name])];
const options = (list, cur) => list.map(([k, t]) => html`<option value="${k}" ${k === cur && raw('selected')}>${t}</option>`);
const views = id => Object.values(LK.db.stats[id] || {}).reduce((a, d) => a + (d.view || 0), 0);
const rank = s => (s.priority || 0) * 10 + LK.plan(s.plan).bonus + (s.coup ? 2 : 0) + (s.verified ? 1 : 0);
const newest = (a, b) => b.createdAt.localeCompare(a.createdAt);

/* Choix des commerces d'une section (automatique ou sélection de l'administration). */
LK.pickShops = sec => {
  const src = sec.source || { mode: 'auto', limit: 8, ids: [] }, pub = LK.published();
  let list;
  if (src.mode === 'manual') list = src.ids.map(id => pub.find(s => s.id === id)).filter(Boolean);
  else {
    list = pub.filter(s => !src.catId || s.catId === src.catId);
    const f = src.filter || (sec.type === 'premium' ? 'premium' : sec.type === 'new' ? 'new' : '');
    if (f === 'premium') list = list.filter(s => LK.plan(s.plan).premiumSections);
    if (f === 'coup') list = list.filter(s => s.coup);
    if (f === 'promo') list = list.filter(s => LK.shopPromos(s).length);
    list.sort(f === 'new' ? newest : (a, b) => rank(b) - rank(a) || newest(a, b));
  }
  return list.slice(0, src.limit || 8);
};

/* interactions de l'accueil */
LK.onMount = root => {
  root.querySelectorAll('[data-xp]').forEach(box => {
    const all = [...box.children], set = n => all.forEach((b, k) => { b.classList.toggle('on', k === n); b.setAttribute('aria-expanded', String(k === n)); });
    all.forEach((b, k) => b.addEventListener('click', () => set(k)));
    box.addEventListener('animationend', e => { if (e.animationName === 'lkfill') set((all.indexOf(e.target) + 1) % all.length); });
  });
  root.querySelectorAll('[data-vit]').forEach(v => v.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => {
    v.dataset.lvl = b.dataset.i; v.querySelector('p').textContent = b.dataset.tag;
    v.querySelectorAll('[data-i]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  })));
  root.querySelectorAll('.stage').forEach(st => {
    const t1 = st.querySelector('.t1'); let x = null;
    t1.addEventListener('pointerdown', e => { x = e.clientX; });
    t1.addEventListener('pointerup', e => { if (x == null) return; const dx = e.clientX - x, d = [...t1.querySelectorAll('.dots button')], i = d.findIndex(n => n.classList.contains('on')); x = null; if (Math.abs(dx) > 40 && d.length) d[(i + (dx < 0 ? 1 : d.length - 1)) % d.length].click(); });
    if (LK.reduced) return;
    st.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = st.getBoundingClientRect(); st.style.setProperty('--px', (e.clientX - r.left) / r.width - .5); st.style.setProperty('--py', (e.clientY - r.top) / r.height - .5); });
    st.addEventListener('pointerleave', () => { st.style.removeProperty('--px'); st.style.removeProperty('--py'); });
  });
};

/* ---------- accueil ---------- */
const scatterPos = [[-60, -40, -9], [70, -58, 7], [-34, 46, 5], [54, 34, -11], [-80, 8, 12], [88, 2, -6], [6, 66, 8]];
const S = {
  hero(s) {
    const imgs = (s.images || []).length ? s.images : ['demo/ville-1.jpg'];
    const n = s.title.split(' ').length, shops = LK.published().length, vids = LK.videos().length;
    const openNow = LK.published().filter(x => LK.openState(x).open).length;
    return html`<section class="hero"><div class="wrap hero-grid">
      <div>
        ${s.showLogo !== false && html`<div class="hero-brand"><img src="${LK.root}assets/brand/lokup-full.webp" alt="LOKUP : retrouvez, découvrez, contactez" width="1100" height="458"></div>`}
        <p class="kicker" data-reveal="left">${s.kicker}</p>
        <h1>${LK.words(s.title)} ${s.accent && LK.words(s.accent, n, 'ac')}</h1>
        <p class="lead" data-reveal="up">${s.text}</p>
        <form class="search" data-form="home-search" role="search" data-reveal="up">
          <label>${icon('search')}<span class="hide">Recherche</span><input name="q" placeholder="Pizza, coiffeur, pain…" aria-label="Que cherchez-vous ?" autocomplete="off"></label>
          <label>${icon('pin')}<select name="city" aria-label="Ville">${options(cityOptions(), '')}</select></label>
          <button class="btn primary" type="submit">Chercher</button>
        </form>
        <div class="row" data-reveal="up">${buttons(s.buttons)}</div>
      </div>
      <div class="stage">
        <div class="tile t1" data-slides><div class="media slides">${imgs.map(r => pic(r))}${isDemo(imgs[0]) && html`<span class="badge demo" style="left:10px;top:10px;bottom:auto">Photo démo</span>`}</div>
          <div class="dots">${imgs.map((_, i) => html`<button type="button" aria-label="Image ${i + 1}"></button>`)}</div></div>
        <div class="tile t2"><div class="media">${s.video ? loopVideo(s.video) : pic(imgs[1] || imgs[0])}</div></div>
        <div class="tile t3" data-slides><div class="media slides">${[...imgs.slice(2), ...imgs.slice(0, 2)].map(r => pic(r))}</div></div>
        <div class="floater" style="right:0;top:52%"><span class="status open"><i></i></span><span>${openNow ? html`<strong>${openNow}</strong> ouvert${openNow > 1 && 's'} maintenant` : 'Horaires d’ouverture'}</span></div>
        <div class="floater" style="left:2%;bottom:6%;animation-delay:-3s">${icon('store')}<span><strong>${shops}</strong> commerces · <strong>${vids}</strong> vidéos <span class="mut">(démo)</span></span></div>
      </div>
      <nav class="enseignes" aria-label="Métiers">${LK.categories().map(c => html`<a href="${LK.catUrl(c)}">${c.name}</a>`)}</nav>
    </div></section>`;
  },
  problem(s) {
    return html`<section class="sec"><div class="wrap split2">${head(s, { dir: 'left' })}
      <div class="scatter">${(s.items || []).map(([t], i) => { const [x, y, r] = scatterPos[i % scatterPos.length]; return html`<span style="--x:${x}px;--y:${y}px;--rt:${r}deg;--i:${i}">${t}</span>`; })}</div></div></section>`;
  },
  solution(s) {
    const items = s.items || [], ic = ['store', 'search', 'map', 'phone', 'tag', 'heart'];
    return html`<section class="sec band"><div class="wrap">${head(s)}<div class="bento">${items.map(([t, d], i) => html`<div data-reveal="${i ? 'zoom' : 'left'}">${i === 0 && s.images && LK.img(s.images[0], '', { badge: false })}${icon(ic[i % 6])}<h3>${t}</h3><p class="mut small">${d}</p></div>`)}</div></div></section>`;
  },
  categories(s) {
    let list = LK.categories();
    if (s.source && s.source.mode === 'manual') list = s.source.ids.map(id => list.find(c => c.id === id)).filter(Boolean);
    return html`<section class="sec"><div class="wrap">${head(s)}${LK.carousel(list.slice(0, (s.source && s.source.limit) || 20).map(c => LK.catCard(c, { reveal: 'right' })), { cls: 'cats', label: s.kicker })}</div></section>`;
  },
  shops(s) {
    const list = LK.pickShops(s); if (!list.length) return '';
    return html`<section class="sec"><div class="wrap">${head(s)}${LK.carousel(list.map(x => LK.card(x, { reveal: 'up' })), { label: s.kicker, auto: true })}</div></section>`;
  },
  videos(s) {
    let list = LK.videos().filter(v => (v.placements || []).includes('home'));
    if (s.source && s.source.mode === 'manual') list = s.source.ids.map(id => LK.videos().find(v => v.id === id)).filter(Boolean);
    else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    if (!list.length) return '';
    return html`<section class="sec band"><div class="wrap">${head(s)}${LK.carousel(list.slice(0, (s.source && s.source.limit) || 8).map(v => LK.videoCard(v, 'home', { reveal: 'zoom' })), { cls: 'vids', label: 'Vidéos' })}</div></section>`;
  },
  premium(s) {
    const list = LK.pickShops(s); if (!list.length) return '';
    return html`<section class="sec premium-zone"><div class="wrap">${head(s)}${LK.carousel(list.map(x => LK.card(x, { big: true, reveal: 'zoom' })), { cls: 'wide', label: s.kicker, auto: true })}</div></section>`;
  },
  new(s) {
    const list = LK.pickShops(s); if (!list.length) return '';
    return html`<section class="sec"><div class="wrap">${head(s)}<div class="results l">${list.map((x, i) => LK.rowCard(x, { reveal: i % 2 ? 'right' : 'left' }))}</div></div></section>`;
  },
  promos(s) {
    const src = s.source || {}, from = src.mode === 'manual' ? LK.published().filter(x => (src.ids || []).includes(x.id)) : LK.published();
    const list = from.flatMap(x => LK.shopPromos(x).map(p => [p, x])).slice(0, (s.source && s.source.limit) || 8);
    if (!list.length) return '';
    return html`<section class="sec"><div class="wrap">${head(s)}${LK.carousel(list.map(([p, x]) => html`<a class="promo" href="${LK.shopUrl(x)}"><div class="row">${LK.logo(x, 'sm')}<span class="badge">${x.name}${x.demo && ' · démo'}</span></div><h3>${p.title}</h3><p class="small">${p.desc}</p></a>`), { cls: 'wide', label: 'Promotions', auto: true })}</div></section>`;
  },
  steps(s) {
    const im = (s.images || []).length ? s.images : ['demo/ville-3.jpg', 'demo/coiffeur-2.jpg', 'demo/resto-2.jpg'], ic = ['search', 'store', 'phone'];
    return html`<section class="sec"><div class="wrap">${head(s)}<div class="xp" data-xp>${(s.items || []).map(([t, d], i) => html`<button type="button" class="${!i && 'on'}" aria-expanded="${String(!i)}">${LK.img(im[i % im.length], '', { badge: false })}<span class="xp-t">${icon(ic[i % 3])}<strong>${t}</strong><span>${d}</span></span></button>`)}</div></div></section>`;
  },
  partner(s) {
    const plans = LK.db.plans, last = plans.length - 1;
    return html`<section class="sec band"><div class="wrap split2">${head(s, { dir: 'left' })}<div class="vit" data-vit data-lvl="${last}" data-reveal="up">
      <div class="awning" aria-hidden="true"></div><div class="pane">${LK.img((s.images || [])[0] || 'demo/boulang2-1.jpg', '')}</div>
      <div class="vit-tabs">${plans.map((p, i) => html`<button type="button" data-i="${i}" data-tag="${p.tagline}" aria-pressed="${String(i === last)}">${p.name}</button>`)}</div>
      <p class="mut small" aria-live="polite">${(plans[last] || {}).tagline}</p>
      <a class="btn" href="${LK.url('partenaire#formules')}">Comparer les formules${icon('arrow')}</a></div></div></section>`;
  },
  cta(s) {
    return html`<section class="sec"><div class="wrap"><div class="cta-band" data-reveal="zoom">${s.images && s.images[0] && LK.img(s.images[0], '', { badge: false })}${s.kicker && html`<p class="kicker" style="justify-content:center">${s.kicker}</p>`}<h2>${title(s)}</h2>${s.text && html`<p class="lead" style="margin-inline:auto">${s.text}</p>`}<div class="row" style="justify-content:center;margin-top:24px">${buttons(s.buttons)}</div></div></div></section>`;
  },

  /* --- sections des pages À propos et Partenaire --- */
  banner(s) {
    const img = s.images && s.images[0];
    return html`<section class="banner"><div class="media" data-parallax=".25">${s.video ? loopVideo(s.video, img) : img && pic(img)}</div><div class="wrap">
      <p class="kicker">${s.kicker}</p><h1>${LK.words(s.title)} ${s.accent && LK.words(s.accent, s.title.split(' ').length, 'ac')}</h1>${s.text && html`<p class="lead">${s.text}</p>`}
      ${s.buttons && html`<div class="row" style="margin-top:22px">${buttons(s.buttons)}</div>`}
      ${(s.video ? isDemo(s.video) : img && isDemo(img)) && html`<p style="margin-top:14px"><span class="badge demo">Visuel de démonstration</span></p>`}</div></section>`;
  },
  text(s, i) {
    const flip = i % 2 === 0;
    return html`<section class="sec"><div class="wrap split2">
      <div data-reveal="${flip ? 'left' : 'right'}" style="${flip ? '' : 'order:1'}"><p class="kicker">${s.kicker}</p><h2>${title(s)}</h2><p class="lead">${s.text}</p></div>
      ${s.images && s.images[0] && LK.img(s.images[0], s.title, { attrs: 'data-reveal="blur" style="aspect-ratio:4/3;border-radius:var(--rl)"' })}</div></section>`;
  },
  cards(s) {
    const ic = ['spark', 'pin', 'store', 'chart'], n = (s.items || []).length;
    return html`<section class="sec"><div class="wrap">${head(s)}<div class="grid" style="${n === 3 ? 'grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))' : ''}">${(s.items || []).map(([t, d], i) => html`<div class="panel" data-reveal="up">${icon(ic[i % 4])}<h3 style="margin:14px 0 6px">${t}</h3><p class="mut">${d}</p></div>`)}</div></div></section>`;
  },
  gallery(s) {
    return html`<section class="sec band"><div class="wrap">${head(s)}<div class="gal" data-gallery>${(s.images || []).map(r => html`<button type="button" data-act="zoom" data-ref="${r}" data-reveal="zoom" aria-label="Agrandir la photo">${LK.img(r, '', { badge: false })}</button>`)}</div>
      ${s.video && html`<div class="media" data-reveal="up" style="margin:14px auto 0;max-width:340px;aspect-ratio:9/16;border-radius:var(--rl)">${loopVideo(s.video)}${isDemo(s.video) && html`<span class="badge demo">Vidéo démo</span>`}</div>`}
      <p class="mut small center" style="margin-top:12px">Visuels de démonstration, remplaçables dans l’administration.</p></div></section>`;
  },
  plans(s) {
    const q = v => v ? String(v) : '—';
    const rows = [['Photos', p => p.photos], ['Vidéos', p => q(p.videos)], ['Promotions en ligne', p => q(p.promos)], ['Personnalisation de la fiche', p => p.custom ? 'Oui' : '—'], ['Menu illustré', p => p.custom ? 'Oui' : '—'], ['Sections de découverte', p => p.discovery ? 'Oui' : '—'], ['Section Premium de l’accueil', p => p.premiumSections ? 'Oui' : '—'], ['Emplacements « Sponsorisé »', p => p.sponsored ? 'Oui' : '—'], ['Statistiques', p => ({ basic: 'Essentielles', detailed: 'Détaillées', advanced: 'Avancées' })[p.stats]]];
    return html`<section class="sec" id="formules"><div class="wrap">${head(s)}
      <div class="plans">${LK.db.plans.map((p, i) => html`<article class="plan ${p.id}" data-reveal="${['left', 'up', 'right'][i]}">
        <div class="between"><h3 style="font-size:1.5rem">${p.name}</h3>${p.id === 'premium' && html`<span class="badge premium">Visibilité maximale</span>`}</div>
        <p class="mut">${p.tagline}</p><p class="price">${p.price}</p>
        <ul>${p.perks.map(x => html`<li>${icon('check')}<span>${x}</span></li>`)}</ul>
        <p class="mut small">${p.duration}. ${p.conditions}</p>
        <a class="btn ${p.id === 'premium' && 'primary'}" href="#demande" data-act="choose-plan" data-plan="${p.id}" style="margin-top:auto">Choisir ${p.name}</a></article>`)}</div>
      <div class="tblw" style="margin-top:28px" data-reveal="up"><table><thead><tr><th scope="col">Comparer</th>${LK.db.plans.map(p => html`<th scope="col">${p.name}</th>`)}</tr></thead>
        <tbody>${rows.map(([l, f]) => html`<tr><th scope="row">${l}</th>${LK.db.plans.map(p => html`<td>${f(p)}</td>`)}</tr>`)}</tbody></table></div></div></section>`;
  },
  examples(s) {
    const list = LK.pickShops(s);
    return html`<section class="sec band"><div class="wrap">${head(s)}<div class="grid">${list.map(x => html`<div class="stack" data-reveal="up"><p class="kicker" style="margin:0">Formule ${LK.plan(x.plan).name}</p>${LK.card(x)}</div>`)}</div></div></section>`;
  },
  preview(s) {
    return html`<section class="sec" id="apercu"><div class="wrap split2">
      <div>${head(s)}<form class="stack" data-preview-form>
        ${LK.field('Nom de votre commerce', 'name', { placeholder: 'Ex. Le Comptoir' })}
        ${LK.field('Métier', 'cat', { type: 'select', options: LK.categories().map(c => [c.id, c.single]) })}
        ${LK.field('Ville', 'city', { placeholder: 'Ex. Grenoble' })}
        <label class="drop">${icon('upload')}<strong>Ajouter une photo</strong><span class="mut small">Elle ne quitte pas votre appareil.</span><input type="file" accept="image/*" name="photo" class="hide"></label>
      </form></div>
      <div style="max-width:340px;width:100%;margin-inline:auto" data-reveal="zoom"><article class="shop is-premium">
        <div class="media" data-pv="img"></div><div class="tags"><span class="badge demo">Aperçu non publié</span></div>
        <div class="body"><div class="logo" data-pv="logo">LK</div><h3 data-pv="name">Votre commerce</h3><p class="mut small" data-pv="meta">Restaurant · Votre ville</p><div class="between"><span class="status open"><i></i>Ouvert</span><span class="btn sm">Voir ${icon('arrow')}</span></div></div>
      </article></div></div></section>`;
  },
  cities(s) {
    return html`<section class="sec"><div class="wrap">${head(s)}<div class="citygrid">${LK.db.cities.map(c => html`<a class="citytile" data-reveal="up" href="${LK.url('decouvrir', { city: c.id, sort: 'distance' })}">${LK.img(c.image, c.name)}<strong>${c.name}</strong></a>`)}</div></div></section>`;
  },
  nearby(s) {
    return html`<section class="sec"><div class="wrap">${head(s)}<div class="near" data-near data-limit="${(s.source && s.source.limit) || 4}"><div class="row"><button type="button" class="btn primary" data-near-go>${icon('pin')} Voir les commerces près de moi</button><a class="btn" href="${LK.url('villes')}">Choisir une ville</a></div><p class="mut small" data-near-msg aria-live="polite">Votre position sert à calculer les distances.</p><div class="grid" data-near-list></div></div></div></section>`;
  },
  faq(s) {
    return html`<section class="sec"><div class="wrap" style="max-width:820px">${head(s)}<div class="faq">${(s.items || []).map(([q, a]) => html`<details data-reveal="up"><summary>${q}</summary><p class="mut">${a}</p></details>`)}</div></div></section>`;
  },
  leadform(s) {
    return html`<section class="sec premium-zone" id="demande"><div class="wrap" style="max-width:760px">${head(s)}
      <form class="panel form-grid" data-form="lead" data-reveal="up">
        ${LK.field('Nom du commerce', 'name', { required: true })}
        ${LK.field('Votre nom', 'contact', { required: true, attrs: 'autocomplete="name"' })}
        ${LK.field('E-mail', 'email', { type: 'email', required: true, attrs: 'autocomplete="email"' })}
        ${LK.field('Téléphone', 'phone', { type: 'tel', required: true, attrs: 'autocomplete="tel"' })}
        ${LK.field('Ville', 'city', { required: true })}
        ${LK.field('Métier', 'cat', { type: 'select', options: LK.categories().map(c => [c.id, c.single]) })}
        ${LK.field('Formule envisagée', 'plan', { type: 'select', full: true, value: LK.params.get('formule') || '', options: [['', 'Je ne sais pas encore'], ...LK.db.plans.map(p => [p.id, p.name])] })}
        ${LK.field('Message', 'message', { type: 'textarea', full: true })}
        ${LK.check(html`J’accepte que ces informations servent à me recontacter (<a href="${LK.url('confidentialite')}" style="text-decoration:underline">confidentialité</a>).`, 'consent', false, { required: true, full: true })}
        <button class="btn primary full" type="submit">Envoyer ma demande</button>
      </form></div></section>`;
  }
};
document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-near-go]'); if (!btn) return;
  const box = btn.closest('[data-near]'), msg = box.querySelector('[data-near-msg]');
  btn.disabled = true; msg.textContent = 'Recherche de votre position…';
  try {
    const pos = await LK.locate();
    const list = LK.published().filter(x => x.lat && x.lng).map(x => [LK.dist(pos, x), x]).sort((m, n) => m[0] - n[0]).slice(0, +box.dataset.limit);
    const grid = box.querySelector('[data-near-list]');
    grid.innerHTML = String(html`${list.map(([d, x]) => LK.card(x, { dist: d }))}`);
    if (LK.hydrate) LK.hydrate(grid);
    msg.textContent = !list.length ? 'Aucun commerce localisé pour le moment.' : list[0][0] > 50 ? 'Aucun commerce à moins de 50 km. Voici les plus proches.' : '';
    btn.hidden = true;
  } catch (err) { msg.textContent = err.message; btn.disabled = false; }
});
const appBloc = () => html`<section class="sec demo"><div class="wrap">
  <div><p class="kicker">Comment marche LOKUP</p><h2>Pas de nom, pas d’adresse ? <span class="ac">Donnez un indice.</span></h2>
    <p class="lead">LOKUP aide à retrouver les commerces et les pros introuvables sur Google ou sans adresse fixe : food trucks, vendeurs, artisans, indépendants.</p>
    <ol><li><b>Écrivez vos idées</b>Un produit, une couleur, un lieu, un jour.</li><li><b>LOKUP recoupe vos indices</b>Les fiches les plus proches passent devant.</li><li><b>Reprenez contact</b>Par les moyens indiqués sur la fiche, même sans boutique.</li></ol>
    <div class="demo-cta"><a class="btn primary" href="${LK.url('retrouver')}">Retrouver un commerce</a>
    <button type="button" class="btn" data-act="soon" data-title="Installer LOKUP" data-msg="Sur iPhone : touchez Partager, puis « Sur l’écran d’accueil ». Sur Android : ouvrez le menu du navigateur, puis « Ajouter à l’écran d’accueil ».">Installer</button></div></div>
  <div class="scr" aria-hidden="true"><small>Exemple</small>
    <div class="scr-q">${icon('search')}<span>camion vert, crêpes, jeudi</span></div>
    <div class="scr-k"><s>camion vert</s><s>crêpes</s><s>jeudi</s></div>
    <div class="scr-r">${[['Crêpes Nomades', 'Correspond très bien'], ['Le Camion Gourmand', 'Correspond en partie'], ['Douceurs Maison', 'Correspond un peu']].map(([n, i]) => html`<p><i>${n[0]}</i><b>${n}</b><em>${i}</em></p>`)}</div>
    <div class="scr-f"><b>Crêpes Nomades</b><em>Sans adresse fixe · Le jeudi dès 18h</em><div><s>${icon('phone')}Appeler</s><s>Instagram<u></u></s></div></div>
  </div></div></section>`;
const packsBloc = () => html`<section class="sec packs"><div class="wrap"><p class="kicker">Commerçants</p><h2>Trois packs <span class="ac">pour être vu.</span></h2>
  <p class="lead">Boutique ou pas, mettez votre activité en valeur et laissez vos clients vous retrouver.</p>
  <div class="packs-g">${LK.db.plans.map(p => html`<article class="pk pk-${p.id}"><h3>${p.name}</h3><strong>${p.tagline}</strong><ul>${p.perks.map(x => html`<li>${icon('check')}${x}</li>`)}</ul><a class="btn ${p.id === 'premium' && 'primary'}" href="${LK.url('partenaire')}">Choisir ${p.name}</a></article>`)}</div></div></section>`;
const sections = page => LK.cms(page).filter(s => s.visible).map((s, i) => S[s.type] ? S[s.type](s, i) : '');
P.home = main => {
  const blocs = sections('home'); blocs.splice(1, 0, appBloc()); blocs.push(packsBloc());
  main.innerHTML = String(html`${blocs}`);
  /* La barre de recherche écrit des exemples de métiers. */
  const q = main.querySelector('.search input[name=q]');
  if (q && !LK.reduced) { const mots = ['food truck rouge près du lac', 'vendeur de miel au marché', 'coiffeuse à domicile', 'pizza au feu de bois le jeudi']; let i = 0, n = 0, d = 1;
    setInterval(() => { if (document.hidden || document.activeElement === q || q.value || q.getBoundingClientRect().bottom < 0) return; const m = mots[i % mots.length]; n += d; q.placeholder = m.slice(0, Math.max(n, 0)) || ' '; if (n > m.length + 14) d = -1; if (n <= 0) { d = 1; i++; } }, 90); }
  /* Un seul H1 : si l'en-tête est masqué dans le CMS, on en garde un invisible. */
  if (!main.querySelector('h1')) main.insertAdjacentHTML('afterbegin', '<h1 class="hide">LOKUP — les commerces près de chez vous</h1>');
};
P.about = main => { main.innerHTML = String(html`${sections('about')}`); };
P.partner = main => {
  main.innerHTML = String(html`${sections('partner')}`);
  const f = main.querySelector('[data-preview-form]'); if (!f) return;
  const pv = k => main.querySelector(`[data-pv=${k}]`);
  let url = '';
  const draw = () => {
    const name = f.elements.name.value.trim() || 'Votre commerce';
    pv('name').textContent = name; pv('logo').textContent = LK.initials(name);
    pv('meta').textContent = LK.cat(f.elements.cat.value).single + ' · ' + (f.elements.city.value.trim() || 'Votre ville');
  };
  f.addEventListener('input', draw);
  f.addEventListener('submit', e => e.preventDefault());
  f.elements.photo.addEventListener('change', e => {
    const file = e.target.files[0]; if (!file || !/^image\//.test(file.type)) return;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file);
    const img = new Image(); img.alt = 'Votre photo'; img.onerror = () => LK.toast('Image illisible : essayez en JPEG ou PNG.', true); img.src = url;
    pv('img').replaceChildren(img);
  });
};

/* ---------- carte (tuiles OpenStreetMap, quadrillage si indisponibles) ---------- */
LK.map = (el, shops, o = {}) => {
  el.innerHTML = String(html`<div class="tiles"></div><div class="pins"></div>
    <div class="map-ui"><button type="button" class="btn icon sm" data-z="1" aria-label="Zoomer">${icon('plus')}</button><button type="button" class="btn icon sm" data-z="-1" aria-label="Dézoomer">−</button><button type="button" class="btn icon sm" data-z="0" aria-label="Recentrer">${icon('locate')}</button></div>
    <a class="map-att" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`);
  const tiles = el.querySelector('.tiles'), pins = el.querySelector('.pins'), cache = new Map();
  let z = 13, c = { lat: 45.19, lng: 5.72 };
  const proj = (p, zz) => { const s = 256 * 2 ** zz, r = p.lat * Math.PI / 180; return [(p.lng + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s]; };
  const unproj = (x, y, zz) => { const s = 256 * 2 ** zz, n = Math.PI - 2 * Math.PI * y / s; return { lat: 180 / Math.PI * Math.atan(Math.sinh(n)), lng: x / s * 360 - 180 }; };
  const nodes = shops.map((s, i) => {
    const b = D.createElement('button'); b.type = 'button'; b.className = 'pin ' + (s.plan === 'premium' ? 'premium' : '');
    b.style.setProperty('--i', i); b.innerHTML = String(icon(LK.cat(s.catId).icon)); b.setAttribute('aria-label', s.name);
    b.addEventListener('click', () => {
      const old = el.querySelector('.map-card'); if (old) old.remove();
      if (o.static) return;
      const card = D.createElement('div'); card.className = 'map-card'; card.innerHTML = String(LK.rowCard(s));
      const x = D.createElement('button'); x.type = 'button'; x.className = 'btn icon sm'; x.innerHTML = String(icon('x')); x.setAttribute('aria-label', 'Fermer');
      x.style.cssText = 'position:absolute;right:-4px;top:-18px;z-index:3;background:var(--surface2)'; x.onclick = () => card.remove();
      card.append(x); el.append(card); LK.hydrate(card);
    });
    pins.append(b); return b;
  });
  const draw = () => {
    const w = el.clientWidth, h = el.clientHeight; if (!w) return;
    const [cx, cy] = proj(c, z), left = cx - w / 2, top = cy - h / 2, keep = new Set();
    for (let x = Math.floor(left / 256); x <= Math.floor((left + w) / 256); x++) for (let y = Math.floor(top / 256); y <= Math.floor((top + h) / 256); y++) {
      if (y < 0 || y >= 2 ** z) continue;
      const k = z + '/' + x + '/' + y; keep.add(k);
      let img = cache.get(k);
      if (!img) { img = new Image(); img.alt = ''; img.draggable = false; img.onerror = () => { img.style.display = 'none'; }; img.src = `https://tile.openstreetmap.org/${z}/${((x % 2 ** z) + 2 ** z) % 2 ** z}/${y}.png`; cache.set(k, img); tiles.append(img); }
      img.style.left = Math.round(x * 256 - left) + 'px'; img.style.top = Math.round(y * 256 - top) + 'px';
    }
    cache.forEach((img, k) => { if (!keep.has(k)) { img.remove(); cache.delete(k); } });
    shops.forEach((s, i) => { const [x, y] = proj(s, z); nodes[i].style.left = x - left + 'px'; nodes[i].style.top = y - top + 'px'; });
  };
  const fit = () => {
    if (!shops.length) { c = o.center || c; z = 12; return draw(); }
    const lats = shops.map(s => s.lat), lngs = shops.map(s => s.lng);
    const a = { lat: Math.max(...lats), lng: Math.min(...lngs) }, b = { lat: Math.min(...lats), lng: Math.max(...lngs) };
    for (z = o.zoom || 15; z > 4; z--) { const p = proj(a, z), q = proj(b, z); if (q[0] - p[0] < el.clientWidth - 90 && q[1] - p[1] < el.clientHeight - 130) break; }
    const p = proj(a, z), q = proj(b, z); c = unproj((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 16, z); draw();
  };
  const zoom = d => { z = Math.max(5, Math.min(18, z + d)); draw(); };
  el.querySelector('.map-ui').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const d = +b.dataset.z; if (d) zoom(d); else fit(); });
  const pts = new Map(); let pinch = 0;
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a,.map-card') || (o.static && e.pointerType !== 'mouse')) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    const prev = pts.get(e.pointerId); if (!prev) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (!pinch) pinch = d; else if (d > pinch * 1.4) { zoom(1); pinch = d; } else if (d < pinch * .7) { zoom(-1); pinch = d; }
      return;
    }
    const [cx, cy] = proj(c, z); c = unproj(cx - (e.clientX - prev[0]), cy - (e.clientY - prev[1]), z); draw();
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  if (window.ResizeObserver) new ResizeObserver(draw).observe(el);
  fit();
};

/* ---------- découvrir ---------- */
const haystack = s => LK.norm([s.name, LK.cat(s.catId).name, LK.cat(s.catId).single, LK.city(s.city).name, s.zip, s.hood, s.address, s.short, s.description, (s.tags || []).join(' '),
  (s.menu || []).map(m => m.section + ' ' + m.items.map(i => i.name + ' ' + i.desc).join(' ')).join(' '), (s.products || []).map(p => p.name).join(' '), Object.values(s.socials || {}).join(' ')].join(' '));
function relevance(s, q) {
  const words = LK.norm(q).split(/[\s@]+/).filter(Boolean); if (!words.length) return 0;
  const hay = haystack(s), name = LK.norm(s.name), cat = LK.norm(LK.cat(s.catId).name + ' ' + LK.cat(s.catId).single);
  let score = 0;
  for (const w of words) {
    const stem = w.length > 4 ? w.replace(/[sx]$/, '') : w;
    if (!hay.includes(stem)) return -1;
    score += name.startsWith(stem) ? 10 : name.includes(stem) ? 7 : cat.includes(stem) ? 5 : 1;
  }
  return score;
}
/* Classement : les filtres s'appliquent d'abord, puis au plus N emplacements « Sponsorisé ». */
LK.search = (f, origin) => {
  const need = LK.db.needs.find(n => n.id === f.need);
  let list = LK.published().map(s => ({ s, rel: relevance(s, f.q), dist: origin ? LK.dist(origin, s) : null })).filter(({ s, rel, dist }) =>
    rel >= 0 && (!f.cat || s.catId === f.cat) && (!need || need.cats.includes(s.catId)) && (!f.city || s.city === f.city) && (!f.zip || s.zip.startsWith(f.zip)) &&
    (!f.open || LK.openState(s).open) && (!f.verified || s.verified) && (!f.promo || LK.shopPromos(s).length) && (!f.dist || dist == null || dist <= +f.dist));
  const sort = f.sort || 'reco';
  const score = x => x.rel * 2 + rank(x.s) + (LK.photos(x.s).length >= 3 ? 1 : 0) - (x.dist != null ? Math.min(x.dist, 30) * .3 : 0);
  list.sort(sort === 'distance' ? (a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9) : sort === 'az' ? (a, b) => a.s.name.localeCompare(b.s.name, 'fr') : sort === 'new' ? (a, b) => newest(a.s, b.s) : (a, b) => score(b) - score(a) || a.s.name.localeCompare(b.s.name, 'fr'));
  if (sort === 'reco') {
    const pool = list.filter(x => LK.plan(x.s.plan).sponsored), n = Math.min(LK.db.settings.sponsoredSlots, pool.length);
    if (n && list.length > 1) {
      const day = Math.floor(Date.now() / 864e5), top = Array.from({ length: n }, (_, i) => pool[(day + i) % pool.length]);
      top.forEach(x => { x.sponsored = true; });
      list = [...top, ...list.filter(x => !top.includes(x))];
    }
  }
  return list;
};
P.discover = main => {
  const keys = ['q', 'cat', 'city', 'zip', 'need', 'open', 'verified', 'promo', 'dist', 'sort', 'view'];
  const f = Object.fromEntries(keys.map(k => [k, LK.params.get(k) || '']));
  let view = ['grid', 'list', 'map'].includes(f.view) ? f.view : 'grid', me = null;
  const lat = parseFloat(LK.params.get('lat')), lng = parseFloat(LK.params.get('lng'));
  if (isFinite(lat) && isFinite(lng)) { me = { lat, lng }; f.sort = f.sort || 'distance'; }
  main.innerHTML = String(html`
    <section class="sec tight"><div class="wrap"><p class="kicker">Découvrir</p><h1>Trouvez <span class="ac">votre adresse.</span></h1></div></section>
    <div class="filters"><div class="wrap stack" style="gap:8px">
      <div class="row" style="flex-wrap:nowrap"><input class="input" type="search" data-f="q" value="${f.q}" placeholder="Nom, métier, plat, quartier…" aria-label="Recherche">
        <button type="button" class="btn" data-act="more-filters" aria-label="Filtres">${icon('filter')}<span data-count-filters></span></button></div>
      <div class="scroll-x" data-chips></div>
    </div></div>
    <div class="wrap" style="padding-top:16px">
      <div class="between" style="margin-bottom:14px"><p class="mut" data-total aria-live="polite"></p>
        <div class="row"><select class="input" data-f="sort" style="width:auto;min-height:38px;padding:5px 10px;font-size:.88rem" aria-label="Trier">${options([['', 'Recommandé'], ['distance', 'Distance'], ['az', 'De A à Z'], ['new', 'Nouveautés']], f.sort)}</select>
        ${['grid', 'list', 'map'].map(v => html`<button type="button" class="btn icon sm" data-view="${v}" aria-label="Affichage ${{ grid: 'en grille', list: 'en liste', map: 'sur carte' }[v]}">${icon(v)}</button>`)}</div></div>
      <h2 class="sr">Résultats</h2><div data-results></div>
      <p class="small mut" style="margin-top:14px">« Sponsorisé » signale un emplacement lié à un abonnement. <a href="${LK.url('comment-nous-classons')}" style="text-decoration:underline">Comment nous classons</a></p>
    </div>
    <div data-rails></div>`);
  const $ = s => main.querySelector(s), box = $('[data-results]');
  const origin = () => me || (f.city ? LK.city(f.city) : null);
  const active = () => ['cat', 'city', 'zip', 'need', 'open', 'verified', 'promo', 'dist'].filter(k => f[k]).length;
  const chips = () => {
    const chip = (k, v, label, ic) => html`<button type="button" class="chip ${f[k] === v && 'on'}" data-k="${k}" data-v="${v}" aria-pressed="${String(f[k] === v)}">${ic && icon(ic)}${label}</button>`;
    $('[data-chips]').innerHTML = String(html`<button type="button" class="chip ${me && 'on'}" data-near aria-pressed="${String(!!me)}">${icon('locate')}Autour de moi</button>${chip('open', '1', 'Ouvert maintenant', 'clock')}${chip('promo', '1', 'Promotions', 'tag')}${chip('verified', '1', 'Vérifiés', 'shield')}${LK.db.cities.map(c => chip('city', c.id, c.name, 'pin'))}${LK.categories().map(c => chip('cat', c.id, c.name, c.icon))}`);
    $('[data-count-filters]').textContent = active() || '';
  };
  const render = () => {
    const list = LK.search(f, origin());
    $('[data-total]').textContent = LK.plural(list.length, 'commerce') + (me ? ' autour de vous' : '');
    main.querySelectorAll('[data-view]').forEach(b => { b.classList.toggle('primary', b.dataset.view === view); b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    const o = x => ({ sponsored: x.sponsored, dist: x.dist });
    if (!list.length) box.innerHTML = String(html`<div class="empty">${icon('search')}<p>${f.open ? 'Aucun commerce ouvert ne correspond à cette recherche.' : 'Aucun commerce ne correspond. Essayez un métier ou une ville.'}</p>${f.open && html`<button type="button" class="btn primary" data-k="open" data-v="1">Voir aussi les commerces fermés</button>`}<button type="button" class="btn" data-act="reset-filters">Effacer les filtres</button></div>`);
    else if (view === 'map') { box.innerHTML = '<div class="map"></div>'; LK.map(box.firstChild, list.map(x => x.s)); }
    else {
      const wrap = D.createElement('div'); wrap.className = 'results ' + (view === 'list' ? 'l' : 'g');
      wrap.innerHTML = String(html`${list.map(x => view === 'list' ? LK.rowCard(x.s, o(x)) : LK.card(x.s, o(x)))}`);
      box.replaceChildren(wrap);
    }
    LK.hydrate(box);
    rails();
  };
  const rails = () => {
    const r = $('[data-rails]');
    if (f.q || active() > (f.city ? 1 : 0)) { r.innerHTML = ''; return; }
    const pool = LK.published().filter(s => !f.city || s.city === f.city), from = origin() || LK.city('grenoble');
    const rail = (kicker, t, a, list) => list.length > 0 && html`<section class="sec tight"><div class="wrap">${head({ kicker, title: t, accent: a })}${LK.carousel(list.map(x => LK.card(x[0] || x, { dist: x[1], reveal: 'up' })), { label: kicker })}</div></section>`;
    r.innerHTML = String(html`${rail(me ? 'À proximité' : 'Près de ' + from.name, 'À deux pas', 'de vous.', pool.map(s => [s, LK.dist(from, s)]).sort((a, b) => a[1] - b[1]).slice(0, 6))}
      ${rail('Populaires', 'Les plus', 'consultés.', [...pool].sort((a, b) => views(b.id) - views(a.id)).slice(0, 6))}
      ${rail('Recommandés', 'Les coups de cœur', 'de l’équipe.', pool.filter(s => s.coup))}
      <div class="wrap"><p class="mut small">Popularité calculée sur des consultations fictives en démonstration.</p></div>`);
    LK.mount(r);
  };
  const update = () => {
    const q = new URLSearchParams(); keys.forEach(k => { const v = k === 'view' ? (view === 'grid' ? '' : view) : f[k]; if (v) q.set(k, v); });
    history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : ''));
    chips(); LK.flip(box, render);
  };
  let t;
  main.addEventListener('input', e => { const k = e.target.dataset.f; if (!k) return; f[k] = e.target.value; clearTimeout(t); t = setTimeout(() => { if (f.q.length > 2) LK.remember('searches', f.q.trim()); update(); }, k === 'q' ? 220 : 0); });
  main.addEventListener('click', async e => {
    const v = e.target.closest('[data-view]'); if (v) { view = v.dataset.view; update(); return; }
    const c = e.target.closest('[data-k]');
    if (c) { const k = c.dataset.k; f[k] = f[k] === c.dataset.v ? '' : c.dataset.v; if (k === 'city' && f[k]) { LK.remember('cities', f[k]); me = null; } update(); return; }
    if (e.target.closest('[data-near]')) {
      if (me) { me = null; f.sort = ''; $('[data-f=sort]').value = ''; return update(); }
      try { me = await LK.locate(); f.city = ''; f.sort = 'distance'; $('[data-f=sort]').value = 'distance'; update(); } catch (err) { LK.toast(err.message, true); }
    }
  });
  LK.actions['reset-filters'] = () => { keys.forEach(k => { if (k !== 'view') f[k] = ''; }); me = null; $('[data-f=q]').value = ''; $('[data-f=sort]').value = ''; update(); };
  LK.actions['more-filters'] = () => {
    const m = LK.modal('Filtres', html`<form class="form-grid" data-form="filters">
      ${LK.field('Catégorie', 'cat', { type: 'select', value: f.cat, options: [['', 'Toutes'], ...LK.categories().map(c => [c.id, c.name])] })}
      ${LK.field('Besoin', 'need', { type: 'select', value: f.need, options: [['', 'Peu importe'], ...LK.db.needs.map(n => [n.id, n.label])] })}
      ${LK.field('Ville', 'city', { type: 'select', value: f.city, options: cityOptions() })}
      ${LK.field('Code postal', 'zip', { value: f.zip, attrs: 'inputmode="numeric" maxlength="5"', placeholder: '38000' })}
      ${LK.field('Distance maximale', 'dist', { type: 'select', full: true, value: f.dist, options: [['', 'Sans limite'], ['1', '1 km'], ['3', '3 km'], ['10', '10 km'], ['30', '30 km']] })}
      <p class="small mut full">La distance se calcule depuis votre position (« Autour de moi ») ou depuis le centre de la ville choisie.</p>
      <button type="button" class="btn" data-act="reset-filters" data-close>Effacer</button><button type="submit" class="btn primary">Appliquer</button></form>`);
    LK.forms.filters = data => {
      if (data.dist && !me && !data.city) { LK.toast('Choisissez une ville ou activez « Autour de moi » pour filtrer par distance.', true); return; }
      Object.assign(f, data); m.close(); update();
    };
  };
  chips(); render();
};

/* ---------- catégories et villes ---------- */
P.categories = main => {
  if (LK.params.get('id')) return P.category(main);
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><p class="kicker">Catégories</p><h1>Chaque envie a <span class="ac">son adresse.</span></h1>
    <div class="mosaic" style="margin-top:28px">${LK.categories().map(c => LK.catCard(c, { reveal: 'zoom' }))}</div></div></section>`);
};
const listing = (main, o) => {
  const init = { q: '', open: false, promo: false, verified: false, sort: 'reco' }, f = { ...init }; let key = '';
  const base = LK.published().filter(o.match), chips = o.chips(base);
  const rail = (t, l) => l.length > 0 && html`<section class="sec"><div class="wrap"><h2>${t}</h2>${LK.carousel(l.map(x => LK.card(x)))}</div></section>`;
  main.innerHTML = String(html`<section class="banner short lk-hero" style="--c:${o.color || '#2c85f5'}"><div class="media" data-parallax=".25">${o.image && pic(o.image)}</div><div class="wrap"><h1>${o.title}</h1><p class="lead">${o.lead || LK.plural(base.length, 'commerce')}</p></div></section>
    <div class="wrap"><nav class="scroll-x lk-nav" aria-label="Navigation locale">${o.nav.map(([h, l, on]) => html`<a class="chip ${on && 'on'}" href="${h}">${l}</a>`)}</nav>
    <div class="lk-filters"><input type="search" data-q placeholder="Nom ou métier" aria-label="Nom ou métier"><select data-sort aria-label="Trier"><option value="reco">Recommandés</option><option value="name">Nom (A à Z)</option><option value="new">Plus récents</option></select></div>
    <div class="scroll-x">${[['open', 'Ouvert maintenant'], ['promo', 'Avec promotion'], ['verified', 'Vérifié']].map(([k, l]) => html`<button type="button" class="chip" data-f="${k}" aria-pressed="false">${l}</button>`)}<button type="button" class="chip" data-reset>Réinitialiser</button></div>
    ${chips.length > 1 && html`<div class="scroll-x">${[['', 'Tout'], ...chips].map(([k, l]) => html`<button type="button" class="chip ${!k && 'on'}" data-c="${k}">${l}</button>`)}</div>`}
    <p class="small mut" data-total aria-live="polite"></p><h2 class="sr">Commerces</h2><div class="grid" data-results></div></div>
    ${o.local && rail('Ajoutés récemment', [...base].sort(newest).slice(0, 8))}${o.local && rail('Promotions en cours', base.filter(x => LK.shopPromos(x).length))}${o.more}`);
  const $ = q => main.querySelector(q), box = $('[data-results]');
  const nv = $('.lk-nav'), cur = nv.querySelector('.on');
  if (cur) nv.scrollLeft = cur.getBoundingClientRect().left - nv.getBoundingClientRect().left - (nv.clientWidth - cur.offsetWidth) / 2;
  const render = () => {
    const list = LK.search({ ...f, sort: 'reco' }, null).filter(x => base.some(b => b.id === x.s.id) && (!key || o.key(x.s) === key));
    if (f.sort !== 'reco') list.sort((a, b) => f.sort === 'name' ? a.s.name.localeCompare(b.s.name, 'fr') : newest(a.s, b.s));
    $('[data-total]').textContent = LK.plural(list.length, 'commerce');
    box.innerHTML = String(list.length ? html`${list.map(x => LK.card(x.s, { sponsored: x.sponsored, reveal: 'up' }))}` : html`<div class="empty" style="grid-column:1/-1">${icon('search')}${base.length ? html`<p>Aucun commerce ne correspond à ces critères.</p>` : html`<p>Aucun commerce référencé ici pour le moment.</p><a class="btn" href="${LK.url('partenaire')}">Référencer mon commerce</a>`}</div>`);
    LK.hydrate(box);
  };
  main.addEventListener('click', e => {
    const c = e.target.closest('[data-c]'), t = e.target.closest('[data-f]'), r = e.target.closest('[data-reset]');
    if (!c && !t && !r) return;
    if (c) key = c.dataset.c;
    if (t) f[t.dataset.f] = !f[t.dataset.f];
    if (r) { Object.assign(f, init); key = ''; $('[data-q]').value = ''; $('[data-sort]').value = 'reco'; }
    main.querySelectorAll('[data-c]').forEach(n => n.classList.toggle('on', n.dataset.c === key));
    main.querySelectorAll('[data-f]').forEach(n => { n.classList.toggle('on', f[n.dataset.f]); n.setAttribute('aria-pressed', f[n.dataset.f]); });
    LK.flip(box, render);
  });
  main.addEventListener('input', e => { if (e.target.matches('[data-q]')) { f.q = e.target.value; render(); } });
  main.addEventListener('change', e => { if (e.target.matches('[data-sort]')) { f.sort = e.target.value; render(); } });
  render();
};
LK.listing = listing;
P.category = main => {
  const cat = LK.cat(B.dataset.cat || LK.params.get('id'));
  if (!cat.id) return notFound(main, 'Cette catégorie n’existe pas.');
  const vids = LK.videos().filter(v => v.catId === cat.id && (v.placements || []).includes('category'));
  listing(main, {
    title: cat.name, color: cat.color, lead: cat.desc, nav: LK.categories().map(c => [LK.catUrl(c), c.name, c.id === cat.id]), image: cat.image, match: s => s.catId === cat.id, key: s => s.city,
    chips: base => LK.db.cities.filter(c => base.some(s => s.city === c.id)).map(c => [c.id, c.name]),
    more: html`${vids.length > 0 && html`<section class="sec"><div class="wrap">${head({ kicker: 'En vidéo', title: cat.name, accent: 'en images.' })}${LK.carousel(vids.map(v => LK.videoCard(v, 'cat')), { cls: 'vids' })}</div></section>`}
      <section class="sec"><div class="wrap">${head({ kicker: 'Continuer', title: 'Autres', accent: 'catégories.' })}${LK.carousel(LK.categories().filter(c => c.id !== cat.id).map(c => LK.catCard(c)), { cls: 'cats' })}</div></section>`
  });
};
P.cities = main => {
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><p class="kicker">Villes</p><h1>Explorez <span class="ac">votre ville.</span></h1><h2 class="sr">Toutes les villes</h2>
    <div class="grid" style="margin-top:28px">${LK.db.cities.map(c => { const n = LK.published().filter(s => s.city === c.id).length; return html`<a class="cat" style="aspect-ratio:4/5" href="${LK.url('villes/' + c.id)}" data-reveal="up">${LK.img(c.image, '', { badge: false })}<div><h3>${c.name}</h3><span class="small mut">${LK.plural(n, 'commerce')} · démonstration</span></div></a>`; })}</div></div></section>`);
};
P.city = main => {
  const city = LK.db.cities.find(c => c.id === (B.dataset.city || LK.params.get('id')));
  if (!city) return notFound(main, 'Cette ville n’est pas encore couverte.');
  const local = LK.published().filter(s => s.city === city.id);
  listing(main, {
    title: 'Commerces à ' + city.name, local: true, nav: LK.db.cities.map(c => [LK.url('villes/' + c.id), c.name, c.id === city.id]), image: city.image, match: s => s.city === city.id, key: s => s.catId,
    chips: base => LK.categories().filter(c => base.some(s => s.catId === c.id)).map(c => [c.id, c.name]),
    more: html`<section class="sec"><div class="wrap">${head({ kicker: 'Sur la carte', title: city.name, accent: 'en un coup d’œil.' })}<div class="map" data-citymap></div></div></section>`
  });
  LK.map(main.querySelector('[data-citymap]'), local, { center: city });
};

/* ---------- vidéos ---------- */
P.videos = main => {
  const all = LK.videos();
  const star = all.find(v => v.featured && LK.shop(v.shopId).plan === 'premium') || all[0];
  if (!star) { main.innerHTML = String(html`<section class="sec"><div class="wrap vempty"><div><h1>Les commerces en vidéo</h1><p class="lead">Ici, les commerces montrent leur lieu, leur travail et leurs produits avant votre visite.</p><p><strong>Aucune vidéo publiée pour le moment.</strong> Les prochaines apparaîtront sur cette page.</p><div class="row"><a class="btn primary" href="${LK.url('categories')}">Explorer les catégories</a><a class="btn" href="${LK.url('partenaire')}">Référencer mon commerce</a></div></div><div class="vframes" aria-hidden="true">${[1, 2, 3].map(() => html`<div class="media">${icon('video')}</div>`)}</div></div></section>`); return; }
  const ss = LK.shop(star.shopId), premium = all.filter(v => LK.shop(v.shopId).plan === 'premium');
  let cat = '', city = '';
  const cats = LK.categories().filter(c => all.some(v => v.catId === c.id)), cities = LK.db.cities.filter(c => all.some(v => LK.shop(v.shopId).city === c.id));
  main.innerHTML = String(html`
    <section class="sec premium-zone" style="padding-top:36px"><div class="wrap split2">
      <div><p class="kicker">Vidéos</p><h1>Entrez avant <span class="ac">d’y aller.</span></h1>
        <p class="lead">${star.title} — ${star.desc}</p>
        <div class="row" style="margin-top:20px"><button type="button" class="btn primary" data-act="play" data-group="all" data-id="${star.id}">${icon('play')}Regarder</button><a class="btn" href="${LK.shopUrl(ss)}">${ss.name}</a></div></div>
      <div style="max-width:320px;width:100%;margin-inline:auto" data-reveal="zoom">${LK.videoCard(star, 'star')}</div></div></section>
    ${premium.length > 1 && html`<section class="sec"><div class="wrap">${head({ kicker: 'Premium', title: 'À la', accent: 'une.' })}${LK.carousel(premium.map(v => LK.videoCard(v, 'prem', { reveal: 'right' })), { cls: 'vids' })}</div></section>`}
    <section class="sec"><div class="wrap">${head({ kicker: 'Toutes les vidéos', title: 'Choisissez', accent: 'une ambiance.' })}
      <div class="scroll-x">${[['', 'Toutes les catégories'], ...cats.map(c => [c.id, c.name])].map(([k, l]) => html`<button type="button" class="chip ${!k && 'on'}" data-cat="${k}">${l}</button>`)}</div>
      <div class="scroll-x" style="margin:8px 0 18px">${[['', 'Toutes les villes'], ...cities.map(c => [c.id, c.name])].map(([k, l]) => html`<button type="button" class="chip ${!k && 'on'}" data-city="${k}">${l}</button>`)}</div>
      <div class="grid tight" data-results></div></div></section>`);
  const box = main.querySelector('[data-results]');
  const render = () => {
    const list = all.filter(v => (!cat || v.catId === cat) && (!city || LK.shop(v.shopId).city === city));
    box.innerHTML = String(list.length ? html`${list.map(v => { const s = LK.shop(v.shopId); return html`<div class="stack" data-key="${v.id}" style="gap:6px;align-content:start">${LK.videoCard(v, 'all')}<p class="small mut">${LK.cat(v.catId).single} · ${v.desc}</p><a class="small" style="color:var(--cyan);font-weight:650" href="${LK.shopUrl(s)}">Voir la fiche →</a></div>`; })}` : html`<div class="empty" style="grid-column:1/-1">${icon('video')}<p>Pas encore de vidéo ici.</p></div>`);
    LK.hydrate(box); LK.previews(box);
  };
  main.addEventListener('click', e => {
    const c = e.target.closest('[data-cat]'), v = e.target.closest('[data-city]');
    if (!c && !v) return;
    const el = c || v, attr = c ? 'data-cat' : 'data-city';
    if (c) cat = c.dataset.cat; else city = v.dataset.city;
    main.querySelectorAll(`[${attr}]`).forEach(n => n.classList.toggle('on', n === el)); LK.flip(box, render);
  });
  render();
};

/* ---------- fiche commerce ---------- */
function notFound(main, msg) {
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><div class="empty">${icon('search')}<h1 style="font-size:1.6rem">${msg}</h1><a class="btn primary" href="${LK.url('decouvrir')}">Explorer les commerces</a></div></div></section>`);
}
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
const waLink = n => 'https://wa.me/' + String(n).replace(/\D/g, '').replace(/^0/, '33');
const NETS = { website: ['Site web', 'globe'], whatsapp: ['WhatsApp', 'chat'], instagram: ['Instagram', 'instagram'], youtube: ['YouTube', 'play'], facebook: ['Facebook', 'facebook'], tiktok: ['TikTok', 'tiktok'], snapchat: ['Snapchat', 'snapchat'] };
/* Fiches fictives : pas de lien vers de vrais comptes, une explication à la place. */
const outLink = (s, key, cls = 'btn') => {
  const value = key === 'website' ? s.website : (s.socials || {})[key]; if (!value) return '';
  const [label, ic] = NETS[key], url = safeUrl(key === 'whatsapp' ? waLink(value) : value);
  if (s.demo) return html`<button type="button" class="${cls}" data-act="demo-link" data-label="${label}" data-shop="${s.id}">${icon(ic)}${label}</button>`;
  return url && html`<a class="${cls}" href="${url}" target="_blank" rel="noopener nofollow" data-track="social" data-shop="${s.id}">${icon(ic)}${label}</a>`;
};
LK.actions['demo-link'] = el => { LK.track(el.dataset.shop, 'social'); LK.modal(el.dataset.label + ' — démonstration', html`<p class="mut">Ce commerce est fictif : aucun compte réel n’est ouvert. Sur une vraie fiche, ce bouton mène directement au compte ${el.dataset.label} du commerçant.</p>`); };
LK.actions.share = async el => {
  const url = new URL(el.dataset.url || location.href, location.href).href.split('?preview')[0];
  try { if (navigator.share) { await navigator.share({ title: el.dataset.title || document.title, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); LK.toast('Lien copié'); } catch (e) { LK.modal('Partager', LK.field('Lien à copier', 'u', { value: url, attrs: 'readonly data-autofocus' })); }
};
D.addEventListener('click', e => {
  const t = e.target.closest('[data-track]'); if (!t) return;
  LK.track(t.dataset.shop, t.dataset.track);
  if (t.dataset.demo) LK.toast(t.dataset.demo);
});
const price = p => p && html`<b class="p">${p}</b>`;
/* Intitulés par métier : présentation, offre, photos, appel, points forts. */
const VOICE = { restaurants: 'À table|La carte|La table en images|Appeler le restaurant|À la carte', 'fast-foods': 'Côté comptoir|La carte|Les recettes en images|Appeler le comptoir|À goûter', pizzerias: 'La pizzeria|Pizzas et carte|La pizzeria en images|Appeler la pizzeria|À la carte', 'food-trucks': 'Le camion|La carte du camion|Le camion en images|Appeler le camion|Au menu', boulangeries: 'La maison|Pains et douceurs|La boutique en images|Appeler la boulangerie|En vitrine', epiceries: 'L’épicerie|En rayon|Les rayons en images|Appeler l’épicerie|En rayon', coiffeurs: 'Le salon|Prestations et tarifs|Le salon en images|Appeler le salon|Prestations', barbiers: 'Chez le barbier|Coupes et barbe|L’ambiance en images|Appeler le barbier|Prestations', mode: 'La boutique|La sélection|Le vestiaire en images|Appeler la boutique|Dans la sélection', telephones: 'L’atelier|Réparations et services|L’atelier en images|Appeler l’atelier|Prises en charge', garages: 'Le garage|Interventions et tarifs|Le garage en images|Appeler le garage|Interventions', beaute: 'L’institut|Les soins|L’institut en images|Appeler l’institut|Soins proposés' };
LK.voice = c => (VOICE[c] || 'Le professionnel|Les prestations|En images|Appeler|Au programme').split('|');
P.shop = main => {
  let s = LK.shop(B.dataset.shop || LK.params.get('id'));
  if (s && LK.preview && s.draft) s = Object.assign({}, s, s.draft);
  if (!s || (s.status !== 'published' && !LK.preview)) return notFound(main, 'Cette fiche n’est pas disponible.');
  const plan = LK.plan(s.plan), cat = LK.cat(s.catId), city = LK.city(s.city), tier = s.plan;
  const photos = LK.photos(s), vids = LK.shopVideos(s), promos = LK.shopPromos(s);
  const coverVid = tier === 'premium' && vids[0];
  const menu = (s.menu || []).filter(m => m.items.length), prods = s.products || [];
  const stars = plan.custom && tier === 'premium' ? menu.flatMap(m => m.items).filter(i => i.photo && LK.okMedia(i.photo)) : [];
  const h = s.hours || {}, today = new Date().getDay(), socials = Object.keys(NETS).filter(k => k !== 'website' && k !== 'whatsapp' && (s.socials || {})[k]);
  if (s.accent && plan.custom && /^#[0-9a-f]{6}$/i.test(s.accent)) main.style.setProperty('--fa', s.accent);
  if (s.demo) document.title = s.name + ' (fiche de démonstration) — LOKUP';
  const similar = tier !== 'premium' ? LK.published().filter(x => x.id !== s.id && (x.catId === s.catId || x.city === s.city)).sort((a, b) => (b.catId === s.catId) - (a.catId === s.catId) || LK.dist(s, a) - LK.dist(s, b)).slice(0, 4) : [];
  const block = (t, content) => html`<section class="block" data-reveal="up"><h2>${t}</h2>${content}</section>`;
  const K = LK.voice(s.catId), rich = plan.custom, immersive = plan.premiumSections;
  const offers = [...menu.flatMap(m => m.items), ...prods].map(i => i.name).slice(0, immersive ? 4 : 3);
  const facts = [['Spécialité', s.specialty], [K[4], offers.join(', ')], rich && ['Secteur desservi', s.zones], rich && ['Livraison', s.delivery && 'Proposée par le commerce'], immersive && ['Quartier', s.hood]].filter(x => x && x[1]);
  const items = [], pic2 = i => plan.custom && i.photo && LK.okMedia(i.photo);
  const row = i => html`<button type="button" class="prod ${i.dispo === 'non' && 'off'}" data-act="item" data-k="${items.push(i) - 1}">${pic2(i) && LK.img(i.photo, '', { badge: false })}<span><strong>${i.name}</strong>${i.desc && html`<small>${i.desc}</small>`}<em>${i.price}${i.dispo === 'non' && html`<i>Indisponible</i>`}</em></span></button>`;
  LK.actions.item = el => { const i = items[el.dataset.k]; LK.modal(i.name, html`${pic2(i) && LK.img(i.photo, i.name, { cls: 'det-media' })}${i.desc && html`<p>${i.desc}</p>`}<p><strong>${i.price}</strong></p><p class="mut">${i.dispo === 'non' ? 'Indisponible pour le moment.' : 'Disponibilité à confirmer auprès du commerce.'}</p>${s.phone && html`<a class="btn primary" href="tel:${s.phone.replace(/[^\d+]/g, '')}" data-track="phone" data-shop="${s.id}" ${s.demo && raw('data-demo="Numéro fictif de démonstration"')}>${icon('phone')}Appeler</a>`}`); };
  const sec = { promos: promos.length > 0 && block(immersive ? 'À ne pas manquer' : 'En ce moment', html`<div class="stack">${promos.map(p => html`<div class="promo"><h3>${p.title}</h3><p>${p.desc}</p>${p.until && html`<p class="small">Jusqu’au ${LK.date(p.until)}</p>`}</div>`)}</div>`), vids: vids.length > 0 && block('En vidéo', LK.carousel(vids.map(v => LK.videoCard(v, 'fiche')), { cls: 'vids' })), photos: photos.length > 0 && block(K[2], html`<div class="gal" data-gallery>${photos.map((m, i) => html`<button type="button" data-act="zoom" ${plan.custom && raw('data-reveal="zoom"')} data-ref="${m}" data-photo="${s.id}" aria-label="Agrandir la photo ${i + 1}">${LK.img(m, s.name + ', photo ' + (i + 1), { badge: i === 0 })}</button>`)}</div>`), stars: stars.length > 0 && block('Les incontournables', LK.carousel(stars.map(i => html`<div class="panel" style="padding:0;overflow:hidden">${LK.img(i.photo, i.name, { attrs: 'style="aspect-ratio:4/3"' })}<div style="padding:14px" class="between"><div><h3>${i.name}</h3><p class="small mut">${i.desc}</p></div>${price(i.price)}</div></div>`), { auto: true })), menu: menu.length > 0 && block(K[1], html`${menu.length > 1 && html`<div class="row">${menu.map((m, n) => html`<a class="chip" href="#c-${n}">${m.section}</a>`)}</div>`}${menu.map((m, n) => html`<h3 id="c-${n}" style="margin:24px 0 0;scroll-margin-top:130px">${m.section}</h3>${m.items.map(row)}`)}`), prods: prods.length > 0 && block(menu.length ? 'Produits et services' : K[1], [...new Set(prods.map(p => p.cat || ''))].map(c => html`${c && html`<h3 style="margin:24px 0 0">${c}</h3>`}${prods.filter(p => (p.cat || '') === c).map(row)}`)) };
  const visual = ['mode', 'beaute', 'coiffeurs', 'barbiers', 'restaurants'].includes(s.catId);
  const order = ['promos', 'vids', ...(visual ? ['photos', 'stars', 'menu', 'prods'] : ['stars', 'menu', 'prods', 'photos'])].filter(k => sec[k]);
  const names = { promos: 'Offres', vids: 'Vidéos', photos: 'Photos', stars: 'À la une', menu: rich ? 'Voir la carte' : 'Nos prestations', prods: rich ? 'La sélection' : 'Nos services' };
  const nets = [...socials, ...((s.socials || {}).whatsapp ? ['whatsapp'] : [])];
  const tel = s.phone && s.phone.replace(/[^\d+]/g, '');
  main.innerHTML = String(html`<article class="fiche k-${s.catId} ${tier}">
    <div class="cover" style="view-transition-name:shopimg"><div class="media" data-parallax="${plan.custom ? '.22' : '0'}">${coverVid ? loopVideo(coverVid.mediaId, coverVid.poster) : LK.cover(s) && pic(LK.cover(s), s.name)}</div><div class="deco" aria-hidden="true"><i></i><b>${icon(cat.icon || 'store')}</b></div></div>
    <div class="wrap">
      <div class="fiche-head"><div class="fiche-id">${LK.logo(s, 'lg')}<div class="stack" style="gap:6px"><div class="row">${LK.badges(s)}${promos.length > 0 && html`<a class="chip on" href="#f-promos">${LK.plural(promos.length, 'offre')} en cours</a>`}</div><h1>${s.name}</h1><p class="row"><a class="mut" href="${LK.catUrl(cat)}">${cat.single}</a><span class="mut">·</span><a class="mut" href="${LK.url('villes/' + city.id)}">${s.hood ? s.hood + ', ' : ''}${city.name}</a>${LK.status(s)}</p></div></div>
      ${s.demo && html`<p class="demo-note" style="margin-top:16px">${icon('info')}<span>Fiche de démonstration : ce commerce, ses photos, ses vidéos et ses coordonnées sont fictifs.</span></p>`}
      <div class="actions">
        ${s.phone && html`<a class="btn primary" href="tel:${s.phone.replace(/[^\d+]/g, '')}" data-track="phone" data-shop="${s.id}" ${s.demo && raw('data-demo="Numéro fictif de démonstration"')}>${icon('phone')}${K[3]}</a>`}
        ${s.address && html`<a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener" data-track="route" data-shop="${s.id}" ${s.demo && raw('data-demo="Commerce fictif : point de démonstration"')}>${icon('route')}Itinéraire</a>`}
        ${outLink(s, 'website')}${outLink(s, 'whatsapp')}
        <button type="button" class="btn" data-act="share" data-title="${s.name}">${icon('share')}Partager</button>
        ${LK.favButton(s.id, 'btn favbtn', 'Favori')}
      </div>
      ${socials.length > 0 && html`<div class="row soc">${socials.map(k => outLink(s, k, 'btn sm'))}</div>`}</div>
      <nav class="fnav" aria-label="Sections de la fiche">${['about', ...order, ...(nets.length ? ['social'] : []), 'infos'].map(k => html`<a href="#f-${k}">${{ about: 'Présentation', social: 'Réseaux', infos: 'Infos pratiques' }[k] || names[k]}</a>`)}</nav>
      <div class="split2 wide">
        <div style="min-width:0">
          <h2 id="f-about">${rich && s.headline || (immersive ? 'L’histoire de la maison' : rich ? 'La vitrine' : 'Présentation')}</h2><p class="lead" style="margin:0">${s.description || s.short}</p>
          ${facts.length > 0 && html`<dl class="facts">${facts.map(([k, v]) => html`<div data-reveal="up"><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`}
          ${(s.infos || []).length > 0 && html`<div class="row" style="margin-top:14px">${s.infos.map(x => html`<span class="chip" style="cursor:default">${icon('check')}${x}</span>`)}</div>`}
          ${order.map(k => html`<div id="f-${k}">${sec[k]}</div>`)}
          ${nets.length > 0 && html`<div id="f-social">${block('Nous suivre', html`<div class="reseaux">${nets.map(k => outLink(s, k, 'reseau r-' + k))}</div>`)}</div>`}
        </div>
        <aside id="f-infos" class="stack" style="margin-top:8px">
          <div class="panel" data-reveal="right"><h3>${icon('clock')} ${immersive ? 'Venez nous voir' : rich ? 'Horaires' : 'Nos horaires'}</h3><div class="hours">${[1, 2, 3, 4, 5, 6, 0].map(d => html`<div class="${d === today && 'today'}"><span>${LK.days[d]}</span><span style="text-align:right">${LK.slots(h[d])}</span></div>`)}</div></div>
          <div class="panel" data-reveal="right"><h3>${icon('pin')} ${rich ? 'Adresse' : 'Nous trouver'}</h3><p>${s.address}<br>${s.zip} ${city.name}</p>${s.phone && html`<p class="mut">${s.phone}</p>`}<div class="map mini" data-fichemap style="margin-top:12px"></div></div>
          ${s.delivery && html`<div class="panel" data-reveal="right"><h3>${icon('truck')} Livraison</h3><p class="mut small">${s.delivery}</p><p class="mut small" style="margin-top:6px">LOKUP ne gère ni commande ni livraison : contactez directement le commerce.</p></div>`}
          <p class="small mut">Une information inexacte ? <a href="${LK.url('contact', { objet: 'Correction : ' + s.name })}" style="text-decoration:underline">La signaler</a></p>
        </aside>
      </div>
      ${similar.length > 0 && html`<section class="block"><h2>À voir aussi</h2>${LK.carousel(similar.map(x => LK.card(x)), { label: 'Commerces proches' })}</section>`}
    </div>${(tel || s.address) && html`<div class="fbar">${tel && html`<a class="btn primary" href="tel:${tel}" data-track="phone" data-shop="${s.id}" ${s.demo && raw('data-demo="Numéro fictif de démonstration"')}>${icon('phone')}Appeler</a>`}${s.address && html`<a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener" data-track="route" data-shop="${s.id}" ${s.demo && raw('data-demo="Commerce fictif : point de démonstration"')}>${icon('route')}Itinéraire</a>`}</div>`}</article>`);
  if (tier === 'starter') { const c = main.querySelector('.split2 > div'); c.append(...[main.querySelector('.split2 > aside'), c.querySelector('.soc'), ...['menu', 'prods', 'photos'].map(k => c.querySelector('#f-' + k))].filter(Boolean)); }
  const map = main.querySelector('[data-fichemap]'); LK.map(map, [s], { static: true, zoom: 15 });
  const tabs = [...main.querySelectorAll('.fnav a')];
  if (tabs.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) tabs.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    tabs.forEach(a => { const t = main.querySelector(a.hash); if (t) spy.observe(t); });
  }
  LK.track(s.id, 'view'); LK.remember('shops', s.id); LK.remember('cities', s.city);
  main.addEventListener('click', e => { if (e.target.closest('[data-photo]')) LK.track(s.id, 'photo'); });
};

/* ---------- contact, classement, pages légales ---------- */
P.contact = main => {
  const st = LK.db.settings;
  main.innerHTML = String(html`<section class="sec"><div class="wrap split2 wide">
    <div><p class="kicker">Contact</p><h1>Parlons-<span class="ac">en.</span></h1><p class="lead">Une question, une correction, une idée ?</p>
      <form class="panel form-grid" data-form="contact" style="margin-top:22px">
        ${LK.field('Votre nom', 'contact', { required: true, attrs: 'autocomplete="name"' })}
        ${LK.field('E-mail', 'email', { type: 'email', required: true, attrs: 'autocomplete="email"' })}
        ${LK.field('Objet', 'subject', { required: true, full: true, value: LK.params.get('objet') || '' })}
        ${LK.field('Message', 'message', { type: 'textarea', required: true, full: true, attrs: 'minlength="10"' })}
        ${LK.check('J’accepte que ces informations servent à me répondre.', 'consent', false, { required: true, full: true })}
        <button class="btn primary full" type="submit">Enregistrer ma demande</button></form></div>
    <aside class="stack" data-reveal="right">
      <h2 class="sr">Nous joindre</h2><div class="panel"><h3>Coordonnées</h3>${mailOf() ? html`<p><a href="mailto:${mailOf()}">${mailOf()}</a></p>` : html`<p class="mut small">Notre adresse e-mail officielle sera bientôt communiquée.</p>`}${st.contactPhone && html`<p><a href="tel:${st.contactPhone.replace(/\s/g, '')}">${st.contactPhone}</a></p>`}</div>
      <div class="panel"><h3>Commerçant ?</h3><p class="mut small" style="margin-bottom:12px">La demande de référencement se fait sur la page Partenaires.</p><a class="btn" href="${LK.url('partenaire#demande')}">Référencer mon commerce</a></div></aside>
  </div></section>`);
};
const mailOf = () => [(window.LK_CONFIG || {}).contactEmail, LK.db.settings.contactEmail].find(m => /^[^\s@?&]+@[^\s@?&]+\.[a-z]{2,}$/i.test(m || '')) || '';
const sent = (form, lead) => {
  const mail = mailOf();
  const body = Object.entries(lead).filter(([k, v]) => v && !['id', 'kind', 'status', 'createdAt'].includes(k)).map(([k, v]) => k + ' : ' + v).join('\n');
  const box = D.createElement('div'); box.className = 'panel stack full'; box.setAttribute('role', 'status');
  box.innerHTML = String(html`<h3>${icon('check')} Demande enregistrée</h3><p class="mut">Elle est conservée sur cet appareil uniquement et n’a pas été transmise à LOKUP : l’envoi en ligne n’est pas encore activé.</p>
    ${mail && html`<a class="btn primary" href="mailto:${mail}?subject=${encodeURIComponent('Demande LOKUP')}&body=${encodeURIComponent(body)}">${icon('mail')}L’envoyer aussi par e-mail</a>`}`);
  form.replaceWith(box); box.scrollIntoView({ block: 'center', behavior: LK.reduced ? 'auto' : 'smooth' });
};
const saveLead = (kind, data) => {
  delete data.consent;
  const lead = Object.assign({ id: LK.uid('l'), kind, status: 'à rappeler', createdAt: LK.today() }, data);
  LK.db.leads.unshift(lead);
  LK.db.activity.unshift({ ts: new Date().toISOString(), text: (kind === 'partner' ? 'Demande de référencement : ' : 'Message de contact : ') + (data.name || data.contact) });
  if (!LK.save()) { LK.db.leads.shift(); return null; }
  return lead;
};
LK.forms.lead = (data, form) => { const l = saveLead('partner', data); if (l) sent(form, l); };
LK.forms.contact = (data, form) => { const l = saveLead('contact', data); if (l) sent(form, l); };
LK.forms['home-search'] = data => { if (data.q) LK.remember('searches', data.q); location.href = LK.url(data.q ? 'retrouver' : 'decouvrir', data); };
LK.actions['choose-plan'] = el => { const sel = D.querySelector('#demande [name=plan]'); if (sel) sel.value = el.dataset.plan; const t = D.getElementById('demande'); if (t) t.scrollIntoView({ behavior: LK.reduced ? 'auto' : 'smooth' }); };

const prose = (main, kicker, t, content) => { main.innerHTML = String(html`<section class="sec"><div class="wrap" style="max-width:760px"><p class="kicker">${kicker}</p><h1 style="font-size:clamp(1.9rem,5vw,3rem);margin-bottom:24px">${t}</h1>${content}</div></section>`); };
P.ranking = main => {
  const st = LK.db.settings;
  const item = (t, d) => html`<div class="panel" data-reveal="up" style="margin-bottom:12px"><h3>${t}</h3><p class="mut">${d}</p></div>`;
  prose(main, 'Transparence', 'Comment nous classons', html`
    <h2 class="sr">Les critères de classement</h2>${item('1. Vos filtres d’abord', 'Catégorie, ville, distance, ouverture : un commerce qui ne correspond pas n’apparaît jamais, quelle que soit sa formule.')}
    ${item('2. Emplacements « Sponsorisé »', `Dans le tri « Recommandé », ${st.sponsoredSlots} emplacements au maximum peuvent être occupés en tête de liste par des commerces Premium, à tour de rôle. Ils sont toujours signalés.`)}
    ${item('3. Puis la pertinence', 'Correspondance avec votre recherche, proximité, fiche complète, coup de cœur et vérification. Les formules Business et Premium apportent aussi un avantage limité dans ce tri.')}
    ${item('Tris neutres', '« Distance » et « De A à Z » ne tiennent aucun compte de la formule.')}
    ${item('Ce qui ne s’achète pas', 'Les mentions « Vérifié » et « coup de cœur » ne sont pas vendues.')}`);
};
P.legal = main => {
  const doc = LK.db.legal[B.dataset.doc]; if (!doc) return notFound(main, 'Page introuvable.');
  prose(main, 'Informations légales', doc.title, html`<p class="demo-note">${icon('info')}<span>Modèle à compléter (éléments entre crochets) et à faire valider par un juriste avant mise en ligne réelle.</span></p>
    <div class="stack" style="margin-top:22px">${doc.text.split(/\n\n+/).map(p => p.startsWith('## ') ? html`<h2 style="font-size:1.3rem;margin-top:14px">${p.slice(3)}</h2>` : html`<p class="mut">${p}</p>`)}</div>`);
};

/* ---------- connexion et inscription (démonstration) ---------- */
const enter = (session, to) => { Object.assign(LK.db.session, session); if (LK.save()) location.href = LK.url(to); };
P.login = main => {
  const card = (ic, t, d, content) => html`<div class="panel stack" data-reveal="up" style="align-content:start">${icon(ic)}<h3>${t}</h3><p class="mut small">${d}</p>${content}</div>`;
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><p class="kicker">Connexion</p><h1>Choisissez votre <span class="ac">espace.</span></h1>
    <p style="margin:18px 0"><a href="${LK.url('mot-de-passe-oublie')}" style="text-decoration:underline">Mot de passe oublié ?</a></p>
    <div class="grid">
      ${card('user', 'Client', 'Favoris, historique, adresses et notifications.', html`<button type="button" class="btn primary" data-compte="client">Se connecter ou créer un compte</button>`)}
      ${card('store', 'Commerçant', 'Gérez votre fiche, vos photos, vidéos et offres.', html`<button type="button" class="btn primary" data-compte="merchant">Se connecter</button><a class="small" href="${LK.url('partenaire')}" style="text-decoration:underline">Référencer mon commerce</a>`)}
    </div></div></section>`);
};
P.signup = main => {
  main.innerHTML = String(html`<section class="sec"><div class="wrap" style="max-width:640px"><p class="kicker">Inscription</p><h1>Vos adresses, <span class="ac">à portée de main.</span></h1>
    <form class="panel form-grid" data-form="signup" style="margin-top:24px">
      ${LK.field('Prénom', 'first', { required: true, attrs: 'autocomplete="given-name"' })}
      ${LK.field('Nom', 'last', { required: true, attrs: 'autocomplete="family-name"' })}
      ${LK.field('E-mail', 'email', { type: 'email', required: true, full: true, attrs: 'autocomplete="email"' })}
      ${LK.field('Ma ville', 'city', { type: 'select', full: true, options: cityOptions() })}
      ${LK.check(html`J’accepte les <a href="${LK.url('cgu')}" style="text-decoration:underline">conditions générales</a>.`, 'consent', false, { required: true, full: true })}
      <button class="btn primary full" type="submit">Créer mon compte de démonstration</button>
      <p class="small mut full">Le compte reste sur cet appareil. Aucun mot de passe n’est demandé dans la démonstration.</p></form>
    <p class="mut" style="margin-top:14px">Commerçant ? <a href="${LK.url('partenaire#demande')}" style="text-decoration:underline">Référencez votre commerce</a></p></div></section>`);
};
LK.forms.signup = d => {
  if (LK.db.clients.some(c => c.email.toLowerCase() === d.email.toLowerCase())) return LK.toast('Un compte existe déjà avec cet e-mail : utilisez la connexion.', true);
  const id = LK.uid('c');
  LK.db.clients.push({ id, first: d.first, last: d.last, email: d.email, city: d.city, status: 'actif', createdAt: LK.today() });
  LK.db.user.profile = { first: d.first, last: d.last, email: d.email, phone: '' };
  if (d.city) LK.db.user.prefs.cities = [d.city];
  LK.db.activity.unshift({ ts: new Date().toISOString(), text: 'Nouveau client : ' + d.first + ' ' + d.last });
  enter({ role: 'client', userId: id }, 'client');
};

/* ---------- démarrage ---------- */
if (P[LK.page]) {
  const main = LK.shell();
  P[LK.page](main);
  if (!['home', 'about', 'partner'].includes(LK.page)) D.addEventListener('DOMContentLoaded', () => { const x = D.createElement('div'); x.innerHTML = String(html`${sections(LK.page)}`); main.append(x); LK.mount(x); });
  LK.mount(main);
  if (location.hash.length > 1) setTimeout(() => { const t = D.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }, 60);
}
})();

