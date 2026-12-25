/* LOKUP — espace client (démonstration locale) */
(function () {
const LK = window.LK, H = LK.html, db = () => LK.db, u = () => LK.db.user, main = LK.shell();
if (db().session.role !== 'client') { main.innerHTML = String(H`<div class="wrap empty"><h1>Espace réservé aux clients</h1><a class="btn primary" href="${LK.url('connexion')}">Se connecter</a></div>`); return; }
const TABS = { accueil: 'Accueil', favoris: 'Favoris', historique: 'Historique', adresses: 'Adresses', notifications: 'Notifications', profil: 'Profil et préférences' };
let tab, editing = '';
const shops = ids => ids.map(LK.shop).filter(s => s && s.status === 'published');
const field = (k, l, v, req) => H`<label class="field">${l}<input name="${k}" value="${v || ''}" ${req && 'required'}></label>`;
const rows = (list, empty) => list.length ? list.map((s, i) => H`<article class="adm-row" style="--i:${i}"><span class="thumb">${LK.img(LK.cover(s), s.name)}</span><div class="grow"><a href="${LK.shopUrl(s)}"><strong>${s.name}</strong></a><small>${LK.cat(s.catId).single}, ${LK.city(s.city).name}</small></div>${LK.favButton(s.id, 'btn icon sm')}</article>`) : H`<p class="mut">${empty}</p>`;
const notes = () => { const n = u().prefs.notif; return [
  ...(n.promo ? LK.published().flatMap(LK.shopPromos).filter(p => u().favorites.includes(p.shopId)).map(p => ({ id: p.id, t: p.title, s: LK.shop(p.shopId) })) : []),
  ...(n.new ? LK.published().slice(-3).map(s => ({ id: 'new-' + s.id, t: 'Nouveau sur LOKUP', s })) : [])]; };
const checks = (name, list, cur) => H`<p>${list.map(c => H`<label class="badge"><input type="checkbox" name="${name}" value="${c.id}" ${cur.includes(c.id) && 'checked'}> ${c.name}</label> `)}</p>`;
const NOTIF = [['new', 'Nouveaux commerces'], ['promo', 'Promotions'], ['news', 'Nouveautés']];
const views = {
  accueil: () => H`<div class="adm-kpis">${[['favoris', u().favorites.length, 'Favoris'], ['adresses', u().addresses.length, 'Adresses'], ['notifications', notes().filter(x => !u().read.includes(x.id)).length, 'Non lues']].map(([k, n, l], i) => H`<a class="panel" style="--i:${i}" href="#${k}"><strong>${n}</strong><span>${l}</span></a>`)}</div>
    <h3>Suggestions pour vous</h3>${rows(LK.published().filter(s => !u().favorites.includes(s.id) && (!u().prefs.cats.length || u().prefs.cats.includes(s.catId))).slice(0, 4), 'Choisissez d’autres catégories dans votre profil.')}
    <h3>Consultés récemment</h3>${rows(shops(u().history.shops).slice(0, 3), 'Vos visites apparaîtront ici.')}
    <h3>Nouveautés</h3>${rows(LK.published().slice(-3).reverse(), '')}
    <h3>Promotions</h3>${LK.published().flatMap(LK.shopPromos).map(p => H`<p><a href="${LK.shopUrl(LK.shop(p.shopId))}">${p.title}, ${LK.shop(p.shopId).name}</a></p>`)}`,
  favoris: () => rows(shops(u().favorites), 'Touchez le cœur d’un commerce pour le retrouver ici.'),
  historique: () => H`<h3>Commerces consultés</h3>${rows(shops(u().history.shops), 'Aucune visite pour le moment.')}
    ${[['searches', 'Recherches'], ['cities', 'Villes recherchées']].map(([k, l]) => H`<h3>${l}</h3><p>${u().history[k].map(v => H`<span class="badge">${k === 'cities' ? LK.city(v).name : v}</span> `)}</p>`)}<button class="btn sm danger" data-a="clear">Effacer l’historique</button>`,
  adresses: () => { const a = u().addresses.find(x => x.id === editing) || {}; return H`${u().addresses.map(x => { const c = db().cities.find(c => LK.norm(c.name) === LK.norm(x.city)); return H`<article class="adm-row"><div><strong>${x.label}${x.main && ' (principale)'}</strong><small>${x.address}, ${x.zip} ${x.city}</small></div><div>${c && H`<a class="btn sm" href="${LK.url('villes/' + c.id)}">Commerces de la ville</a>`}${[['main', 'Principale'], ['edit', 'Modifier'], ['del', 'Supprimer']].map(([k, l]) => H`<button class="btn sm" data-a="${k}" data-id="${x.id}">${l}</button>`)}</div></article>`; })}
    <form class="panel" data-form="address"><h3>${a.id ? 'Modifier l’adresse' : 'Nouvelle adresse'}</h3>${[['label', 'Nom (Domicile, Travail…)'], ['address', 'Adresse'], ['zip', 'Code postal'], ['city', 'Ville']].map(([k, l]) => field(k, l, a[k], true))}<button class="btn primary">Enregistrer l’adresse</button></form>`; },
  notifications: () => notes().map((x, i) => { const read = u().read.includes(x.id); return H`<article class="adm-row" style="--i:${i}"><div>${read ? x.t : H`<strong>${x.t}</strong>`}<small><a href="${LK.shopUrl(x.s)}">${x.s.name}</a></small></div>${!read && H`<button class="btn sm" data-a="read" data-id="${x.id}">Marquer comme lue</button>`}</article>`; }),
  profil: () => H`<form class="panel" data-form="profile">${[['first', 'Prénom'], ['last', 'Nom'], ['email', 'E-mail'], ['phone', 'Téléphone'], ['city', 'Ville']].map(([k, l]) => field(k, l, u().profile[k]))}
    <h3>Catégories préférées</h3>${checks('cats', LK.categories(), u().prefs.cats)}<h3>Villes favorites</h3>${checks('cities', db().cities, u().prefs.cities)}
    <h3>Notifications</h3>${NOTIF.map(([k, l]) => H`<p><label><input type="checkbox" name="n_${k}" ${u().prefs.notif[k] && 'checked'}> ${l}</label></p>`)}<button class="btn primary">Enregistrer</button></form>
    <button class="btn" data-act="logout">Se déconnecter</button> <button class="btn danger" data-a="wipe">Supprimer mon compte de démonstration</button>`
};
function draw() {
  tab = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'accueil';
  main.innerHTML = String(H`<div class="wrap adm cli"><nav aria-label="Mon espace">${Object.entries(TABS).map(([k, l]) => H`<a class="btn ${k === tab && 'primary'}" href="#${k}">${l}</a>`)}</nav><section><h1>${tab === 'accueil' ? 'Bonjour ' + (u().profile.first || '') : TABS[tab]}</h1>${views[tab]()}</section></div>`);
  LK.mount(main);
}
main.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'fav') return setTimeout(draw);
  const { a, id } = b.dataset; if (!a) return;
  if (a === 'clear') u().history = { searches: [], shops: [], cities: [] };
  if (a === 'edit') editing = id;
  if (a === 'main') u().addresses.forEach(x => x.main = x.id === id);
  if (a === 'del') u().addresses = u().addresses.filter(x => x.id !== id);
  if (a === 'read') u().read.push(id);
  if (a === 'wipe') { if (!await LK.confirm('Effacer profil, favoris, adresses et historique ?', 'Supprimer')) return; db().user = LK.clone(window.LK_SEED.user); db().session.role = 'guest'; LK.save(); location.href = LK.url(); return; }
  LK.save(); draw();
});
main.addEventListener('submit', e => {
  e.preventDefault(); const fd = new FormData(e.target), v = Object.fromEntries(fd);
  if (e.target.dataset.form === 'address') { const old = u().addresses.find(x => x.id === editing); old ? Object.assign(old, v) : u().addresses.push({ id: LK.uid('a'), main: !u().addresses.length, ...v }); editing = ''; }
  else { ['first', 'last', 'email', 'phone', 'city'].forEach(k => u().profile[k] = v[k]); u().prefs.cats = fd.getAll('cats'); u().prefs.cities = fd.getAll('cities'); NOTIF.forEach(([k]) => u().prefs.notif[k] = fd.has('n_' + k)); }
  if (LK.save()) { draw(); LK.toast('Enregistré'); }
});
addEventListener('hashchange', draw); draw();
})();
