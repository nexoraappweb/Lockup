/* LOKUP — espace commerçant (démonstration locale) */
(function () {
const LK = window.LK, H = LK.html, db = () => LK.db, main = LK.shell({ space: 'pro' });
const s = () => LK.shop(db().session.shopId);
if (db().session.role !== 'merchant' || !s()) { main.innerHTML = String(H`<div class="wrap empty"><h1>Espace réservé aux commerçants</h1><a class="btn primary" href="${LK.url('connexion')}">Se connecter</a></div>`); return; }
const TABS = { bord: 'Tableau de bord', fiche: 'Ma fiche', medias: 'Photos et vidéos', carte: 'Carte et prestations', horaires: 'Horaires', promos: 'Promotions', abo: 'Abonnement' };
const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
let tab, days = 30;
const plan = () => LK.plan(s().plan), vids = () => db().videos.filter(v => v.shopId === s().id), promos = () => db().promos.filter(p => p.shopId === s().id), active = () => promos().filter(p => p.status === 'active').length;
const field = (k, l, v, req) => H`<label class="field">${l}<input name="${k}" value="${v || ''}" ${req && 'required'}></label>`;
const select = (k, l, list) => H`<label class="field">${l}<select name="${k}">${list.map(c => H`<option value="${c.id}" ${c.id === s()[k] && 'selected'}>${c.name}</option>`)}</select></label>`;
const file = (l, attr, type = 'image') => H`<label class="field">${l}<input type="file" accept="${type}/*" ${LK.raw(attr)}></label>`;
const btn = (a, id, l) => H`<button class="btn sm" data-a="${a}" data-id="${id}">${l}</button>`;
const hm = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const upsell = what => { LK.modal('Limite de votre formule', H`<p>La formule ${plan().name} ne permet pas d’ajouter plus de ${what}. Une formule supérieure augmente cette limite.</p><a class="btn primary" href="#abo" data-close>Découvrir les formules</a>`); };
const views = {
  bord: () => { const st = Object.entries(db().stats[s().id] || {}).sort().slice(-days).map(x => x[1]), sum = k => st.reduce((n, d) => n + (d[k] || 0), 0), basic = plan().stats === 'basic';
    const keys = [['view', 'Vues de la fiche'], ['fav', 'Favoris'], ['phone', 'Clics téléphone'], ...(basic ? [] : [['social', 'Clics réseaux'], ['route', 'Clics itinéraire'], ['photo', 'Vues des photos'], ['video', 'Vues des vidéos']])];
    const c = [s().short, s().description, s().address, s().phone, s().website, s().logo, s().photos.length, (s().menu || []).length], pct = Math.round(c.filter(Boolean).length / c.length * 100), max = Math.max(1, ...keys.map(k => sum(k[0])));
    return H`<p class="mut">Formule ${plan().name}. Fiche ${s().status === 'published' ? 'publiée' : 'non publiée'}. Chiffres de démonstration.</p>
      <label class="field">Période<select data-days>${[[7, '7 derniers jours enregistrés'], [30, '30 derniers jours enregistrés'], [365, 'Tout']].map(([n, l]) => H`<option value="${n}" ${n === days && 'selected'}>${l}</option>`)}</select></label>
      <div class="adm-kpis">${keys.slice(0, 3).map(([k, l], i) => H`<div class="panel" style="--i:${i}"><strong data-n="${sum(k)}">${sum(k)}</strong><span>${l}</span></div>`)}</div>
      <div class="panel"><h3>Fiche complétée à ${pct} %</h3><div class="adm-bar"><span></span><i><b style="width:${pct}%"></b></i></div></div>
      <div class="panel">${keys.map(([k, l]) => H`<div class="adm-bar"><span>${l}</span><i><b style="width:${sum(k) / max * 100}%"></b></i><strong>${sum(k)}</strong></div>`)}</div>
      ${basic && H`<p>Les statistiques détaillées sont réservées aux formules supérieures. <a href="#abo">Découvrir les formules</a></p>`}`; },
  fiche: () => H`<form class="panel" data-form="fiche">${field('name', 'Nom', s().name, true)}${select('catId', 'Catégorie', LK.categories())}${field('short', 'Description courte', s().short)}
    <label class="field">Description complète<textarea name="description" rows="5">${s().description}</textarea></label>${field('address', 'Adresse', s().address)}${field('zip', 'Code postal', s().zip)}${select('city', 'Ville', db().cities)}${field('phone', 'Téléphone', s().phone)}${field('website', 'Site internet', s().website)}
    ${['instagram', 'facebook', 'tiktok', 'whatsapp'].map(k => field('so_' + k, k, (s().socials || {})[k]))}<button class="btn primary">Enregistrer la fiche</button> <a class="btn" href="${LK.shopUrl(s(), { preview: 1 })}" target="_blank">Prévisualiser</a></form>`,
  medias: () => H`${file('Logo', 'data-up="logo"')}${file('Couverture', 'data-up="cover"')}<h3>Galerie (${s().photos.length} sur ${plan().photos})</h3>
    ${s().photos.map((id, i) => H`<article class="adm-row"><span class="thumb">${LK.img(id, 'Photo ' + (i + 1))}</span><div>${btn('cover', id, s().cover === id ? 'Photo principale' : 'Choisir comme principale')}${btn('up', id, 'Monter')}${btn('rm', id, 'Retirer')}</div></article>`)}${file('Ajouter une photo', 'data-up="photo"')}
    <h3>Vidéos (${vids().length} sur ${plan().videos})</h3>${vids().map(v => H`<article class="adm-row"><span class="thumb">${LK.img(v.poster, v.title)}</span><strong class="grow">${v.title}</strong><div>${btn('play', v.id, 'Voir')}${btn('pub', v.id, v.status === 'published' ? 'Dépublier' : 'Publier')}${btn('vdel', v.id, 'Supprimer')}</div></article>`)}
    <form class="panel" data-form="video">${field('title', 'Titre', '', true)}${field('desc', 'Description', '')}${file('Vidéo', 'name="file" required', 'video')}${file('Miniature', 'name="poster"')}<button class="btn primary">Ajouter la vidéo</button></form>`,
  carte: () => H`<form class="panel" data-form="menu"><p class="mut">« # Titre » crée une section. Puis une ligne par article : nom | prix | description. L’ordre des lignes est l’ordre d’affichage.</p>
    <label class="field">${['restaurants', 'fast-foods', 'pizzerias', 'food-trucks'].includes(s().catId) ? 'Menu' : 'Prestations et produits'}<textarea name="menu" rows="16">${(s().menu || []).map(x => '# ' + x.section + '\n' + x.items.map(i => [i.name, i.price, i.desc].join(' | ')).join('\n')).join('\n')}</textarea></label><button class="btn primary">Enregistrer</button></form>`,
  horaires: () => H`<form class="panel" data-form="hours"><p class="mut">Exemple : 12:00-14:30, 19:00-22:30. Laissez vide pour un jour fermé.</p>${[1, 2, 3, 4, 5, 6, 0].map(d => field('d' + d, DAYS[d], (s().hours[d] || []).map(r => r.map(hm).join('-')).join(', ')))}<button class="btn primary">Enregistrer les horaires</button></form>`,
  promos: () => H`${promos().map(p => H`<article class="adm-row"><div><strong>${p.title}</strong><small>${p.status === 'active' ? 'Active' : 'Inactive'}, jusqu’au ${LK.date(p.until)}</small></div><div>${btn('ptog', p.id, p.status === 'active' ? 'Désactiver' : 'Activer')}${btn('pdel', p.id, 'Supprimer')}</div></article>`)}
    <form class="panel" data-form="promo">${field('title', 'Titre', '', true)}${field('desc', 'Description', '', true)}<label class="field">Début<input type="date" name="from" required></label><label class="field">Fin<input type="date" name="until" required></label>${file('Image', 'name="image"')}<button class="btn primary">Créer la promotion</button></form>`,
  abo: () => H`<div class="adm-grid">${db().plans.map(p => H`<div class="panel"><h3>${p.name}${p.id === s().plan && ' (votre formule)'}</h3><p>${p.price}</p><ul>${p.perks.map(x => H`<li>${x}</li>`)}</ul><p class="mut">Photos : ${p.photos}. Vidéos : ${p.videos}. Promotions : ${p.promos}.</p>${p.id !== s().plan && btn('ask', p.id, 'Demander cette formule')}</div>`)}</div>`
};
function draw() {
  tab = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'bord';
  main.innerHTML = String(H`<div class="wrap adm pro"><nav aria-label="Espace commerçant">${Object.entries(TABS).map(([k, l]) => H`<a class="btn ${k === tab && 'primary'}" href="#${k}">${l}</a>`)}</nav><section><h1>${tab === 'bord' ? s().name : TABS[tab]}</h1>${views[tab]()}</section></div>`);
  LK.mount(main);
}
main.addEventListener('click', async e => {
  const b = e.target.closest('button[data-a]'); if (!b) return; const { a, id } = b.dataset, x = s();
  if (a === 'play') return LK.play([id], id);
  if (a === 'cover') x.cover = id;
  if (a === 'up') { const i = x.photos.indexOf(id); if (i > 0) [x.photos[i - 1], x.photos[i]] = [x.photos[i], x.photos[i - 1]]; }
  if (a === 'rm') { x.photos = x.photos.filter(p => p !== id); if (x.cover === id) x.cover = ''; }
  if (a === 'pub') { const v = LK.video(id); v.status = v.status === 'published' ? 'draft' : 'published'; }
  if (a === 'vdel') { if (!await LK.confirm('Supprimer cette vidéo ?', 'Supprimer')) return; db().videos = db().videos.filter(v => v.id !== id); }
  if (a === 'ptog') { const p = promos().find(p => p.id === id); if (p.status !== 'active' && active() >= plan().promos) return upsell('promotions'); p.status = p.status === 'active' ? 'inactive' : 'active'; }
  if (a === 'pdel') db().promos = db().promos.filter(p => p.id !== id);
  if (a === 'ask') { db().leads.push({ id: LK.uid('l'), type: 'upgrade', shopId: x.id, plan: id, date: LK.today() }); LK.toast('Demande enregistrée'); }
  LK.save(); draw();
});
main.addEventListener('change', async e => {
  const el = e.target; if ('days' in el.dataset) { days = +el.value; return draw(); }
  const k = el.dataset.up, f = k && el.files[0]; if (!f) return;
  const x = s(); if (k === 'photo' && x.photos.length >= plan().photos) return upsell('photos');
  try { const m = await LK.upload(f, { shopId: x.id }); if (k === 'photo') x.photos.push(m.id); else x[k] = m.id; if (LK.save()) draw(); } catch (err) { LK.toast(err.message, true); }
});
main.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.form, v = Object.fromEntries(new FormData(e.target)), x = s(), up = async o => o.size ? (await LK.upload(o, { shopId: x.id })).id : '';
  try {
    if (f === 'fiche') { x.socials = x.socials || {}; Object.keys(v).forEach(k => { if (k.startsWith('so_')) x.socials[k.slice(3)] = v[k]; else x[k] = v[k]; }); }
    if (f === 'hours') x.hours = Object.fromEntries(DAYS.map((_, d) => [d, [...v['d' + d].matchAll(/(\d{1,2}):(\d\d)\s*-\s*(\d{1,2}):(\d\d)/g)].map(m => [m[1] * 60 + +m[2], m[3] * 60 + +m[4]])]));
    if (f === 'menu') { const old = (x.menu || []).flatMap(c => c.items), out = [];
      v.menu.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => { if (l[0] === '#') return out.push({ section: l.slice(1).trim(), items: [] }); if (!out.length) out.push({ section: 'Carte', items: [] }); const [name, price = '', desc = ''] = l.split('|').map(t => t.trim()); out[out.length - 1].items.push({ ...old.find(o => o.name === name), name, price, desc }); });
      x.menu = out; }
    if (f === 'video') { if (vids().length >= plan().videos) return upsell('vidéos'); const mediaId = await up(v.file); db().videos.push({ id: LK.uid('vid'), title: v.title, desc: v.desc, mediaId, poster: await up(v.poster), shopId: x.id, catId: x.catId, type: 'plat', status: 'published', featured: false, position: db().videos.length }); }
    if (f === 'promo') { if (active() >= plan().promos) return upsell('promotions'); if (v.until < v.from) return LK.toast('La date de fin précède le début.', true); db().promos.push({ ...v, image: await up(v.image), id: LK.uid('pr'), shopId: x.id, status: 'active' }); }
    if (LK.save()) { draw(); LK.toast('Enregistré'); }
  } catch (err) { LK.toast(err.message, true); }
});
addEventListener('hashchange', draw); draw();
})();
