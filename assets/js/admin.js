/* LOKUP — administration (démonstration locale, pas une sécurité de production) */
(function () {
const LK = window.LK, H = LK.html, db = () => LK.db;
const main = LK.shell({ space: 'admin' });
if (db().session.role !== 'admin') {
  main.innerHTML = String(H`<section class="sec"><div class="wrap empty"><h1>Accès réservé à l’administrateur</h1><a class="btn primary" href="${LK.url('connexion')}">Se connecter</a></div></section>`);
  return;
}
const ST = { published: 'Publié', pending: 'En attente', suspended: 'Suspendu' };
const TABS = { dash: 'Tableau de bord', shops: 'Commerces', plans: 'Formules' };
const f = { q: '', catId: '', city: '', plan: '', status: '' };
let tab = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'dash';
const opts = (list, cur) => list.map(([v, l]) => H`<option value="${v}" ${v === cur && 'selected'}>${l}</option>`);
const names = k => db()[k].map(x => [x.id, x.name]);
const bars = (title, rows) => { const max = Math.max(1, ...rows.map(r => r[1]));
  return H`<div class="panel"><h3>${title}</h3>${rows.map(([l, n]) => H`<div class="adm-bar"><span>${l}</span><i><b style="width:${n / max * 100}%"></b></i><strong>${n}</strong></div>`)}</div>`; };
const count = (k, v) => db().shops.filter(s => s[k] === v).length;

const views = {
  dash: () => H`<div class="adm-kpis">${[['Commerces', db().shops.length], ['En attente', count('status', 'pending')], ['Vidéos publiées', db().videos.filter(v => v.status === 'published').length], ['Photos', db().shops.reduce((n, s) => n + s.photos.length, 0)]]
    .map(([l, n], i) => H`<div class="panel" style="--i:${i}"><strong data-n="${n}">${n}</strong><span>${l}</span></div>`)}</div>
    <div class="adm-grid">${bars('Par formule', db().plans.map(p => [p.name, count('plan', p.id)]))}${bars('Par ville', db().cities.map(c => [c.name, count('city', c.id)]))}${bars('Par catégorie', db().categories.map(c => [c.name, count('catId', c.id)]).filter(r => r[1]))}
    <div class="panel"><h3>Derniers commerces inscrits</h3>${db().shops.slice(-5).reverse().map(s => H`<p><button class="btn sm" data-edit="${s.id}">${s.name}</button></p>`)}</div></div>`,
  shops: () => H`<div class="adm-tools field"><input type="search" data-f="q" placeholder="Rechercher un établissement" aria-label="Rechercher" value="${f.q}">
    ${[['catId', 'Catégories', names('categories')], ['city', 'Villes', names('cities')], ['plan', 'Formules', names('plans')], ['status', 'Statuts', Object.entries(ST)]]
      .map(([k, l, o]) => H`<select data-f="${k}" aria-label="${l}">${opts([['', l], ...o], f[k])}</select>`)}
    <button class="btn primary" data-edit="">Ajouter un commerce</button></div><div id="list">${list()}</div>`,
  plans: () => H`<div class="adm-grid">${db().plans.map(p => H`<form class="panel" data-plan="${p.id}">
    ${[['name', 'Nom'], ['price', 'Prix indicatif'], ['photos', 'Photos autorisées'], ['videos', 'Vidéos autorisées'], ['promos', 'Promotions autorisées']].map(([k, l]) => H`<label class="field">${l}<input name="${k}" required value="${p[k]}" type="${typeof p[k] === 'number' ? 'number' : 'text'}" min="0"></label>`)}
    <label class="field">Avantages (un par ligne)<textarea name="perks" rows="5">${p.perks.join('\n')}</textarea></label>
    ${[['sponsored', 'Mise en avant sponsorisée'], ['premiumSections', 'Sections Premium']].map(([k, l]) => H`<p><label><input type="checkbox" name="${k}" ${p[k] && 'checked'}> ${l}</label></p>`)}
    <button class="btn primary">Enregistrer</button></form>`)}</div>`
};
function list() {
  const r = db().shops.filter(s => LK.norm(s.name).includes(LK.norm(f.q)) && ['catId', 'city', 'plan', 'status'].every(k => !f[k] || s[k] === f[k]));
  return r.length ? r.map((s, i) => H`<article class="adm-row" style="--i:${Math.min(i, 10)}"><div><strong>${s.name}</strong><small>${LK.cat(s.catId).single}, ${LK.city(s.city).name}. ${LK.plan(s.plan).name}. ${ST[s.status] || s.status}</small></div>
    <div><button class="btn sm" data-edit="${s.id}">Modifier</button><button class="btn sm" data-toggle="${s.id}">${s.status === 'published' ? 'Suspendre' : 'Valider'}</button><button class="btn sm danger" data-del="${s.id}">Supprimer</button></div></article>`)
    : H`<p class="empty">Aucun commerce ne correspond à ces filtres.</p>`;
}
function draw() {
  main.innerHTML = String(H`<div class="wrap adm"><nav aria-label="Administration">${Object.entries(TABS).map(([k, l]) => H`<a class="btn ${k === tab && 'primary'}" href="#${k}">${l}</a>`)}</nav><section><h1>${TABS[tab]}</h1>${views[tab]()}</section></div>`);
  if (!LK.reduced) main.querySelectorAll('[data-n]').forEach(el => { const n = +el.dataset.n, t0 = performance.now();
    const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / 700)); el.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}
function edit(id) {
  const s = LK.shop(id) || { name: '', catId: db().categories[0].id, city: db().cities[0].id, plan: 'starter', status: 'pending', photos: [] };
  const inp = (k, l) => H`<label class="field">${l}<input name="${k}" value="${s[k] || ''}" ${k === 'name' && 'required'}></label>`;
  const sel = (k, l, o) => H`<label class="field">${l}<select name="${k}">${opts(o, s[k])}</select></label>`;
  const m = LK.modal(id ? s.name : 'Nouveau commerce', H`<form>${inp('name', 'Nom')}${sel('catId', 'Catégorie', names('categories'))}${sel('city', 'Ville', names('cities'))}${inp('address', 'Adresse')}${inp('zip', 'Code postal')}${inp('phone', 'Téléphone')}${inp('website', 'Site internet')}${sel('plan', 'Formule', names('plans'))}${sel('status', 'Statut', Object.entries(ST))}<button class="btn primary">Enregistrer</button></form>`);
  m.el.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (id) Object.assign(s, v);
    else { const c = LK.city(v.city), nid = LK.uid('s'); db().shops.push(Object.assign({ id: nid, slug: LK.slug(v.name), static: false, demo: true, lat: c.lat, lng: c.lng, hood: '', socials: {}, photos: [], cover: '', logo: '', hours: LK.clone(db().shops[0].hours), services: [], short: '', description: '', menu: [] }, v)); }
    if (LK.save()) { m.close(); draw(); LK.toast('Commerce enregistré'); }
  };
}
main.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('edit' in d) edit(d.edit);
  if (d.toggle) { const s = LK.shop(d.toggle); s.status = s.status === 'published' ? 'suspended' : 'published'; LK.save(); draw(); }
  if (d.del && await LK.confirm('Supprimer définitivement ce commerce et ses vidéos ?', 'Supprimer')) {
    db().shops = db().shops.filter(s => s.id !== d.del); db().videos = db().videos.filter(v => v.shopId !== d.del); LK.save(); draw(); }
});
main.addEventListener('input', e => { const k = e.target.dataset.f; if (k) { f[k] = e.target.value; main.querySelector('#list').innerHTML = String(list()); } });
main.addEventListener('submit', e => {
  e.preventDefault();
  const p = LK.plan(e.target.dataset.plan), el = e.target.elements;
  ['name', 'price', 'photos', 'videos', 'promos'].forEach(k => p[k] = typeof p[k] === 'number' ? +el[k].value : el[k].value);
  p.perks = el.perks.value.split('\n').filter(Boolean); p.sponsored = el.sponsored.checked; p.premiumSections = el.premiumSections.checked;
  if (LK.save()) LK.toast('Formule enregistrée');
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS[h]) { tab = h; draw(); } });
draw();
})();
