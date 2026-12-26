/* LOKUP — espace client (données conservées sur cet appareil) */
(function () {
'use strict';
const LK = window.LK, { html, raw, icon } = LK, D = document;
const main = LK.shell();
if (LK.db.session.role === 'client' && (LK.db.clients.find(c => c.id === LK.db.session.userId) || {}).status === 'suspendu') {
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><div class="empty">${icon('lock')}<h1 style="font-size:1.6rem">Compte suspendu</h1><p class="mut">Contactez LOKUP pour le réactiver.</p><a class="btn primary" href="${LK.url('contact')}">Nous contacter</a><button type="button" class="btn" data-act="logout">Se déconnecter</button></div></div></section>`);
  return;
}
const U = () => LK.db.user;
const logged = () => LK.db.session.role === 'client';
const h1 = (t, sub) => html`<div><h1>${t}</h1>${sub && html`<p class="mut">${sub}</p>`}</div>`;
const empty = (ic, text, btn) => html`<div class="empty">${icon(ic)}<p>${text}</p>${btn || html`<a class="btn primary" href="${LK.url('decouvrir')}">Explorer les commerces</a>`}</div>`;
const visible = id => { const s = LK.shop(id); return s && s.status === 'published' ? s : null; };
const grid = list => html`<div class="grid">${list.map(s => LK.card(s))}</div>`;

/* ---------- notifications calculées sur l'appareil ---------- */
function notifications() {
  const u = U(), p = u.prefs, favs = u.favorites;
  const match = s => (!p.cats.length || p.cats.includes(s.catId)) && (!p.cities.length || p.cities.includes(s.city));
  const limit = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
  const out = [];
  LK.published().forEach(s => {
    if (p.notif.new && s.createdAt >= limit && match(s)) out.push({ id: 'n-' + s.id, ic: 'store', title: 'Nouveau : ' + s.name, text: LK.cat(s.catId).single + ' à ' + LK.city(s.city).name, date: s.createdAt, href: LK.shopUrl(s) });
    if (p.notif.promo && (favs.includes(s.id) || match(s))) LK.shopPromos(s).forEach(x => out.push({ id: 'p-' + x.id, ic: 'tag', title: x.title, text: s.name + (favs.includes(s.id) ? ' · dans vos favoris' : ''), date: x.createdAt || s.createdAt, href: LK.shopUrl(s) }));
    if (p.notif.news && favs.includes(s.id)) LK.shopVideos(s).forEach(v => out.push({ id: 'v-' + v.id, ic: 'video', title: 'Vidéo : ' + v.title, text: s.name + ' · dans vos favoris', date: v.createdAt, href: LK.shopUrl(s) }));
  });
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
const unread = () => notifications().filter(n => !U().read.includes(n.id)).length;

/* Suggestions : préférences, puis catégories déjà consultées ou mises en favori. */
function suggestions() {
  const u = U(), seen = [...u.favorites, ...u.history.shops].map(LK.shop).filter(Boolean);
  const cats = new Set([...u.prefs.cats, ...seen.map(s => s.catId)]), cities = new Set([...u.prefs.cities, ...seen.map(s => s.city)]);
  return LK.published().filter(s => !u.favorites.includes(s.id))
    .map(s => [s, (cats.has(s.catId) ? 3 : 0) + (cities.has(s.city) ? 2 : 0) + (s.coup ? 1 : 0)])
    .sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
}

const V = {
  accueil() {
    const u = U(), recent = u.history.shops.map(visible).filter(Boolean), n = unread();
    const kpi = (v, l, to) => html`<a class="kpi" href="#${to}"><b data-count="${v}">${v}</b><span class="small mut">${l}</span></a>`;
    return html`${h1('Bonjour ' + (u.profile.first || ''), 'Vos adresses, au même endroit.')}
      <div class="kpis">${kpi(u.favorites.filter(visible).length, 'Favoris', 'favoris')}${kpi(recent.length, 'Consultés récemment', 'historique')}${kpi(u.addresses.length, 'Adresses', 'adresses')}${kpi(n, 'Notifications non lues', 'notifications')}</div>
      <div class="row"><a class="btn primary" href="${LK.url('decouvrir')}">${icon('search')}Découvrir</a><a class="btn" href="${LK.url('videos')}">${icon('play')}Vidéos</a><a class="btn" href="#adresses">${icon('plus')}Une adresse</a><a class="btn" href="#preferences">${icon('settings')}Préférences</a></div>
      <section><h3 style="margin-bottom:8px">Suggestions pour vous</h3>${LK.carousel(suggestions().map(s => LK.card(s)), { label: 'Suggestions' })}</section>
      <section><h3 style="margin-bottom:8px">Récemment consultés</h3>${recent.length ? LK.carousel(recent.map(s => LK.card(s)), { label: 'Récents' }) : empty('clock', 'Les fiches que vous ouvrez apparaîtront ici.')}</section>`;
  },
  profil() {
    const p = U().profile;
    return html`${h1('Mon profil')}<form class="panel form-grid" data-form="profile">
      ${LK.field('Prénom', 'first', { value: p.first, required: true, attrs: 'autocomplete="given-name"' })}
      ${LK.field('Nom', 'last', { value: p.last, required: true, attrs: 'autocomplete="family-name"' })}
      ${LK.field('E-mail', 'email', { type: 'email', value: p.email, required: true, attrs: 'autocomplete="email"' })}
      ${LK.field('Téléphone', 'phone', { type: 'tel', value: p.phone, attrs: 'autocomplete="tel"' })}
      <button class="btn primary full" type="submit">Enregistrer</button></form>
      <div class="panel between"><div><h3 style="margin:0">Supprimer mon compte</h3><p class="mut small">Efface votre profil, vos favoris, votre historique et vos adresses de cet appareil.</p></div><button type="button" class="btn danger" data-act="delete-account">${icon('trash')}Supprimer</button></div>`;
  },
  favoris() {
    const list = U().favorites.map(visible).filter(Boolean);
    return html`${h1('Mes favoris', LK.plural(list.length, 'commerce'))}${list.length ? grid(list) : empty('heart', 'Touchez le cœur d’un commerce pour le retrouver ici.')}`;
  },
  historique() {
    const hist = U().history;
    const shops = hist.shops.map(visible).filter(Boolean);
    const lines = (kind, list, label, href) => list.length ? list.map(x => html`<div class="between" style="padding:9px 0;border-bottom:1px solid var(--line)"><a href="${href(x)}">${label(x)}</a><button type="button" class="btn icon sm" data-act="forget" data-kind="${kind}" data-value="${x}" aria-label="Retirer">${icon('x')}</button></div>`) : html`<p class="mut small">Rien pour le moment.</p>`;
    return html`<div class="between">${h1('Mon historique', U().prefs.history === false && 'L’enregistrement est désactivé dans vos préférences.')}<button type="button" class="btn sm danger" data-act="clear-history">${icon('trash')}Tout effacer</button></div>
      <div class="panel"><h3>Commerces consultés</h3>${shops.length ? html`<div class="results l">${shops.map(s => LK.rowCard(s))}</div>` : html`<p class="mut small">Rien pour le moment.</p>`}</div>
      <div class="panel"><h3>Recherches</h3>${lines('searches', hist.searches, x => x, x => LK.url('decouvrir', { q: x }))}</div>
      <div class="panel"><h3>Villes</h3>${lines('cities', hist.cities, x => LK.city(x).name, x => LK.url('villes/' + x))}</div>`;
  },
  adresses() {
    const list = U().addresses;
    const around = a => a.lat != null ? LK.url('decouvrir', { lat: a.lat, lng: a.lng }) : (() => { const c = LK.db.cities.find(c => LK.norm(c.name) === LK.norm(a.city)); return c ? LK.url('decouvrir', { city: c.id, sort: 'distance' }) : ''; })();
    return html`<div class="between">${h1('Mes adresses', 'Pour chercher autour d’un lieu.')}<button type="button" class="btn primary" data-act="edit-address">${icon('plus')}Ajouter</button></div>
      ${list.length ? html`<div class="grid">${list.map(a => { const to = around(a); return html`<div class="panel stack" style="align-content:start"><div class="row">${icon(a.type === 'Domicile' ? 'home' : a.type === 'Travail' ? 'store' : 'pin')}<h3 style="margin:0">${a.label}</h3></div><p class="mut">${a.street}<br>${a.zip} ${a.city}</p>
        <div class="row">${to ? html`<a class="btn sm primary" href="${to}">${icon('search')}Chercher autour</a>` : html`<span class="small mut">Ville pas encore couverte.</span>`}<button type="button" class="btn sm" data-act="edit-address" data-id="${a.id}">${icon('edit')}Modifier</button><button type="button" class="btn icon sm danger" data-act="del-address" data-id="${a.id}" aria-label="Supprimer">${icon('trash')}</button></div></div>`; })}</div>` : empty('pin', 'Ajoutez votre domicile ou votre travail.', html`<button type="button" class="btn primary" data-act="edit-address">Ajouter une adresse</button>`)}`;
  },
  notifications() {
    const list = notifications(), read = U().read;
    return html`<div class="between">${h1('Notifications', 'Calculées sur cet appareil : aucun e-mail ni notification système dans la démonstration.')}<button type="button" class="btn sm" data-act="read-all">${icon('check')}Tout marquer lu</button></div>
      ${list.length ? html`<div class="stack">${list.map(n => html`<a class="panel row" style="flex-wrap:nowrap;${read.includes(n.id) ? 'opacity:.6' : 'border-color:var(--lilac)'}" href="${n.href}" data-read="${n.id}">${icon(n.ic)}<span style="min-width:0"><strong>${n.title}</strong><br><span class="small mut">${n.text}</span></span>${!read.includes(n.id) && html`<span class="badge premium" style="margin-left:auto">Nouveau</span>`}</a>`)}</div>` : empty('bell', 'Aucune notification avec vos réglages actuels.', html`<a class="btn" href="#preferences">Voir mes préférences</a>`)}`;
  },
  preferences() {
    const p = U().prefs;
    return html`${h1('Préférences')}<form class="stack" data-form="prefs">
      <div class="panel"><h3>Catégories préférées</h3><div class="grid tight">${LK.categories().map(c => LK.check(c.name, 'cats', p.cats.includes(c.id), { value: c.id }))}</div></div>
      <div class="panel"><h3>Villes</h3><div class="grid tight">${LK.db.cities.map(c => LK.check(c.name, 'cities', p.cities.includes(c.id), { value: c.id }))}</div></div>
      <div class="panel"><h3>Notifications</h3>${LK.check('Nouveaux commerces', 'new', p.notif.new)}${LK.check('Promotions', 'promo', p.notif.promo)}${LK.check('Actualités de mes favoris', 'news', p.notif.news)}</div>
      <div class="panel"><h3>Confidentialité</h3>${LK.check('Mémoriser mon historique sur cet appareil', 'history', p.history !== false)}<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-act="export-me">${icon('download')}Exporter mes données</button></div></div>
      <button class="btn primary" type="submit">Enregistrer mes préférences</button></form>`;
  }
};

const items = [['accueil', 'Tableau de bord', 'home'], ['profil', 'Profil', 'user'], ['favoris', 'Favoris', 'heart'], ['historique', 'Historique', 'clock'], ['adresses', 'Adresses', 'pin'], ['notifications', 'Notifications', 'bell'], ['preferences', 'Préférences', 'settings']];
let space;
const who = () => logged()
  ? html`<div class="row"><span class="logo">${LK.initials(U().profile.first + ' ' + U().profile.last)}</span><span><strong>${U().profile.first}</strong><br><button type="button" class="small mut" data-act="logout" style="background:none;border:0;cursor:pointer;text-decoration:underline">Se déconnecter</button></span></div>`
  : html`<strong>Invité</strong>`;
const gate = () => html`<div class="demo-note">${icon('user')}<span>Vous n’êtes pas connecté : ces informations restent sur cet appareil. <a href="${LK.url('connexion')}" style="text-decoration:underline">Se connecter ou créer un compte</a></span></div>`;
space = LK.space(main, {
  items: logged() ? items : items.filter(i => ['favoris', 'historique'].includes(i[0])),
  who: who(),
  render: key => html`${!logged() && gate()}${logged() && key === 'accueil' && html`<div class="row" style="justify-content:flex-end"><button type="button" class="btn sm" data-act="logout">${icon('logout')}Se déconnecter</button></div>`}${V[key]()}`,
  after: (key, view) => {
    const n = D.querySelector('.side nav a[data-k=notifications]');
    if (n) { const c = unread(); let b = n.querySelector('.badge'); if (!b && c) { b = D.createElement('span'); b.className = 'badge offer'; n.append(b); } if (b) { if (c) b.textContent = c; else b.remove(); } }
    view.querySelectorAll('[data-read]').forEach(a => a.addEventListener('click', () => { if (!U().read.includes(a.dataset.read)) { U().read.push(a.dataset.read); LK.save(); } }));
    if (!view.querySelector('h1')) view.insertAdjacentHTML('afterbegin', '<h1 class="hide">Mon espace</h1>');
  }
});
D.addEventListener('lk:fav', () => { if (location.hash === '#favoris') setTimeout(space.refresh, 250); });

/* ---------- actions ---------- */
LK.forms.profile = d => {
  Object.assign(U().profile, { first: d.first, last: d.last, email: d.email, phone: d.phone });
  const c = LK.db.clients.find(c => c.id === LK.db.session.userId); if (c) Object.assign(c, { first: d.first, last: d.last, email: d.email });
  if (LK.save()) LK.toast('Profil enregistré');
};
LK.forms.prefs = (d, form, fd) => {
  const p = U().prefs;
  p.cats = fd.getAll('cats'); p.cities = fd.getAll('cities');
  p.notif = { new: !!d.new, promo: !!d.promo, news: !!d.news }; p.history = !!d.history;
  if (LK.save()) { LK.toast('Préférences enregistrées'); space.refresh(); }
};
Object.assign(LK.actions, {
  forget(el) { const h = U().history; h[el.dataset.kind] = h[el.dataset.kind].filter(x => x !== el.dataset.value); LK.save(); space.refresh(); },
  async 'clear-history'() { if (await LK.confirm('Effacer tout votre historique ?', 'Effacer')) { U().history = { searches: [], shops: [], cities: [] }; LK.save(); space.refresh(); LK.toast('Historique effacé'); } },
  'read-all'() { U().read = [...new Set([...U().read, ...notifications().map(n => n.id)])]; LK.save(); space.refresh(); },
  async 'delete-account'() {
    if (!await LK.confirm('Supprimer définitivement votre compte de démonstration et ses données sur cet appareil ?', 'Supprimer')) return;
    LK.db.clients = LK.db.clients.filter(c => c.id !== LK.db.session.userId);
    LK.db.user = LK.clone(window.LK_SEED.user);
    LK.actions.logout();
  },
  'export-me'() {
    const text = JSON.stringify(U(), null, 2);
    const m = LK.modal('Mes données', html`${LK.field('Contenu enregistré sur cet appareil', 'data', { type: 'textarea', value: text, attrs: 'readonly rows="10"' })}<a class="btn primary" download="mes-donnees-lokup.json" href="data:application/json;charset=utf-8,${encodeURIComponent(text)}">${icon('download')}Télécharger</a><button type="button" class="btn" data-copy>${icon('copy')}Copier</button>`);
    m.el.querySelector('[data-copy]').addEventListener('click', () => navigator.clipboard.writeText(text).then(() => LK.toast('Copié'), () => LK.toast('Copie refusée : sélectionnez le texte.', true)));
  },
  'edit-address'(el) {
    const a = U().addresses.find(x => x.id === el.dataset.id) || { id: '', type: 'Domicile', label: '', street: '', zip: '', city: '' };
    let pos = a.lat != null ? { lat: a.lat, lng: a.lng } : null;
    const m = LK.modal(a.id ? 'Modifier l’adresse' : 'Nouvelle adresse', html`<form class="form-grid" data-form="address">
      ${LK.field('Type', 'type', { type: 'select', value: a.type, options: [['Domicile', 'Domicile'], ['Travail', 'Travail'], ['Autre', 'Autre'], ['Personnalisée', 'Personnalisée']] })}
      ${LK.field('Nom (facultatif)', 'label', { value: a.label, placeholder: 'Ex. Chez mes parents' })}
      ${LK.field('Adresse', 'street', { value: a.street, required: true, full: true, attrs: 'autocomplete="street-address"' })}
      ${LK.field('Code postal', 'zip', { value: a.zip, required: true, attrs: 'data-zip inputmode="numeric" autocomplete="postal-code"' })}
      ${LK.field('Ville', 'city', { value: a.city, required: true, attrs: 'autocomplete="address-level2"' })}
      <button type="button" class="btn full" data-pos>${icon('locate')}${pos ? 'Position mémorisée' : 'Associer ma position actuelle'}</button>
      <button class="btn primary full" type="submit">Enregistrer</button></form>`);
    m.el.querySelector('[data-pos]').addEventListener('click', async e => { const b = e.currentTarget; try { pos = await LK.locate(); b.textContent = 'Position mémorisée'; } catch (err) { LK.toast(err.message, true); } });
    LK.forms.address = d => {
      const item = Object.assign({ id: a.id || LK.uid('a') }, d, { label: d.label || d.type }, pos || {});
      const list = U().addresses, i = list.findIndex(x => x.id === a.id);
      if (i < 0) list.push(item); else list[i] = item;
      if (LK.save()) { m.close(); space.refresh(); LK.toast('Adresse enregistrée'); }
    };
  },
  async 'del-address'(el) { if (await LK.confirm('Supprimer cette adresse ?', 'Supprimer')) { U().addresses = U().addresses.filter(a => a.id !== el.dataset.id); LK.save(); space.refresh(); } }
});
LK.mount(main);
})();
