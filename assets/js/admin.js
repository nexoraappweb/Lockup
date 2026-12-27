/* LOKUP — administration (modifie les données de ce navigateur ; « Publier pour tous » exporte data.js) */
(function () {
'use strict';
const LK = window.LK, { html, raw, icon } = LK, D = document;
const main = LK.shell({ space: 'admin' });
main.innerHTML = String(html`<section class="sec"><div class="wrap" style="max-width:520px"><div class="empty">${icon('lock')}<h1 style="font-size:1.6rem">Administration fermée</h1><p class="mut">Accès réservé à un compte administrateur vérifié en ligne.</p></div><div data-admin-login></div></div></section>`);
/* Appelé uniquement par sync.js après contrôle du compte dans lk_admins. */
LK.openAdmin = () => {
delete LK.openAdmin;
let space;
const db = () => LK.db;
const save = msg => { if (LK.save()) { if (msg) LK.toast(msg); space.refresh(); return true; } return false; };
const log = text => db().activity.unshift({ ts: new Date().toISOString(), text });
const h1 = (t, sub, action) => html`<div class="between"><div><h1>${t}</h1>${sub && html`<p class="mut">${sub}</p>`}</div>${action}</div>`;
const btn = (act, id, label, ic, cls = '') => html`<button type="button" class="btn sm ${cls}" data-act="${act}" data-id="${id}">${ic && icon(ic)}${label}</button>`;
const ib = (act, id, ic, label, cls = '') => html`<button type="button" class="btn icon sm ${cls}" data-act="${act}" data-id="${id}" aria-label="${label}" title="${label}">${icon(ic)}</button>`;
const badge = (t, c) => html`<span class="badge ${c}">${t}</span>`;
const STATUS = { published: ['Publiée', 'ok'], suspended: ['Suspendue', 'bad'], draft: ['Brouillon', 'warn'], pending: ['En attente', 'warn'] };
const catOpts = () => db().categories.map(c => [c.id, c.single]);
const cityOpts = () => db().cities.map(c => [c.id, c.name]);
const planOpts = () => db().plans.map(p => [p.id, p.name]);
const shopOpts = () => db().shops.map(s => [s.id, s.name]);
const shopName = id => (LK.shop(id) || { name: '—' }).name;
const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
const hbar = (l, n, max) => html`<div class="hbar"><span>${l}</span><div class="progress"><i style="width:${max ? n / max * 100 : 0}%"></i></div><b>${n}</b></div>`;
const ask = async (text, fn, yes = 'Supprimer') => { if (await LK.confirm(text, yes)) fn(); };
function formModal(title, fields, onSubmit, label = 'Enregistrer') {
  const m = LK.modal(title, html`<form class="form-grid" data-form="adm">${fields}<button class="btn primary full" type="submit">${label}</button></form>`, { wide: true });
  LK.forms.adm = async (d, form, fd) => { if (await onSubmit(d, fd, form) === false) return; m.close(); save('Enregistré'); };
  return m;
}
const move = (list, i, d) => { const j = i + d; if (i < 0 || j < 0 || j >= list.length) return false; [list[i], list[j]] = [list[j], list[i]]; return true; };
const uniqueMedia = kind => { const seen = new Set(); return db().media.filter(m => m.kind === kind && m.status === 'approved' && !seen.has(m.ref) && seen.add(m.ref)); };
const picker = (name, selected, type = 'checkbox') => html`<div class="picks full">${uniqueMedia('image').sort((a, b) => selected.includes(b.ref) - selected.includes(a.ref)).map(m => html`<label class="pick" title="${m.name}">${LK.img(m.ref, m.name, { badge: false })}<input type="${type}" name="${name}" value="${m.ref}" ${selected.includes(m.ref) && raw('checked')} aria-label="${m.name}"></label>`)}</div>`;
const searchBox = (value, ph) => html`<input class="input" type="search" data-search value="${value}" placeholder="${ph}" aria-label="${ph}">`;
let query = '';

/* ---------- commerces ---------- */
function shopForm(s, lead) {
  const isNew = !s;
  s = s || { name: lead ? lead.name : '', catId: (lead && lead.cat) || 'restaurants', city: (lead && (db().cities.find(c => LK.norm(c.name) === LK.norm(lead.city)) || {}).id) || 'grenoble', zip: '', address: '', phone: lead ? lead.phone : '', short: '', description: '', plan: (lead && lead.plan) || 'starter', status: 'draft', verified: false, coup: false, priority: 0, demo: true };
  formModal(isNew ? 'Ajouter un commerce' : 'Modifier ' + s.name, html`
    ${LK.field('Nom', 'name', { value: s.name, required: true })}${LK.field('Spécialité', 'specialty', { value: s.specialty })}${LK.field('Titre de présentation (Business et Premium)', 'headline', { value: s.headline })}
    ${LK.field('Catégorie', 'catId', { type: 'select', value: s.catId, options: catOpts() })}
    ${LK.field('Adresse', 'address', { value: s.address, required: true, full: true })}
    ${LK.field('Code postal', 'zip', { value: s.zip, required: true, attrs: 'data-zip inputmode="numeric"' })}${LK.field('Ville', 'city', { type: 'select', value: s.city, options: cityOpts() })}
    ${LK.field('Latitude (facultatif)', 'lat', { value: s.lat, attrs: 'inputmode="decimal"' })}${LK.field('Longitude (facultatif)', 'lng', { value: s.lng, attrs: 'inputmode="decimal"' })}
    ${LK.field('Téléphone', 'phone', { type: 'tel', value: s.phone })}${LK.field('Formule', 'plan', { type: 'select', value: s.plan, options: planOpts() })}
    ${LK.field('Accroche', 'short', { value: s.short, required: true, full: true, attrs: 'maxlength="90"' })}
    ${LK.field('Description', 'description', { type: 'textarea', value: s.description, full: true })}
    ${LK.field('État de la fiche', 'status', { type: 'select', value: s.status, options: Object.entries(STATUS).map(([k, v]) => [k, v[0]]) })}
    ${LK.field('Priorité de mise en avant (0 à 5)', 'priority', { type: 'number', value: s.priority || 0, attrs: 'min="0" max="5"' })}
    <div class="full">${LK.check('Commerce vérifié', 'verified', s.verified)}${LK.check('Coup de cœur de l’équipe', 'coup', s.coup)}${LK.check('Fiche fictive de démonstration (décochez pour un vrai commerce)', 'demo', s.demo)}</div>`, d => {
    const city = LK.city(d.city), lat = parseFloat(String(d.lat).replace(',', '.')), lng = parseFloat(String(d.lng).replace(',', '.'));
    const data = { ...LK.geo.coords(d, s.city), name: d.name, catId: d.catId, specialty: d.specialty, headline: d.headline, address: d.address, zip: d.zip, city: d.city, phone: d.phone, plan: d.plan, short: d.short, description: d.description, status: d.status, priority: Math.max(0, Math.min(5, +d.priority || 0)), verified: !!d.verified, coup: !!d.coup, demo: !!d.demo,
      lat: isFinite(lat) && Math.abs(lat) <= 85 ? lat : city.lat + (Math.random() - .5) / 100, lng: isFinite(lng) && Math.abs(lng) <= 180 ? lng : city.lng + (Math.random() - .5) / 100 };
    if (isNew) {
      const id = LK.uid('s');
      db().shops.push(Object.assign({ id, slug: LK.slug(d.name), path: '', static: false, hood: '', website: '', socials: {}, hours: {}, logo: '', cover: '', photos: [], menu: [], products: [], infos: [], delivery: '', tags: [], accent: '#8baffa', createdAt: LK.today(), draft: null }, data));
      if (lead) lead.status = 'signé';
      log('Commerce ajouté : ' + d.name);
    } else {
      const t = LK.shop(s.id); Object.assign(t, data);
      /* Les champs imposés par l'administration priment sur un brouillon du commerçant. */
      if (t.draft) Object.keys(data).forEach(k => delete t.draft[k]);
      log('Fiche modifiée : ' + d.name);
    }
  });
}

/* ---------- contenus (CMS) ---------- */
const PAGES = { home: ['Accueil', ''], about: ['À propos', 'a-propos'], partner: ['Partenaire', 'partenaire'], discover: ['Découvrir', 'decouvrir'], categories: ['Catégories', 'categories'], cities: ['Villes', 'villes'], videos: ['Vidéos', 'videos'], contact: ['Contact', 'contact'] };
const TYPES = { nearby: 'Commerces à proximité', cities: 'Villes', hero: 'En-tête', problem: 'Problème', solution: 'Solution', categories: 'Catégories', shops: 'Sélection de commerces', videos: 'Vidéos', premium: 'Commerces Premium', new: 'Nouveaux commerces', promos: 'Promotions', steps: 'Étapes', partner: 'Devenir partenaire', cta: 'Appel à l’action', banner: 'Bannière', text: 'Texte et image', cards: 'Cartes', gallery: 'Galerie', plans: 'Formules', examples: 'Exemples de fiches', preview: 'Aperçu d’un commerce', faq: 'Questions fréquentes', leadform: 'Formulaire de demande' };
const ADDABLE = ['nearby', 'cities', 'shops', 'videos', 'promos', 'categories', 'premium', 'new', 'steps', 'cards', 'text', 'gallery', 'faq', 'cta'];
const HAS = { items: ['problem', 'solution', 'steps', 'cards', 'faq'], buttons: ['hero', 'shops', 'videos', 'partner', 'cta', 'banner'], images: ['hero', 'solution', 'cta', 'banner', 'text', 'gallery'], video: ['hero', 'banner', 'gallery'], source: ['nearby', 'categories', 'shops', 'videos', 'premium', 'new', 'promos', 'examples'] };
const ROUTES = [['', 'Accueil'], ['decouvrir', 'Découvrir'], ['categories', 'Catégories'], ['videos', 'Vidéos'], ['partenaire', 'Partenaire'], ['partenaire#demande', 'Demande de référencement'], ['a-propos', 'À propos'], ['contact', 'Contact'], ['retrouver', 'Retrouver un commerce'], ['#demande', 'Formulaire (même page)'], ['#formules', 'Formules (même page)']];
const dirty = () => JSON.stringify(db().cms.draft) !== JSON.stringify(db().cms.published);
function sectionForm(page, id) {
  const s = db().cms.draft[page].find(x => x.id === id), has = k => HAS[k].includes(s.type);
  const src = s.source || { mode: 'auto', limit: 8, ids: [] };
  const choices = s.type === 'videos' ? db().videos.map(v => [v.id, v.title + ' — ' + shopName(v.shopId)]) : s.type === 'categories' ? db().categories.map(c => [c.id, c.name]) : shopOpts();
  const manual = ['promos', 'categories', 'shops', 'videos', 'examples'].includes(s.type);
  const b = s.buttons || [];
  formModal(TYPES[s.type] || 'Section', html`
    ${s.type === 'hero' && LK.check('Afficher le grand logo', 'showLogo', s.showLogo !== false, { full: true })}
    ${LK.field('Petit titre', 'kicker', { value: s.kicker, full: true })}
    ${LK.field('Titre', 'title', { value: s.title, required: true })}${LK.field('Fin du titre (en couleur)', 'accent', { value: s.accent })}
    ${LK.field('Texte', 'text', { type: 'textarea', value: s.text, full: true })}
    ${has('items') && LK.field('Éléments : un par ligne, « Titre | Texte »', 'items', { type: 'textarea', full: true, value: (s.items || []).map(i => i.join(' | ')).join('\n') })}
    ${has('buttons') && [0, 1].map(i => html`${LK.field('Bouton ' + (i + 1) + ' : texte (vide = aucun)', 'bl' + i, { value: (b[i] || {}).label })}${LK.field('Bouton ' + (i + 1) + ' : destination', 'bh' + i, { type: 'select', value: (b[i] || {}).href || '', options: ROUTES })}`)}
    ${has('source') && LK.field('Nombre maximum', 'limit', { type: 'number', value: src.limit || 8, attrs: 'min="1" max="30"' })}
    ${has('source') && manual && LK.field('Choix des éléments', 'mode', { type: 'select', value: src.mode, options: [['auto', 'Automatique'], ['manual', 'Ma sélection']] })}
    ${s.type === 'shops' && LK.field('Filtre automatique', 'filter', { type: 'select', value: src.filter || '', options: [['', 'Aucun'], ['coup', 'Coups de cœur'], ['promo', 'Avec promotion'], ['new', 'Les plus récents'], ['premium', 'Premium']] })}
    ${s.type === 'shops' && LK.field('Limiter à une catégorie', 'catId', { type: 'select', value: src.catId || '', options: [['', 'Toutes'], ...db().categories.map(c => [c.id, c.name])] })}
    ${has('source') && manual && html`<fieldset class="full" style="border:1px solid var(--line);border-radius:14px;padding:10px;max-height:220px;overflow:auto"><legend class="small mut">Ma sélection</legend>${choices.map(([k, t]) => LK.check(t, 'ids', (src.ids || []).includes(k), { value: k }))}</fieldset>`}
    ${has('images') && html`<p class="full small mut">Images${s.type === 'text' || s.type === 'cta' ? ' (la première cochée est utilisée)' : ''}</p>${picker('images', s.images || [])}`}
    ${has('video') && LK.field('Vidéo', 'video', { type: 'select', full: true, value: s.video || '', options: [['', 'Aucune'], ...uniqueMedia('video').map(m => [m.ref, m.name])] })}`, (d, fd) => {
    if (s.type === 'hero') s.showLogo = !!d.showLogo;
    Object.assign(s, { kicker: d.kicker, title: d.title, accent: d.accent, text: d.text });
    if (has('items')) s.items = lines(d.items).map(l => { const i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
    if (has('buttons')) s.buttons = [0, 1].filter(i => d['bl' + i]).map(i => ({ label: d['bl' + i], href: d['bh' + i], style: i ? 'ghost' : 'primary' }));
    if (has('source')) s.source = { mode: d.mode || 'auto', limit: +d.limit || 8, ids: fd.getAll('ids'), filter: d.filter || '', catId: d.catId || '' };
    if (has('images')) s.images = fd.getAll('images');
    if (has('video')) s.video = d.video;
  }, 'Enregistrer dans le brouillon');
}

/* ---------- export / import ---------- */
/* Image allégée (1200 px, JPEG) pour que data.js reste raisonnable à charger. */
const blobData = async id => {
  const u = await LK.blobUrl(id); if (!u) return '';
  const bmp = await createImageBitmap(await (await fetch(u)).blob()), k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = D.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .72);
};
async function exportData() {
  const out = LK.clone(db()), seed = window.LK_SEED;
  /* Aucune donnée privée dans un fichier destiné à être public. */
  Object.assign(out, { clients: [], merchants: [], leads: [], activity: [], session: LK.clone(seed.session), user: LK.clone(seed.user), stats: seed.stats, rev: Date.now() });
  out.cms.history = []; out.cms.draft = LK.clone(out.cms.published);
  out.shops.forEach(s => { s.draft = null; });
  const skipped = new Set();
  for (const m of out.media) {
    if (!m.ref.startsWith('idb:')) continue;
    if (m.kind === 'image' && m.status === 'approved') {
      const data = await blobData(m.ref.slice(4)); if (!data) { skipped.add(m.ref); continue; }
      const old = m.ref; m.ref = data;
      ['published', 'draft'].forEach(k => Object.values(out.cms[k]).flat().forEach(s => { if (s.images) s.images = s.images.map(x => x === old ? data : x); }));
    } else skipped.add(m.ref);
  }
  const lost = new Set(out.media.filter(m => skipped.has(m.ref)).map(m => m.id));
  out.media = out.media.filter(m => !lost.has(m.id));
  out.videos = out.videos.filter(v => !lost.has(v.mediaId));
  out.shops.forEach(s => { s.photos = s.photos.filter(x => !lost.has(x)); });
  delete out.searches; delete out.geo;
  return { text: '/* Contenu LOKUP exporté depuis l’administration. JSON pur après le signe =. */\nwindow.LK_SEED = ' + JSON.stringify(out).replace(/<\//g, '<\\/') + ';\n', skipped: skipped.size };
}

/* ---------- vues ---------- */
const V = {
  tableau() {
    const d = db(), pub = LK.published(), pending = d.media.filter(m => m.status === 'pending').length, todo = d.leads.filter(l => l.status === 'à rappeler').length;
    const views = Object.values(d.stats).reduce((a, st) => a + Object.values(st).reduce((b, x) => b + (x.view || 0), 0), 0);
    const kpi = (v, l, to) => html`<a class="kpi" href="#${to}"><b data-count="${v}">${v}</b><span class="small mut">${l}</span></a>`;
    const byPlan = d.plans.map(p => [p.name, d.shops.filter(s => s.plan === p.id).length]);
    const byCat = d.categories.map(c => [c.name, d.shops.filter(s => s.catId === c.id).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    return html`${h1('Tableau de bord', 'Données de démonstration stockées dans ce navigateur.')}
      <div class="kpis">${kpi(d.clients.length, 'Clients', 'clients')}${kpi(d.merchants.length, 'Commerçants', 'commercants')}${kpi(pub.length, 'Commerces publiés', 'commerces')}${kpi(d.categories.length, 'Catégories', 'categories')}${kpi(pending, 'Médias à valider', 'moderation')}${kpi(todo, 'Demandes à rappeler', 'demandes')}${kpi(views, 'Vues (fictives)', 'commerces')}</div>
      <div class="panel"><h3>Abonnements</h3>${byPlan.map(([l, n]) => hbar(l, n, d.shops.length))}</div>
      <div class="panel"><h3>Répartition par catégorie</h3>${byCat.map(([l, n]) => hbar(l, n, byCat[0][1]))}</div>
      <div class="panel"><h3>Activité récente</h3>${d.activity.slice(0, 8).map(a => html`<div class="line"><span>${a.text}</span><span class="small mut">${LK.date(a.ts)}</span></div>`)}</div>
      <div class="panel"><h3>Dernières inscriptions</h3>${[...d.clients.map(c => [c.createdAt, c.first + ' ' + c.last, 'Client']), ...d.merchants.map(m => [m.createdAt, shopName(m.shopId), 'Commerçant'])].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6).map(([date, n, t]) => html`<div class="line"><span>${n}</span><span class="small mut">${t} · ${LK.date(date)}</span></div>`)}</div>`;
  },
  commerces() {
    const list = db().shops.filter(s => !query || LK.norm(s.name + ' ' + LK.city(s.city).name + ' ' + LK.cat(s.catId).name + ' ' + s.plan).includes(LK.norm(query)));
    return html`${h1('Commerces', LK.plural(db().shops.length, 'fiche'), html`<button type="button" class="btn primary" data-act="shop-new">${icon('plus')}Ajouter</button>`)}${searchBox(query, 'Nom, ville, catégorie, formule…')}
      <div class="panel" data-list>${list.map(s => html`<div class="line" data-key="${s.id}"><div><strong>${s.name}</strong><p class="small mut">${LK.cat(s.catId).single} · ${LK.city(s.city).name}</p><div class="row" style="gap:5px">${badge(...STATUS[s.status])}${badge(LK.plan(s.plan).name, s.plan)}${s.verified && badge('Vérifié', 'verified')}${s.coup && badge('Coup de cœur', 'offer')}${s.demo && badge('Démo', 'demo')}</div></div>
        <div class="row">${ib('shop-edit', s.id, 'edit', 'Modifier')}${ib('shop-verify', s.id, 'shield', s.verified ? 'Retirer la vérification' : 'Vérifier', s.verified ? 'primary' : '')}${ib('shop-coup', s.id, 'star', 'Mettre en avant', s.coup ? 'primary' : '')}${btn('shop-suspend', s.id, s.status === 'published' ? 'Suspendre' : 'Publier')}<a class="btn icon sm" href="#medias/${s.id}" aria-label="Médias" title="Médias">${icon('image')}</a>${ib('shop-manage', s.id, 'store', 'Gérer comme le commerçant')}<a class="btn icon sm" href="${LK.shopUrl(s, s.status === 'published' ? undefined : { preview: 1 })}" aria-label="Voir la fiche">${icon('eye')}</a>${ib('shop-del', s.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}${!list.length && html`<p class="mut">Aucun résultat.</p>`}</div>`;
  },
  clients() {
    const list = db().clients.filter(c => !query || LK.norm(c.first + ' ' + c.last + ' ' + c.email).includes(LK.norm(query)));
    return html`${h1('Clients', LK.plural(db().clients.length, 'compte'))}${searchBox(query, 'Nom ou e-mail…')}<div class="panel">${list.map(c => html`<div class="line"><div><strong>${c.first} ${c.last}</strong><p class="small mut">${c.email}</p>${badge(c.status === 'actif' ? 'Actif' : 'Suspendu', c.status === 'actif' ? 'ok' : 'bad')}</div>
      <div class="row">${btn('client-view', c.id, 'Voir', 'eye')}${btn('client-edit', c.id, 'Modifier', 'edit')}${btn('client-suspend', c.id, c.status === 'actif' ? 'Suspendre' : 'Réactiver')}${ib('client-del', c.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}${!list.length && html`<p class="mut">Aucun client.</p>`}</div>`;
  },
  commercants() {
    const list = db().merchants.filter(m => !query || LK.norm(m.name + ' ' + m.email + ' ' + shopName(m.shopId)).includes(LK.norm(query)));
    return html`${h1('Commerçants', LK.plural(db().merchants.length, 'compte'))}${searchBox(query, 'Nom, e-mail ou commerce…')}<div class="panel">${list.map(m => { const s = LK.shop(m.shopId); return html`<div class="line"><div><strong>${shopName(m.shopId)}</strong><p class="small mut">${m.name} · ${m.email}</p><div class="row" style="gap:5px">${badge(m.status === 'actif' ? 'Actif' : 'Suspendu', m.status === 'actif' ? 'ok' : 'bad')}${m.verified && badge('Compte vérifié', 'verified')}${s && badge(LK.plan(s.plan).name, s.plan)}</div></div>
      <div class="row">${btn('merchant-edit', m.id, 'Modifier', 'edit')}${btn('merchant-verify', m.id, m.verified ? 'Retirer la vérification' : 'Vérifier', 'shield')}${btn('merchant-suspend', m.id, m.status === 'actif' ? 'Suspendre' : 'Réactiver')}</div></div>`; })}</div>`;
  },
  abonnements() {
    return html`${h1('Abonnements', 'Noms, tarifs, avantages et limites.', html`<button type="button" class="btn primary" data-act="plan-edit" data-id="">${icon('plus')}Créer un pack</button>`)}
      <div class="grid">${db().plans.map(p => html`<div class="plan ${p.id}" style="padding:20px"><h3>${p.name}</h3><p class="price">${p.price}</p><p class="small mut">${p.photos} photos · ${p.videos} vidéos · ${p.promos} promos · bonus ${p.bonus}</p><details class="small"><summary>${db().shops.filter(s => s.plan === p.id).length} commerce(s)</summary>${db().shops.filter(s => s.plan === p.id).map(s => html`<div>${s.name}</div>`)}</details><div class="row">${btn('plan-edit', p.id, 'Modifier', 'edit')}${!['starter', 'business', 'premium'].includes(p.id) && btn('plan-del', p.id, 'Supprimer', 'trash', 'danger')}</div></div>`)}</div>
      <div class="panel" style="overflow-x:auto"><h3>Comparer les formules</h3><table style="width:100%;text-align:left;border-spacing:10px 6px"><tr><th></th>${db().plans.map(p => html`<th>${p.name}</th>`)}</tr>${[['Tarif', 'price'], ['Durée', 'duration'], ['Conditions', 'conditions'], ['Photos', 'photos'], ['Vidéos', 'videos'], ['Promotions', 'promos'], ['Bonus de classement', 'bonus'], ['Statistiques', 'stats'], ['Personnalisation', 'custom'], ['Découverte', 'discovery'], ['Section Premium', 'premiumSections'], ['Sponsorisé', 'sponsored']].map(([t, k]) => html`<tr><th>${t}</th>${db().plans.map(p => html`<td>${typeof p[k] === 'boolean' ? (p[k] ? 'Oui' : 'Non') : k === 'stats' ? { basic: 'Essentielles', detailed: 'Détaillées', advanced: 'Avancées' }[p[k]] : p[k] === '' || p[k] == null ? '—' : String(p[k])}</td>`)}</tr>`)}</table></div>
      <div class="panel"><h3>Formule de chaque commerce</h3>${db().shops.map(s => html`<div class="line"><span>${s.name}</span><select class="input" data-shop-plan="${s.id}" style="width:auto" aria-label="Formule de ${s.name}">${planOpts().map(([k, t]) => html`<option value="${k}" ${k === s.plan && raw('selected')}>${t}</option>`)}</select></div>`)}</div>`;
  },
  demandes() {
    const kinds = { partner: 'Référencement', contact: 'Contact', plan: 'Formule' };
    const list = db().leads;
    const csv = '\ufeff' + [['Date', 'Type', 'Commerce', 'Contact', 'E-mail', 'Téléphone', 'Ville', 'Formule', 'Statut', 'Message'], ...list.map(l => [l.createdAt, kinds[l.kind], l.name, l.contact, l.email, l.phone, l.city, l.plan, l.status, l.subject ? l.subject + ' — ' + l.message : l.message])]
      .map(r => r.map(v => '"' + String(v || '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"').join(';')).join('\r\n');
    return html`${h1('Demandes reçues', 'Uniquement celles saisies sur cet appareil, tant que le serveur n’est pas branché.', list.length > 0 && html`<a class="btn" download="demandes-lokup.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}">${icon('download')}CSV</a>`)}
      <div class="panel">${list.map(l => html`<div class="line"><div><strong>${l.name || l.contact}</strong> ${badge(kinds[l.kind], '')}<p class="small mut">${l.contact} · ${l.email}${l.phone && ' · ' + l.phone}${l.city && ' · ' + l.city}${l.plan && ' · ' + LK.plan(l.plan).name}</p>${(l.message || l.subject) && html`<p class="small">${l.subject && l.subject + ' — '}${l.message}</p>`}<p class="small mut">${LK.date(l.createdAt)}</p></div>
        <div class="row"><select class="input" data-lead="${l.id}" style="width:auto" aria-label="Statut">${['à rappeler', 'visité', 'signé', 'refusé'].map(v => html`<option ${v === l.status && raw('selected')}>${v}</option>`)}</select>${l.kind === 'partner' && btn('lead-shop', l.id, 'Créer la fiche', 'plus')}${l.kind === 'plan' && l.status !== 'signé' && btn('lead-plan', l.id, 'Appliquer', 'check')}${ib('lead-del', l.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}${!list.length && html`<p class="mut">Aucune demande.</p>`}</div>`;
  },
  contenus(arg) {
    const page = PAGES[arg] ? arg : 'home', list = (['published', 'draft'].forEach(v => { db().cms[v][page] ||= []; }), db().cms.draft[page]);
    return html`${h1('Contenus', 'Construisez les pages : ordre, textes, images, vidéos, commerces affichés.')}
      <div class="scroll-x">${Object.entries(PAGES).map(([k, [l]]) => html`<a class="chip ${k === page && 'on'}" href="#contenus/${k}">${l}</a>`)}</div>
      <div class="panel between" style="${dirty() ? 'border-color:var(--warn)' : ''}"><strong>${dirty() ? 'Brouillon non publié' : 'Le site est à jour'}</strong><div class="row">${btn('cms-preview', page, 'Aperçu', 'eye')}${btn('cms-publish', page, 'Publier', 'check', 'primary')}${dirty() && btn('cms-discard', page, 'Annuler le brouillon', '', 'danger')}${db().cms.history.length > 0 && btn('cms-restore', page, 'Version précédente', 'left')}</div></div>
      <div class="panel">${list.map((s, i) => html`<div class="line" style="${s.visible ? '' : 'opacity:.55'}"><div><strong>${s.title} ${s.accent}</strong><p class="small mut">${i + 1}. ${TYPES[s.type]}${!s.visible && ' · masquée'}</p></div>
        <div class="row">${ib('sec-up', page + ':' + s.id, 'up', 'Monter')}${ib('sec-down', page + ':' + s.id, 'down', 'Descendre')}${btn('sec-toggle', page + ':' + s.id, s.visible ? 'Masquer' : 'Afficher', 'eye')}${ib('sec-edit', page + ':' + s.id, 'edit', 'Modifier')}${ib('sec-del', page + ':' + s.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}</div>
      <div class="panel row"><select class="input" data-new-type style="width:auto" aria-label="Type de section">${ADDABLE.map(t => html`<option value="${t}">${TYPES[t]}</option>`)}</select>${btn('sec-add', page, 'Ajouter une section', 'plus')}</div>`;
  },
  medias(arg) {
    const shopId = LK.shop(arg) ? arg : '', folders = [...new Set(db().media.map(m => m.folder))];
    const list = db().media.filter(m => (!shopId || m.shopId === shopId) && (!folderSel || m.folder === folderSel) && (!query || LK.norm(m.name + ' ' + shopName(m.shopId)).includes(LK.norm(query))));
    return html`${h1('Médiathèque', shopId ? 'Médias de ' + shopName(shopId) : LK.plural(db().media.length, 'fichier'), shopId && html`<a class="btn" href="#medias">Tout voir</a>`)}
      <label class="drop">${icon('upload')}<strong>Importer des photos ou vidéos</strong><span class="small mut">${shopId ? 'Ajoutées à la galerie de ' + shopName(shopId) : 'Ajoutées à la bibliothèque'}</span><input type="file" class="hide" multiple accept="image/*,video/mp4,video/webm,video/quicktime" data-admin-upload="${shopId}"></label>
      <div class="scroll-x">${['', ...folders].map(f => html`<button type="button" class="chip ${f === folderSel && 'on'}" data-act="folder" data-id="${f}">${f || 'Tous les dossiers'}</button>`)}</div>
      ${searchBox(query, 'Nom du fichier ou commerce…')}
      <div class="thumbs">${list.slice(0, shown).map(m => html`<div class="thumb">${m.kind === 'video' ? html`<div class="media">${m.poster && (m.poster.startsWith('idb:') ? html`<img data-idb="${m.poster.slice(4)}" alt="">` : html`<img src="${LK.src(m.poster)}" alt="" loading="lazy">`)}<span class="badge">${icon('video')}Vidéo</span></div>` : LK.img(m.ref, m.alt, { badge: false })}<div class="t"><strong>${m.name}</strong><span class="mut">${m.folder}${m.demo && ' · démo'}</span><div class="row" style="gap:5px">${ib('media-view', m.id, 'eye', 'Aperçu')}${ib('media-edit', m.id, 'edit', 'Renommer')}${ib('media-del', m.id, 'trash', 'Supprimer', 'danger')}</div></div></div>`)}</div>
      ${list.length > shown && html`<button type="button" class="btn" data-act="more-media">Afficher plus (${list.length - shown})</button>`}`;
  },
  videos() {
    const list = [...db().videos].sort((a, b) => a.position - b.position);
    return html`${h1('Vidéos', 'Publication, placement et ordre.', html`<button type="button" class="btn primary" data-act="video-edit" data-id="">${icon('plus')}Ajouter</button>`)}
      <div class="panel">${list.map(v => html`<div class="line"><div class="row" style="flex-wrap:nowrap"><button type="button" class="vthumb" data-act="media-view" data-id="${v.mediaId}" aria-label="Lire ${v.title}">${v.poster && LK.img(v.poster, '', { badge: false })}</button><div style="min-width:0"><strong>${v.title}</strong><p class="small mut">${shopName(v.shopId)}</p><div class="row" style="gap:5px">${badge(v.status === 'published' ? 'Publiée' : 'Dépubliée', v.status === 'published' ? 'ok' : 'warn')}${v.featured && badge('À la une', 'premium')}</div></div></div>
        <div class="row">${ib('video-up', v.id, 'up', 'Monter')}${ib('video-down', v.id, 'down', 'Descendre')}${btn('video-toggle', v.id, v.status === 'published' ? 'Dépublier' : 'Publier')}${ib('video-edit', v.id, 'edit', 'Modifier')}${ib('video-del', v.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}</div>`;
  },
  promotions() {
    return html`${h1('Promotions', null, html`<button type="button" class="btn primary" data-act="promo-edit" data-id="">${icon('plus')}Ajouter</button>`)}
      <div class="panel">${db().promos.map(p => html`<div class="line"><div><strong>${p.title}</strong><p class="small mut">${shopName(p.shopId)}${p.until && ' · jusqu’au ' + LK.date(p.until)}</p>${badge(p.status === 'active' ? 'Active' : 'En pause', p.status === 'active' ? 'ok' : 'warn')}</div><div class="row">${btn('promo-toggle', p.id, p.status === 'active' ? 'Pause' : 'Activer')}${ib('promo-edit', p.id, 'edit', 'Modifier')}${ib('promo-del', p.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}${!db().promos.length && html`<p class="mut">Aucune promotion.</p>`}</div>`;
  },
  categories() {
    const list = [...db().categories].sort((a, b) => a.order - b.order);
    return html`${h1('Catégories', null, html`<button type="button" class="btn primary" data-act="cat-edit" data-id="">${icon('plus')}Créer</button>`)}
      <div class="panel">${list.map(c => html`<div class="line" style="${c.visible === false ? 'opacity:.55' : ''}"><div class="row">${icon(c.icon)}<span><strong>${c.name}</strong><br><span class="small mut">${db().shops.filter(s => s.catId === c.id).length} commerce(s)</span></span></div><div class="row">${ib('cat-up', c.id, 'up', 'Monter')}${ib('cat-down', c.id, 'down', 'Descendre')}${btn('cat-toggle', c.id, c.visible === false ? 'Afficher' : 'Masquer')}${ib('cat-edit', c.id, 'edit', 'Modifier')}${ib('cat-del', c.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}</div>`;
  },
  metiers() {
    const groups = [...db().groups].sort((a, b) => a.order - b.order);
    return html`${h1('Métiers', 'Catégories, métiers et synonymes utilisés par la recherche.', html`${btn('group-edit', '', 'Ajouter une catégorie', 'plus')}${btn('trade-edit', '', 'Ajouter un métier', 'plus', 'primary')}`)}
      ${groups.map(g => html`<div class="panel" style="${!g.visible && 'opacity:.55'}"><div class="between"><h3>${icon(g.icon)} ${g.name}</h3><div class="row">${ib('group-up', g.id, 'up', 'Monter')}${ib('group-down', g.id, 'down', 'Descendre')}${btn('group-toggle', g.id, g.visible ? 'Masquer' : 'Afficher')}${ib('group-edit', g.id, 'edit', 'Modifier')}${ib('group-del', g.id, 'trash', 'Supprimer', 'danger')}</div></div>${db().trades.filter(t => t.group === g.name).map(t => { const n = LK.published().filter(s => LK.declares(s, t)).length; return html`<div class="line" style="${!t.on && 'opacity:.55'}"><span><strong>${t.name}</strong><br><span class="small mut">${n ? n + ' fiche(s)' : 'Aucune fiche rattachée'} · ${t.keys}</span></span><div class="row">${btn('trade-toggle', t.id, t.on ? 'Désactiver' : 'Activer')}${ib('trade-up', t.id, 'up', 'Monter')}${ib('trade-edit', t.id, 'edit', 'Modifier')}${ib('trade-del', t.id, 'trash', 'Supprimer', 'danger')}</div></div>`; })}</div>`)}`;
  },
  recherches() {
    const all = db().searches || [];
    const top = (list, key) => Object.entries(list.reduce((a, x) => { const k = key(x); if (k) a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 15);
    const panel = (t, rows) => html`<div class="panel"><h3>${t}</h3>${rows.length ? rows.map(([k, n]) => html`<div class="line"><span>${k}</span><strong>${n}</strong></div>`) : html`<p class="mut small">Aucune donnée.</p>`}</div>`;
    return html`${h1('Recherches', 'Recherches faites dans ce navigateur uniquement, en attendant une base en ligne.')}
      ${panel('Métiers les plus recherchés', top(all, x => x.trade))}${panel('Métiers recherchés sans aucun commerce', top(all, x => db().trades.some(t => t.name === x.trade && !LK.published().some(s => LK.declares(s, t))) && x.trade))}${panel('Sans résultat exact, par métier et ville', top(all.filter(x => x.zero), x => (x.trade || 'Métier non reconnu') + (x.city ? ', ' + x.city : '')))}${panel('Opportunités : textes sans résultat', top(all, x => x.q))}`;
  },
  moderation() {
    const list = db().media.filter(m => m.status === 'pending');
    return html`${h1('Modération', 'Photos et vidéos envoyées par les commerçants.')}
      ${list.length ? html`<div class="thumbs">${list.map(m => html`<div class="thumb">${m.kind === 'video' ? html`<div class="media">${m.poster && html`<img data-idb="${m.poster.slice(4)}" alt="">`}</div>` : LK.img(m.ref, m.name, { badge: false })}<div class="t"><strong>${shopName(m.shopId)}</strong><span class="mut">${m.folder}</span><div class="row" style="gap:5px">${ib('media-view', m.id, 'eye', 'Aperçu')}${ib('media-ok', m.id, 'check', 'Valider', 'primary')}${ib('media-no', m.id, 'x', 'Refuser', 'danger')}</div></div></div>`)}</div>` : html`<div class="empty">${icon('check')}<p>Rien à valider.</p></div>`}`;
  },
  reglages() {
    const s = db().settings, seo = s.seo || {};
    const pages = [['home', 'Accueil'], ['discover', 'Découvrir'], ['videos', 'Vidéos'], ['about', 'À propos'], ['partner', 'Partenaire'], ['contact', 'Contact']];
    return html`${h1('Réglages')}
      <div class="panel stack" style="border-color:var(--cyan)"><h3 style="margin:0">Publier pour tous les visiteurs</h3><p class="mut small">Vos modifications restent dans ce navigateur. Pour les mettre en ligne : téléchargez <b>data.js</b>, puis remplacez <b>assets/js/data.js</b> sur GitHub. Les vidéos importées ne sont pas incluses (elles attendent le stockage Supabase).</p>
        <div class="row">${btn('export', '', 'Télécharger data.js', 'download', 'primary')}<label class="btn sm">${icon('upload')}Restaurer un data.js<input type="file" class="hide" accept=".js,.json" data-import></label>${btn('reset', '', 'Réinitialiser la démo', 'trash', 'danger')}</div></div>
      <form class="panel form-grid" data-form="adm-settings"><h3 class="full" style="margin:0">Coordonnées et pied de page</h3>
        ${LK.field('E-mail de contact', 'contactEmail', { type: 'email', value: s.contactEmail })}${LK.field('Téléphone', 'contactPhone', { type: 'tel', value: s.contactPhone })}
        ${['instagram', 'facebook', 'tiktok'].map(k => LK.field(k[0].toUpperCase() + k.slice(1), k, { type: 'url', value: s.social[k], placeholder: 'https://…' }))}
        ${LK.field('Emplacements « Sponsorisé » (0 à 4)', 'sponsoredSlots', { type: 'number', value: s.sponsoredSlots, attrs: 'min="0" max="4"' })}
        ${LK.field('Texte du pied de page', 'footer', { type: 'textarea', value: s.footer, full: true })}<button class="btn primary full" type="submit">Enregistrer</button></form>
      <form class="panel form-grid" data-form="adm-seo"><h3 class="full" style="margin:0">Référencement (titres et descriptions)</h3>
        ${pages.map(([k, l]) => html`${LK.field(l + ' : titre', 't-' + k, { value: (seo[k] || {}).title, attrs: 'maxlength="70"' })}${LK.field(l + ' : description', 'd-' + k, { value: (seo[k] || {}).description, attrs: 'maxlength="160"' })}`)}
        <button class="btn primary full" type="submit">Enregistrer</button></form>
      <div class="panel"><h3>Pages légales</h3><div class="row">${Object.entries(db().legal).map(([k, v]) => btn('legal', k, v.title, 'edit'))}</div></div>`;
  }
};

let folderSel = '', shown = 24;
V.pages = () => html`${h1('Pages du site', 'Ouvrez chaque page ou modifiez son texte.')}
  <div class="panel">${Object.keys(LK.EXTRA).map(k => html`<div class="line"><div><strong>${LK.extraPage(k).title}</strong><p class="small mut">/${k}/</p></div><div class="row"><a class="btn sm" href="${LK.url(k)}">Voir</a>${btn('extra-edit', k, 'Modifier', 'edit')}</div></div>`)}</div>
  <p class="mut small">L’accueil, « À propos » et « Partenaire » se modifient dans Contenus.</p>`;
let extraModal;
LK.actions['extra-edit'] = el => {
  const k = el.dataset.id, p = LK.extraPage(k);
  extraModal = LK.modal(p.title, html`<form class="stack" data-form="extra">${LK.field('Titre', 'title', { value: p.title, required: true })}${LK.field('Texte', 'text', { type: 'textarea', value: p.text, attrs: 'rows="8"' })}${LK.field('Bouton', 'button', { value: p.button })}<input type="hidden" name="slug" value="${k}"><button class="btn primary">Enregistrer et publier</button></form>`, { wide: true });
};
LK.forms.extra = d => { LK.db.extra[d.slug] = { title: d.title, text: d.text, button: d.button }; extraModal.close(); save('Page mise à jour'); };
/* ---------- emplacements médias ---------- */
const FORMATS = { hero: 'Photo 16:9, 1920×1080', banner: 'Photo 21:9, 2100×900', video: 'Vidéo MP4, 1080p', other: 'Photo 4:3, 1600×1200' };
const slots = () => {
  const d = db(), out = [];
  const add = (name, page, section, o, k, fmt) => out.push({ name, page, section, o, k, fmt });
  Object.entries(d.cms.draft).forEach(([page, list]) => list.forEach(s => {
    const pg = (PAGES[page] || [page])[0], sec = TYPES[s.type] || s.type, nom = s.title || sec;
    if (HAS.images.includes(s.type)) add(nom, pg, sec, s, 'images', s.type);
    if (HAS.video.includes(s.type)) add(nom + ' (vidéo)', pg, sec, s, 'video', 'video');
  }));
  d.cities.forEach(c => add(c.name, 'Villes', 'Visuel de la ville', c, 'image'));
  d.categories.forEach(c => add(c.name, 'Catégories', 'Visuel de la catégorie', c, 'image'));
  (d.groups || []).forEach(g => add(g.name, 'Sous-catégories', 'Visuel partagé par le groupe', g, 'image'));
  return out;
};
const slotRef = x => x.k === 'images' ? (x.o.images || [])[0] : x.o[x.k];
V.emplacements = () => {
  const all = slots(), full = all.filter(x => LK.ref(slotRef(x))).length;
  setTimeout(() => document.querySelectorAll('[data-path]').forEach(async n => { const r = await fetch(LK.src(n.dataset.path), { method: 'HEAD' }).catch(() => ({})); n.textContent = r.ok ? 'Fichier présent dans assets/media' : 'Chemin indiqué, fichier introuvable'; }), 50);
  return html`${h1('Emplacements médias', all.length + ' emplacements, ' + full + ' renseignés, ' + (all.length - full) + ' vides')}
  <p class="panel small">Supabase Storage n’est pas connecté : rien n’est téléversé en ligne depuis cet écran. Un fichier importé ici reste dans ce navigateur.</p>
  ${all.map((x, i) => { const r = LK.ref(slotRef(x)); return html`<div class="panel between" style="flex-wrap:wrap;gap:12px"><div><strong>${x.name}</strong><p class="small mut">${x.page} · ${x.section} · ${FORMATS[x.fmt] || FORMATS.other}</p><p class="small">${!r ? 'Vide' : /^(idb|data):/.test(r) ? 'Dans ce navigateur seulement' : /^https?:/.test(r) ? 'Adresse externe' : html`<span data-path="${r}">Vérification…</span>`}</p></div><div class="row"><button type="button" class="btn" data-act="slot" data-id="${i}">Remplacer</button><button type="button" class="btn" disabled>Mettre en ligne (bientôt)</button></div></div>`; })}`;
};
LK.actions.slot = el => {
  const x = slots()[+el.dataset.id], cur = slotRef(x) || '';
  formModal(x.name, html`${LK.field('Chemin dans assets/media ou adresse https (vide : retirer)', 'ref', { value: /^(idb:|data:|demo\/)/.test(cur) ? '' : cur, full: true })}<label class="field full">Ou importer (reste dans ce navigateur)<input type="file" name="file" accept="${x.fmt === 'video' ? 'video/mp4,video/webm' : 'image/*'}"></label>`, async (d, fd) => {
    let ref = d.ref.trim(); const f = fd.get('file');
    if (f && f.size) { try { ref = (await LK.upload(f, { folder: 'Bibliothèque', by: 'admin' })).ref; } catch (e) { return LK.toast(e.message, true); } }
    if (x.k === 'images') x.o.images = ref ? [ref, ...(x.o.images || []).slice(1)] : []; else x.o[x.k] = ref;
    save(x.o.type ? 'Enregistré en brouillon : publiez depuis « Pages du site »' : 'Enregistré dans ce navigateur');
    space.refresh();
  });
};

const items = [['tableau', 'Tableau de bord', 'home'], ['commerces', 'Commerces', 'store'], ['clients', 'Clients', 'user'], ['commercants', 'Commerçants', 'users'], ['abonnements', 'Abonnements', 'card'], ['demandes', 'Demandes', 'inbox'], ['contenus', 'Contenus', 'layers'], ['pages', 'Pages du site', 'copy'], ['emplacements', 'Emplacements médias', 'upload'], ['medias', 'Médiathèque', 'folder'], ['videos', 'Vidéos', 'video'], ['promotions', 'Promotions', 'tag'], ['metiers', 'Catégories et métiers', 'tool'], ['recherches', 'Recherches', 'search'], ['categories', 'Rubriques des fiches', 'grid'], ['moderation', 'Modération', 'shield'], ['reglages', 'Réglages', 'settings']];
let lastKey = '';
const count = (view) => {
  const set = (k, n) => { const a = D.querySelector(`.side nav a[data-k=${k}]`); if (!a) return; let b = a.querySelector('.badge'); if (!n) { if (b) b.remove(); return; } if (!b) { b = D.createElement('span'); b.className = 'badge offer'; a.append(b); } b.textContent = n; };
  set('moderation', db().media.filter(m => m.status === 'pending').length);
  set('demandes', db().leads.filter(l => l.status === 'à rappeler').length);
};
space = LK.space(main, {
  items,
  who: html`<div class="row"><span class="logo">${icon('lock')}</span><strong>Administrateur</strong></div>`,
  render: (key, arg) => { if (key !== lastKey) { query = ''; folderSel = ''; shown = 24; lastKey = key; } return V[key](arg); },
  after: (key, view) => {
    count();
    const search = view.querySelector('[data-search]');
    if (search) search.addEventListener('input', () => {
      query = search.value; const pos = search.selectionStart; space.refresh();
      const next = space.view.querySelector('[data-search]'); next.focus(); try { next.setSelectionRange(pos, pos); } catch (e) {}
    });
    view.querySelectorAll('[data-shop-plan]').forEach(sel => sel.addEventListener('change', () => { const s = LK.shop(sel.dataset.shopPlan); s.plan = sel.value; log(s.name + ' passe en ' + LK.plan(s.plan).name); save('Formule modifiée'); }));
    view.querySelectorAll('[data-lead]').forEach(sel => sel.addEventListener('change', () => { db().leads.find(l => l.id === sel.dataset.lead).status = sel.value; save('Statut mis à jour'); }));
    const up = view.querySelector('[data-admin-upload]');
    if (up) up.addEventListener('change', async () => {
      const s = LK.shop(up.dataset.adminUpload); let n = 0;
      for (const f of up.files) {
        try {
          const m = await LK.upload(f, { shopId: s ? s.id : '', folder: /^video/.test(f.type) ? 'Vidéos' : s ? 'Photos commerces' : 'Bibliothèque', by: 'admin' });
          if (s && m.kind === 'image') s.photos.push(m.id);
          n++;
        } catch (e) { LK.toast(e.message, true); }
      }
      if (n) save(LK.plural(n, 'fichier importé', 'fichiers importés'));
    });
    const imp = view.querySelector('[data-import]');
    if (imp) imp.addEventListener('change', async () => {
      try {
        const t = await imp.files[0].text(), data = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
        if (data.version !== window.LK_SEED.version || !Array.isArray(data.shops) || !data.cms || !data.plans) throw new Error('format');
        if (!await LK.confirm('Remplacer tout le contenu de ce navigateur par ce fichier ?', 'Remplacer')) return;
        const keep = db(); LK.db = Object.assign(data, { session: keep.session, rev: window.LK_SEED.rev });
        if (LK.save()) location.reload();
      } catch (e) { LK.toast('Fichier non reconnu : choisissez un data.js exporté par LOKUP.', true); }
    });
  }
});

/* ---------- formulaires ---------- */
LK.forms['adm-settings'] = d => {
  Object.assign(db().settings, { contactEmail: d.contactEmail, contactPhone: d.contactPhone, footer: d.footer, sponsoredSlots: Math.max(0, Math.min(4, +d.sponsoredSlots || 0)), social: { instagram: d.instagram, facebook: d.facebook, tiktok: d.tiktok } });
  save('Réglages enregistrés');
};
LK.forms['adm-seo'] = d => {
  const seo = {};
  Object.keys(d).forEach(k => { if (d[k]) { const [t, page] = k.split('-'); (seo[page] = seo[page] || {})[t === 't' ? 'title' : 'description'] = d[k]; } });
  db().settings.seo = seo; save('Référencement enregistré');
};

/* ---------- actions ---------- */
const find = (list, id) => db()[list].find(x => x.id === id);
const secOf = id => { const [page, sid] = id.split(':'), list = db().cms.draft[page]; return { page, list, i: list.findIndex(s => s.id === sid) }; };
const reorder = (list, id, d, key) => {
  const sorted = [...db()[list]].sort((a, b) => a[key] - b[key]), i = sorted.findIndex(x => x.id === id);
  if (move(sorted, i, d)) { sorted.forEach((x, k) => { x[key] = k + 1; }); save(); }
};
Object.assign(LK.actions, {
  'shop-new'() { shopForm(null); },
  'shop-edit'(el) { shopForm(LK.shop(el.dataset.id)); },
  'shop-verify'(el) { const s = LK.shop(el.dataset.id); s.verified = !s.verified; log((s.verified ? 'Commerce vérifié : ' : 'Vérification retirée : ') + s.name); save(); },
  'shop-coup'(el) { const s = LK.shop(el.dataset.id); s.coup = !s.coup; save(s.coup ? 'Ajouté aux coups de cœur' : 'Retiré des coups de cœur'); },
  'shop-suspend'(el) { const s = LK.shop(el.dataset.id); s.status = s.status === 'published' ? 'suspended' : 'published'; log(s.name + (s.status === 'published' ? ' publié' : ' suspendu')); save(s.status === 'published' ? 'Fiche publiée' : 'Fiche suspendue'); },
  'shop-manage'(el) { Object.assign(db().session, { role: 'merchant', shopId: el.dataset.id, fromAdmin: true }); if (LK.save()) location.href = LK.url('pro'); },
  'shop-del'(el) {
    const s = LK.shop(el.dataset.id);
    ask('Supprimer définitivement « ' + s.name + ' », ses vidéos et ses offres ?', () => {
      const d = db();
      d.shops = d.shops.filter(x => x.id !== s.id); d.videos = d.videos.filter(v => v.shopId !== s.id); d.promos = d.promos.filter(p => p.shopId !== s.id); d.merchants = d.merchants.filter(m => m.shopId !== s.id);
      d.media.filter(m => m.shopId === s.id).forEach(m => { m.shopId = ''; });
      log('Commerce supprimé : ' + s.name); save('Commerce supprimé');
    });
  },
  'client-view'(el) {
    const c = find('clients', el.dataset.id), local = c.id === 'c1' || c.id === db().session.userId, u = db().user;
    LK.modal(c.first + ' ' + c.last, html`<p>${c.email}</p><p class="mut">Inscrit le ${LK.date(c.createdAt)} · ${c.city ? LK.city(c.city).name : 'ville non renseignée'} · ${c.status}</p>${local ? html`<p>${u.favorites.length} favori(s) · ${u.history.shops.length} fiche(s) consultée(s) · ${u.addresses.length} adresse(s)</p>` : html`<p class="mut small">L’activité détaillée sera disponible avec la base de données.</p>`}`);
  },
  'client-edit'(el) {
    const c = find('clients', el.dataset.id);
    formModal('Modifier le client', html`${LK.field('Prénom', 'first', { value: c.first, required: true })}${LK.field('Nom', 'last', { value: c.last, required: true })}${LK.field('E-mail', 'email', { type: 'email', value: c.email, required: true, full: true })}${LK.field('Ville', 'city', { type: 'select', full: true, value: c.city, options: [['', '—'], ...cityOpts()] })}`, d => { Object.assign(c, d); });
  },
  'client-suspend'(el) { const c = find('clients', el.dataset.id); c.status = c.status === 'actif' ? 'suspendu' : 'actif'; save(c.status === 'actif' ? 'Compte réactivé' : 'Compte suspendu'); },
  'client-del'(el) { ask('Supprimer ce compte client ?', () => { db().clients = db().clients.filter(c => c.id !== el.dataset.id); save('Compte supprimé'); }); },
  'merchant-edit'(el) {
    const m = find('merchants', el.dataset.id);
    formModal('Modifier le commerçant', html`${LK.field('Responsable', 'name', { value: m.name, required: true, full: true })}${LK.field('E-mail', 'email', { type: 'email', value: m.email, required: true, full: true })}`, d => { Object.assign(m, d); });
  },
  'merchant-verify'(el) { const m = find('merchants', el.dataset.id); m.verified = !m.verified; save(); },
  'merchant-suspend'(el) {
    const m = find('merchants', el.dataset.id), s = LK.shop(m.shopId), off = m.status === 'actif';
    ask(off ? 'Suspendre ce compte ? Sa fiche ne sera plus visible.' : 'Réactiver ce compte et republier sa fiche ?', () => {
      m.status = off ? 'suspendu' : 'actif'; if (s) s.status = off ? 'suspended' : 'published';
      log((off ? 'Commerçant suspendu : ' : 'Commerçant réactivé : ') + shopName(m.shopId)); save();
    }, off ? 'Suspendre' : 'Réactiver');
  },
  'plan-edit'(el) {
    const p = find('plans', el.dataset.id), v = p || { name: '', tagline: '', price: 'Tarif à définir', duration: 'Mensuel, sans engagement', conditions: '', photos: 10, videos: 1, promos: 1, stats: 'basic', bonus: 0, perks: [] };
    const num = (l, k, max) => LK.field(l, k, { type: 'number', value: v[k], required: true, attrs: `min="0" max="${max}"` });
    formModal(p ? 'Pack ' + p.name : 'Nouveau pack', html`${LK.field('Nom', 'name', { value: v.name, required: true })}${LK.field('Signature', 'tagline', { value: v.tagline })}
      ${LK.field('Tarif affiché', 'price', { value: v.price, required: true })}${LK.field('Durée', 'duration', { value: v.duration })}${LK.field('Conditions', 'conditions', { value: v.conditions, full: true })}
      ${num('Photos maximum', 'photos', 500)}${num('Vidéos maximum', 'videos', 100)}${num('Promotions actives', 'promos', 50)}${num('Bonus de classement (0 à 10)', 'bonus', 10)}
      ${LK.field('Statistiques', 'stats', { type: 'select', full: true, value: v.stats, options: [['basic', 'Essentielles'], ['detailed', 'Détaillées'], ['advanced', 'Avancées']] })}
      <div class="full">${LK.check('Fiche personnalisée et menu illustré', 'custom', v.custom)}${LK.check('Présence dans les sections de découverte', 'discovery', v.discovery)}${LK.check('Section Premium de l’accueil', 'premiumSections', v.premiumSections)}${LK.check('Emplacements « Sponsorisé »', 'sponsored', v.sponsored)}</div>
      ${LK.field('Avantages affichés (un par ligne)', 'perks', { type: 'textarea', full: true, value: v.perks.join('\n') })}`, d => {
      const data = { name: d.name, tagline: d.tagline, price: d.price, duration: d.duration, conditions: d.conditions, photos: +d.photos, videos: +d.videos, promos: +d.promos, bonus: +d.bonus, stats: d.stats, custom: !!d.custom, discovery: !!d.discovery, premiumSections: !!d.premiumSections, sponsored: !!d.sponsored, perks: lines(d.perks) };
      if (p) Object.assign(p, data); else db().plans.push(Object.assign({ id: LK.uid('plan') }, data));
    });
  },
  'plan-del'(el) {
    if (db().shops.some(s => s.plan === el.dataset.id)) return LK.toast('Des commerces utilisent ce pack : changez d’abord leur formule.', true);
    ask('Supprimer ce pack ?', () => { db().plans = db().plans.filter(p => p.id !== el.dataset.id); save('Pack supprimé'); });
  },
  'lead-shop'(el) { shopForm(null, find('leads', el.dataset.id)); },
  'lead-plan'(el) { const l = find('leads', el.dataset.id), s = LK.shop(l.shopId); if (!s) return LK.toast('Commerce introuvable.', true); s.plan = l.plan; l.status = 'signé'; log(s.name + ' passe en ' + LK.plan(l.plan).name); save('Formule appliquée'); },
  'lead-del'(el) { ask('Supprimer cette demande ?', () => { db().leads = db().leads.filter(l => l.id !== el.dataset.id); save(); }); },

  'cms-preview'(el) {
    const m = LK.modal('Aperçu : ' + PAGES[el.dataset.id][0], html`<div class="row"><button type="button" class="chip on" data-w="390px">Téléphone</button><button type="button" class="chip" data-w="100%">Ordinateur</button></div><div class="frame-preview" style="max-width:390px"><iframe title="Aperçu de la page" src="${LK.url(PAGES[el.dataset.id][1], { preview: 1 })}"></iframe></div>`, { wide: true });
    m.el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { m.el.querySelector('.frame-preview').style.maxWidth = b.dataset.w; m.el.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === b)); }));
  },
  'cms-publish'() {
    const c = db().cms; if (!dirty()) return LK.toast('Rien à publier.');
    c.history.push(LK.clone(c.published)); if (c.history.length > 5) c.history.shift();
    c.published = LK.clone(c.draft); log('Pages du site publiées'); save('Publié');
  },
  'cms-discard'() { ask('Abandonner le brouillon ?', () => { db().cms.draft = LK.clone(db().cms.published); save('Brouillon annulé'); }, 'Abandonner'); },
  'cms-restore'() { ask('Revenir à la version publiée précédente ?', () => { const c = db().cms; c.published = c.history.pop(); c.draft = LK.clone(c.published); log('Version précédente restaurée'); save('Version restaurée'); }, 'Restaurer'); },
  'sec-up'(el) { const s = secOf(el.dataset.id); if (move(s.list, s.i, -1)) save(); },
  'sec-down'(el) { const s = secOf(el.dataset.id); if (move(s.list, s.i, 1)) save(); },
  'sec-toggle'(el) { const s = secOf(el.dataset.id); s.list[s.i].visible = !s.list[s.i].visible; save(); },
  'sec-edit'(el) { const s = secOf(el.dataset.id); sectionForm(s.page, s.list[s.i].id); },
  'sec-del'(el) { const s = secOf(el.dataset.id); ask('Supprimer cette section ? « Masquer » la conserve.', () => { s.list.splice(s.i, 1); save(); }); },
  'sec-add'(el) {
    const page = el.dataset.id, type = space.view.querySelector('[data-new-type]').value, id = LK.uid('sec');
    db().cms.draft[page].push({ id, type, visible: true, kicker: TYPES[type], title: 'Nouvelle', accent: 'section.', text: '', items: [], images: [], buttons: [], source: { mode: 'auto', limit: 8, ids: [] } });
    save(); sectionForm(page, id);
  },

  folder(el) { folderSel = el.dataset.id; shown = 24; space.refresh(); },
  'more-media'() { shown += 24; space.refresh(); },
  'media-view'(el) {
    const m = LK.media(el.dataset.id), r = m.ref;
    LK.modal(m.name, m.kind === 'video' ? html`<video controls playsinline style="max-height:60vh;width:100%" ${r.startsWith('idb:') ? raw(`data-idb="${LK.esc(r.slice(4))}"`) : raw(`src="${LK.esc(LK.src(r))}"`)}></video>` : LK.img(r, m.alt, { attrs: 'style="max-height:65vh;border-radius:14px"' }));
  },
  'media-edit'(el) {
    const m = LK.media(el.dataset.id);
    formModal('Modifier le média', html`${LK.field('Nom', 'name', { value: m.name, required: true, full: true })}${LK.field('Texte alternatif', 'alt', { value: m.alt, full: true })}${LK.field('Dossier', 'folder', { value: m.folder, required: true, full: true })}`, d => { Object.assign(m, d); });
  },
  'media-del'(el) {
    const m = LK.media(el.dataset.id);
    ask('Supprimer « ' + m.name + ' » ? Il disparaîtra des fiches et des pages qui l’utilisent.', () => {
      const ref = m.ref, only = db().media.filter(x => x.ref === ref).length === 1;
      if (only) ['published', 'draft'].forEach(k => Object.values(db().cms[k]).flat().forEach(s => { if (s.images) s.images = s.images.filter(x => x !== ref); if (s.video === ref) s.video = ''; }));
      LK.removeMedia(m.id); save('Média supprimé');
    });
  },
  'media-ok'(el) { const m = LK.media(el.dataset.id); m.status = 'approved'; log('Média validé : ' + shopName(m.shopId)); save('Validé'); },
  'media-no'(el) { const m = LK.media(el.dataset.id); m.status = 'rejected'; log('Média refusé : ' + shopName(m.shopId)); save('Refusé'); },

  'video-up'(el) { reorder('videos', el.dataset.id, -1, 'position'); },
  'video-down'(el) { reorder('videos', el.dataset.id, 1, 'position'); },
  'video-toggle'(el) { const v = LK.video(el.dataset.id); v.status = v.status === 'published' ? 'draft' : 'published'; save(); },
  'video-del'(el) { ask('Supprimer cette vidéo ?', () => { db().videos = db().videos.filter(v => v.id !== el.dataset.id); save('Vidéo supprimée'); }); },
  'video-edit'(el) {
    const v = LK.video(el.dataset.id), x = v || { title: '', desc: '', shopId: db().shops[0].id, type: 'plat', placements: ['videos', 'category'], featured: false, mediaId: '' };
    formModal(v ? 'Modifier la vidéo' : 'Ajouter une vidéo', html`
      ${LK.field(v ? 'Remplacer le fichier (facultatif)' : 'Fichier vidéo', 'file', { type: 'file', full: true, attrs: 'accept="video/mp4,video/webm,video/quicktime"' })}
      ${LK.field('Ou une vidéo de la médiathèque', 'mediaId', { type: 'select', full: true, value: x.mediaId, options: [['', '—'], ...db().media.filter(m => m.kind === 'video').map(m => [m.id, m.name])] })}
      ${LK.field('Titre', 'title', { value: x.title, required: true })}${LK.field('Commerce', 'shopId', { type: 'select', value: x.shopId, options: shopOpts() })}
      ${LK.field('Description', 'desc', { value: x.desc, full: true })}
      ${LK.field('Type', 'type', { type: 'select', full: true, value: x.type, options: [['plat', 'Plat ou produit'], ['ambiance', 'Ambiance'], ['visite', 'Visite'], ['boutique', 'Boutique'], ['nouveaute', 'Nouveauté']] })}
      <div class="full">${[['home', 'Accueil'], ['videos', 'Page Vidéos'], ['category', 'Page catégorie']].map(([k, l]) => LK.check(l, 'placements', (x.placements || []).includes(k), { value: k }))}${LK.check('À la une', 'featured', x.featured)}</div>`, async (d, fd, form) => {
      let media = d.mediaId ? LK.media(d.mediaId) : null;
      const file = form.elements.file.files[0];
      if (file) {
        if (!/^video\//.test(file.type)) { LK.toast('Choisissez un fichier vidéo.', true); return false; }
        try { media = await LK.upload(file, { shopId: d.shopId, folder: 'Vidéos', name: d.title }); } catch (e) { LK.toast(e.message, true); return false; }
      }
      if (!media) { LK.toast('Choisissez un fichier ou une vidéo de la médiathèque.', true); return false; }
      const data = { title: d.title, desc: d.desc, shopId: d.shopId, catId: LK.shop(d.shopId).catId, type: d.type, mediaId: media.id, poster: media.poster || '', placements: fd.getAll('placements'), featured: !!d.featured };
      if (v) Object.assign(v, data); else db().videos.push(Object.assign({ id: LK.uid('vid'), status: 'published', position: db().videos.length + 1, by: 'admin', createdAt: LK.today() }, data));
      const s = LK.shop(d.shopId);
      if (!LK.plan(s.plan).videos) LK.toast('Attention : la formule de ' + s.name + ' n’affiche pas de vidéo.', true);
    });
  },

  'promo-toggle'(el) { const p = find('promos', el.dataset.id); p.status = p.status === 'active' ? 'paused' : 'active'; save(); },
  'promo-del'(el) { ask('Supprimer cette promotion ?', () => { db().promos = db().promos.filter(p => p.id !== el.dataset.id); save(); }); },
  'promo-edit'(el) {
    const p = find('promos', el.dataset.id), x = p || { shopId: db().shops[0].id, title: '', desc: '', until: '' };
    formModal(p ? 'Modifier la promotion' : 'Nouvelle promotion', html`${LK.field('Commerce', 'shopId', { type: 'select', full: true, value: x.shopId, options: shopOpts() })}${LK.field('Titre', 'title', { value: x.title, required: true })}${LK.field('Dernier jour', 'until', { type: 'date', value: x.until })}${LK.field('Conditions', 'desc', { value: x.desc, required: true, full: true })}`, d => {
      if (p) Object.assign(p, d); else db().promos.push(Object.assign({ id: LK.uid('pr'), status: 'active', createdAt: LK.today() }, d));
      const s = LK.shop(d.shopId); if (!LK.plan(s.plan).promos) LK.toast('Attention : la formule de ' + s.name + ' n’affiche pas de promotion.', true);
    });
  },

  'trade-toggle'(el) { const t = find('trades', el.dataset.id); t.on = !t.on; save(); },
  'trade-edit'(el) {
    const t = find('trades', el.dataset.id), x = t || { name: '', group: '', keys: '', cat: '' };
    formModal(t ? 'Modifier le métier' : 'Nouveau métier', html`${LK.field('Nom du métier', 'name', { value: x.name, required: true })}${LK.field('Catégorie', 'group', { type: 'select', value: x.group, options: db().groups.map(g => [g.name, g.name]) })}
      ${LK.field('Mots-clés et synonymes, séparés par des virgules', 'keys', { type: 'textarea', value: x.keys, full: true })}${LK.field('Rattaché à la catégorie publique', 'cat', { type: 'select', full: true, value: x.cat, options: [['', 'Aucune'], ...catOpts()] })}`, d => {
      const data = { name: d.name, group: d.group, keys: d.keys, cat: d.cat };
      if (t) return void Object.assign(t, data);
      db().trades.push(Object.assign({ id: LK.uid(LK.slug(d.name) + '-'), on: true, same: false }, data));
    });
  },
  'group-up'(el) { reorder('groups', el.dataset.id, -1, 'order'); },
  'group-down'(el) { reorder('groups', el.dataset.id, 1, 'order'); },
  'group-toggle'(el) { const g = find('groups', el.dataset.id); g.visible = !g.visible; save(); },
  'group-del'(el) { const g = find('groups', el.dataset.id); if (db().trades.some(t => t.group === g.name)) return LK.toast('Déplacez ou supprimez d’abord ses métiers.', true); ask('Supprimer cette catégorie ?', () => { db().groups = db().groups.filter(x => x !== g); save(); }); },
  'group-edit'(el) {
    const g = find('groups', el.dataset.id), x = g || { name: '', icon: 'spark', image: '' };
    formModal(g ? 'Modifier la catégorie' : 'Nouvelle catégorie', html`${LK.field('Nom', 'name', { value: x.name, required: true })}${LK.field('Icône', 'icon', { type: 'select', value: x.icon, options: ['fork', 'basket', 'scissors', 'car', 'phone', 'shirt', 'tool', 'truck', 'spark'].map(k => [k, k]) })}<p class="full small mut">Image</p>${picker('image', x.image ? [x.image] : [], 'radio')}`, d => {
      if (db().groups.some(o => o !== g && o.name === d.name)) { LK.toast('Ce nom existe déjà.', true); return false; }
      const data = { name: d.name, icon: d.icon, image: d.image || x.image, desc: d.desc, color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '' };
      if (g) { db().trades.forEach(t => { if (t.group === g.name) t.group = d.name; }); Object.assign(g, data); }
      else db().groups.push(Object.assign({ id: LK.uid('g-'), order: db().groups.length, visible: true }, data));
    });
  },
  'trade-up'(el) { const l = db().trades, i = l.findIndex(t => t.id === el.dataset.id); let j = i - 1; while (j >= 0 && l[j].group !== l[i].group) j--; if (j >= 0) { [l[i], l[j]] = [l[j], l[i]]; save(); } },
  'trade-del'(el) { const t = find('trades', el.dataset.id); if (db().shops.some(s => LK.declares(s, t))) return LK.toast('Des fiches déclarent ce métier : désactivez-le.', true); ask('Supprimer ce métier ?', () => { db().trades = db().trades.filter(x => x !== t); save(); }); },
  'cat-up'(el) { reorder('categories', el.dataset.id, -1, 'order'); },
  'cat-down'(el) { reorder('categories', el.dataset.id, 1, 'order'); },
  'cat-toggle'(el) { const c = find('categories', el.dataset.id); c.visible = c.visible === false; save(); },
  'cat-del'(el) {
    if (db().shops.some(s => s.catId === el.dataset.id)) return LK.toast('Des commerces sont dans cette catégorie : déplacez-les d’abord.', true);
    ask('Supprimer cette catégorie ?', () => { db().categories = db().categories.filter(c => c.id !== el.dataset.id); save(); });
  },
  'cat-edit'(el) {
    const c = find('categories', el.dataset.id), x = c || { name: '', single: '', icon: 'spark', image: '' };
    formModal(c ? 'Modifier la catégorie' : 'Nouvelle catégorie', html`${LK.field('Nom (pluriel)', 'name', { value: x.name, required: true })}${LK.field('Nom au singulier', 'single', { value: x.single, required: true })}
      ${LK.field('Icône', 'icon', { type: 'select', full: true, value: x.icon, options: [['fork', 'Couverts'], ['burger', 'Burger'], ['pizza', 'Pizza'], ['truck', 'Camion'], ['bread', 'Pain'], ['basket', 'Panier'], ['scissors', 'Ciseaux'], ['razor', 'Rasoir'], ['shirt', 'Vêtement'], ['phone', 'Téléphone'], ['car', 'Voiture'], ['tool', 'Outil'], ['spark', 'Étoile']] })}
      ${LK.field('Texte d’introduction', 'desc', { type: 'textarea', value: x.desc || '', full: true })}${LK.field('Couleur (format #2c85f5)', 'color', { value: x.color || '', full: true })}
      <p class="full small mut">Image de la catégorie</p>${picker('image', x.image ? [x.image] : [], 'radio')}`, d => {
      const data = { name: d.name, single: d.single, icon: d.icon, image: d.image || x.image };
      if (c) return void Object.assign(c, data);
      let id = LK.slug(d.name) || LK.uid('cat'); if (find('categories', id)) id = LK.uid(id + '-');
      db().categories.push(Object.assign({ id, static: false, order: db().categories.length + 1, visible: true }, data));
    });
  },

  legal(el) {
    const doc = db().legal[el.dataset.id];
    formModal(doc.title, html`${LK.field('Titre', 'title', { value: doc.title, required: true, full: true })}${LK.field('Texte (« ## » en début de ligne pour un sous-titre)', 'text', { type: 'textarea', value: doc.text, required: true, full: true, attrs: 'rows="14"' })}`, d => { Object.assign(doc, d); });
  },
  async export() {
    LK.toast('Préparation du fichier…');
    const r = await exportData(), url = URL.createObjectURL(new Blob([r.text], { type: 'text/javascript' }));
    const mb = new Blob([r.text]).size / 1048576;
    LK.modal('Fichier prêt', html`<p class="mut">Remplacez <b>assets/js/data.js</b> sur GitHub par ce fichier (${mb < 1 ? 'moins de 1' : Math.round(mb)} Mo). Il ne contient ni clients, ni commerçants, ni demandes. La mise à jour peut prendre une dizaine de minutes pour les visiteurs.</p>${mb > 4 && html`<p class="demo-note">Fichier lourd : le site sera plus lent à charger. Limitez le nombre de photos importées en attendant le stockage en ligne.</p>`}${r.skipped > 0 && html`<p class="demo-note">${r.skipped} fichier(s) non inclus : vidéos importées ou médias pas encore validés.</p>`}<a class="btn primary" download="data.js" href="${url}">${icon('download')}Enregistrer data.js</a>`);
  },
  async reset() { if (await LK.confirm('Effacer toutes les modifications, demandes et fichiers importés sur cet appareil ?', 'Réinitialiser')) { LK.reset(); LK.db.session.role = 'admin'; LK.save(); location.reload(); } }
});
LK.mount(main);
};
})();
