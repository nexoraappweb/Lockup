/* LOKUP — espace commerçant. Les textes passent par un brouillon (aperçu puis publication) ;
   les photos et vidéos importées attendent la validation de l'administration. */
(function () {
'use strict';
const LK = window.LK, { html, raw, icon } = LK, D = document;
const main = LK.shell({ space: 'pro' });
const sess = LK.db.session;
const shop = () => LK.shop(sess.shopId);
if (sess.role !== 'merchant' || !shop()) {
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><div class="empty">${icon('lock')}<h1 style="font-size:1.6rem">Espace réservé aux commerçants</h1><a class="btn primary" href="${LK.url('connexion')}">Se connecter</a></div></div></section>`);
  return;
}
if ((LK.db.merchants.find(m => m.shopId === shop().id) || {}).status === 'suspendu' && !sess.fromAdmin) {
  main.innerHTML = String(html`<section class="sec"><div class="wrap"><div class="empty">${icon('lock')}<h1 style="font-size:1.6rem">Compte commerçant suspendu</h1><p class="mut">Contactez LOKUP pour le réactiver.</p><a class="btn primary" href="${LK.url('contact')}">Nous contacter</a></div></div></section>`);
  return;
}
const cur = () => Object.assign({}, shop(), shop().draft || {});
const plan = () => LK.plan(shop().plan);
const save = msg => { if (LK.save()) { if (msg) LK.toast(msg); space.refresh(); return true; } return false; };
const setDraft = (patch, msg = 'Enregistré dans le brouillon') => { const s = shop(); s.draft = Object.assign({}, s.draft, patch); return save(msg); };
const log = text => LK.db.activity.unshift({ ts: new Date().toISOString(), text });
const h1 = (t, sub) => html`<div><h1>${t}</h1>${sub && html`<p class="mut">${sub}</p>`}</div>`;
const statusBadge = id => { const m = LK.media(id), st = m ? m.status : 'approved'; return st === 'pending' ? html`<span class="badge warn">En attente de validation</span>` : st === 'rejected' ? html`<span class="badge bad">Refusée</span>` : html`<span class="badge ok">En ligne</span>`; };
const lock = (title, text) => html`<div class="panel lock">${icon('lock')}<h3>${title}</h3><p class="mut">${text}</p><a class="btn primary" href="#abonnement">Voir les formules</a></div>`;
const meter = (label, n, max) => html`<div><div class="between small"><span>${label}</span><span class="mut">${n} / ${max}</span></div><div class="progress"><i style="width:${max ? Math.min(100, n / max * 100) : 0}%"></i></div></div>`;
const shopVids = () => LK.db.videos.filter(v => v.shopId === shop().id).sort((a, b) => a.position - b.position);
const shopPromoList = () => LK.db.promos.filter(p => p.shopId === shop().id);
const merchant = () => {
  let m = LK.db.merchants.find(m => m.shopId === shop().id);
  if (!m) { m = { id: LK.uid('mc'), name: '', email: '', shopId: shop().id, status: 'actif', verified: false, createdAt: LK.today() }; LK.db.merchants.push(m); }
  return m;
};

/* ---------- statistiques (30 derniers jours enregistrés) ---------- */
const METRICS = [['view', 'Vues de la fiche'], ['photo', 'Vues de photos'], ['video', 'Vues de vidéos'], ['phone', 'Appels'], ['social', 'Clics réseaux'], ['route', 'Itinéraires'], ['fav', 'Ajouts aux favoris']];
const days = (n = 30) => { const st = LK.db.stats[shop().id] || {}; return Object.keys(st).sort().slice(-n).map(k => [k, st[k]]); };
const sum = (list, k) => list.reduce((a, [, d]) => a + (d[k] || 0), 0);
const chart = (list, k) => {
  const max = Math.max(1, ...list.map(([, d]) => d[k] || 0));
  return list.length ? html`<div class="chart" role="img" aria-label="Évolution sur ${list.length} jours, maximum ${max}">${list.map(([day, d], i) => html`<i style="--i:${i};height:${Math.max(2, (d[k] || 0) / max * 100)}%" title="${LK.date(day)} : ${d[k] || 0}"></i>`)}</div>
    <div class="between small mut"><span>${LK.date(list[0][0])}</span><span>${LK.date(list[list.length - 1][0])}</span></div>` : html`<p class="mut">Pas encore de données.</p>`;
};
const kpi = (v, l, extra) => html`<div class="kpi"><b data-count="${v}">${v}</b><span class="small mut">${l}</span>${extra}</div>`;

const checks = () => { const s = cur(); return [['Un logo', !!s.logo, 'logo'], ['Une photo de couverture', !!s.cover || s.photos.length > 0, 'logo'], ['Au moins 3 photos', s.photos.length >= 3, 'photos'], ['Une description', (s.description || '').length > 30, 'fiche'], ['Les horaires', Object.values(s.hours || {}).some(x => x.length), 'horaires'], ['Un téléphone', !!s.phone, 'contacts'], ['Un réseau social', Object.values(s.socials || {}).some(Boolean), 'reseaux']]; };

/* ---------- vues ---------- */
const draftBar = () => shop().draft && html`<div class="panel between" style="border-color:var(--warn)"><div><strong>Modifications non publiées</strong><p class="small mut">Vérifiez l’aperçu, puis publiez.</p></div>
  <div class="row"><button type="button" class="btn sm" data-act="preview">${icon('eye')}Aperçu</button><button type="button" class="btn sm primary" data-act="publish">${icon('check')}Publier</button><button type="button" class="btn sm danger" data-act="discard">Annuler</button></div></div>`;
const thumbs = (ids, actions) => html`<div class="thumbs">${ids.map((id, i) => html`<div class="thumb">${LK.img(id, '', { badge: false })}<div class="t">${statusBadge(id)}<div class="row" style="gap:5px">${actions(id, i)}</div></div></div>`)}</div>`;
const drop = (kind, label, hint) => html`<label class="drop">${icon('upload')}<strong>${label}</strong><span class="small mut">${hint}</span><input type="file" class="hide" data-upload="${kind}" accept="${kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/*'}" ${kind === 'photo' && raw('multiple')}></label>`;
const smallBtn = (act, id, ic, label, extra) => html`<button type="button" class="btn icon sm ${extra}" data-act="${act}" data-id="${id}" aria-label="${label}" title="${label}">${icon(ic)}</button>`;

const V = {
  tableau() {
    const s = cur(), list = days(), c = checks(), done = c.filter(x => x[1]).length;
    const pending = LK.db.media.filter(m => m.shopId === s.id && m.status === 'pending').length;
    return html`<div class="between">${h1(s.name, 'Formule ' + plan().name + ' · fiche ' + ({ published: 'publiée', suspended: 'suspendue', draft: 'en brouillon', pending: 'en attente' })[s.status])}<a class="btn" href="${LK.shopUrl(shop())}">${icon('eye')}Voir ma fiche</a></div>
      <div class="kpis">${kpi(sum(list, 'view'), 'Vues (30 j)')}${kpi(sum(list, 'phone'), 'Appels')}${kpi(sum(list, 'route'), 'Itinéraires')}${kpi(sum(list, 'fav'), 'Favoris')}</div>
      <p class="small mut">Les chiffres de démonstration sont fictifs ; vos clics sur ce navigateur s’y ajoutent.</p>
      ${pending > 0 && html`<div class="panel">${icon('clock')} ${LK.plural(pending, 'média')} en attente de validation par LOKUP.</div>`}
      <div class="panel"><h3>Vues des 14 derniers jours</h3>${chart(days(14), 'view')}</div>
      <div class="panel"><h3>Fiche complétée à ${Math.round(done / c.length * 100)} %</h3><div class="progress" style="margin-bottom:12px"><i style="width:${done / c.length * 100}%"></i></div>${c.map(([l, ok, to]) => html`<a class="between" href="#${to}" style="padding:6px 0"><span class="${ok && 'mut'}">${l}</span><span class="badge ${ok ? 'ok' : 'warn'}">${ok ? 'Fait' : 'À compléter'}</span></a>`)}</div>
      <div class="panel stack"><h3 style="margin:0">Ma formule ${plan().name}</h3>${meter('Photos', s.photos.length, plan().photos)}${meter('Vidéos', shopVids().length, plan().videos)}${meter('Promotions actives', shopPromoList().filter(p => p.status === 'active').length, plan().promos)}<a class="btn" href="#abonnement">Comparer les formules</a></div>`;
  },
  stats() {
    const list = days(), lvl = plan().stats;
    const shown = lvl === 'basic' ? METRICS.filter(m => ['view', 'phone', 'route'].includes(m[0])) : METRICS;
    const max = Math.max(1, ...shown.slice(1).map(([k]) => sum(list, k)));
    const trend = k => { const a = sum(days(7), k), b = sum(days(14).slice(0, Math.max(0, days(14).length - 7)), k); if (lvl !== 'advanced' || !b) return ''; const p = Math.round((a - b) / b * 100); return html`<span class="badge ${p >= 0 ? 'ok' : 'bad'}">${p >= 0 ? '+' : ''}${p} % sur 7 j</span>`; };
    return html`${h1('Statistiques', '30 derniers jours enregistrés (données fictives + vos essais).')}
      <div class="kpis">${shown.map(([k, l]) => kpi(sum(list, k), l, trend(k)))}</div>
      <div class="panel"><h3>Vues de la fiche</h3>${chart(list, 'view')}</div>
      ${lvl === 'basic' ? lock('Statistiques détaillées', 'Vues de photos et de vidéos, clics vers vos réseaux et favoris : à partir de la formule Business.')
    : html`<div class="panel"><h3>Ce que font les visiteurs</h3>${shown.slice(1).map(([k, l]) => html`<div class="hbar"><span>${l}</span><div class="progress"><i style="width:${sum(list, k) / max * 100}%"></i></div><b>${sum(list, k)}</b></div>`)}</div>`}`;
  },
  fiche() {
    const s = cur();
    return html`${h1('Ma fiche', 'Les informations principales.')}<form class="panel form-grid" data-form="pro-fiche">
      ${LK.field('Nom du commerce', 'name', { value: s.name, required: true })}
      ${LK.field('Catégorie', 'catId', { type: 'select', value: s.catId, options: LK.categories().map(c => [c.id, c.single]) })}
      ${LK.field('Métier principal', 'trade', { type: 'select', value: s.trade, options: [['', 'Selon la catégorie'], ...LK.db.trades.filter(t => t.on).map(t => [t.id, t.group + ' : ' + t.name])] })}
      <label class="field full"><span>Activités secondaires (plusieurs choix possibles)</span><select name="trades" multiple size="8">${LK.db.trades.filter(t => t.on).map(t => html`<option value="${t.id}" ${(s.trades || []).includes(t.id) && raw('selected')}>${t.group} : ${t.name}</option>`)}</select></label>
      ${LK.field('Spécialité (en quelques mots)', 'specialty', { value: s.specialty, full: true, attrs: 'maxlength="80"' })}
      ${plan().custom && LK.field('Titre de votre présentation (Business et Premium)', 'headline', { value: s.headline, full: true, attrs: 'maxlength="70"' })}
      ${LK.field('Autres activités (séparées par des virgules)', 'activities', { value: (s.activities || []).join(', ') })}
      ${Object.entries({ shop: 'Boutique physique', mobile: 'Ambulant ou food truck', home: 'Je me déplace ou travaille à domicile', online: 'Activité en ligne' }).map(([k, l]) => LK.check(l, 'm_' + k, (s.modes || []).includes(k)))}
      ${LK.field('Zones d’intervention ou emplacements (villes)', 'zones', { value: s.zones, full: true })}
      ${LK.field('Accroche (90 caractères)', 'short', { value: s.short, required: true, full: true, attrs: 'maxlength="90"' })}
      ${LK.field('Description', 'description', { type: 'textarea', value: s.description, full: true, attrs: 'maxlength="900"' })}
      ${LK.field('Adresse', 'address', { value: s.address, full: true })}
      ${LK.field('Code postal', 'zip', { value: s.zip, required: true, attrs: 'data-zip inputmode="numeric"' })}
      ${LK.field('Ville', 'city', { type: 'select', value: s.city, options: LK.db.cities.map(c => [c.id, c.name]) })}
      ${LK.field('Quartier', 'hood', { value: s.hood })}
      ${LK.field('Mots-clés (séparés par des virgules)', 'tags', { value: (s.tags || []).join(', ') })}
      ${LK.field('Informations utiles (une par ligne)', 'infos', { type: 'textarea', value: (s.infos || []).join('\n'), full: true })}
      ${LK.field('Livraison (laisser vide si aucune)', 'delivery', { type: 'textarea', value: s.delivery, full: true })}
      <button class="btn primary full" type="submit">Enregistrer le brouillon</button></form>`;
  },
  logo() {
    const s = cur();
    return html`${h1('Logo et couverture')}
      <div class="panel stack"><h3 style="margin:0">Logo</h3><div class="row">${LK.logo(s, 'lg')}${s.logo && html`${statusBadge(s.logo)}<button type="button" class="btn sm danger" data-act="remove-logo">Retirer</button>`}</div>${drop('logo', 'Importer un logo', 'Image carrée de préférence.')}</div>
      <div class="panel stack"><h3 style="margin:0">Couverture</h3>${LK.cover(s) || s.cover ? LK.img(s.cover || LK.cover(s), 'Couverture actuelle', { attrs: 'style="aspect-ratio:16/8;border-radius:14px"' }) : html`<p class="mut">Aucune couverture.</p>`}${s.cover && statusBadge(s.cover)}
        ${drop('cover', 'Importer une couverture', 'Photo large, au format paysage.')}<p class="small mut">Ou choisissez une de vos photos :</p>${thumbs(s.photos, id => s.cover === id ? html`<span class="badge premium">Couverture</span>` : html`<button type="button" class="btn sm" data-act="set-cover" data-id="${id}">Choisir</button>`)}</div>`;
  },
  photos() {
    const s = shop(), q = plan().photos, full = s.photos.length >= q;
    return html`${h1('Photos', 'Visibles après validation par LOKUP.')}${meter('Photos utilisées', s.photos.length, q)}
      ${full ? html`<div class="panel">Quota atteint. Supprimez une photo ou <a href="#abonnement" style="text-decoration:underline">changez de formule</a>.</div>` : drop('photo', 'Ajouter des photos', 'Depuis votre téléphone ou votre ordinateur.')}
      ${s.photos.length ? thumbs(s.photos, id => html`${smallBtn('set-cover', id, 'star', 'Mettre en couverture', cur().cover === id && 'primary')}${smallBtn('del-photo', id, 'trash', 'Supprimer', 'danger')}`) : html`<div class="empty">${icon('image')}<p>Aucune photo pour le moment.</p></div>`}`;
  },
  videos() {
    const q = plan().videos, list = shopVids();
    if (!q) return html`${h1('Vidéos')}${lock('Les vidéos ne sont pas incluses dans Starter', 'Business permet 4 vidéos, Premium 15, avec une mise à la une.')}`;
    return html`${h1('Vidéos', 'MP4 vertical conseillé, 40 Mo maximum. Visibles après validation.')}${meter('Vidéos utilisées', list.length, q)}
      ${list.length < q && html`<form class="panel form-grid" data-form="pro-video"><h3 class="full" style="margin:0">Ajouter une vidéo</h3>
        ${LK.field('Fichier vidéo', 'file', { type: 'file', required: true, full: true, attrs: 'accept="video/mp4,video/webm,video/quicktime"' })}
        ${LK.field('Titre', 'title', { required: true, attrs: 'maxlength="60"' })}
        ${LK.field('Type', 'type', { type: 'select', options: [['plat', 'Plat ou produit'], ['ambiance', 'Ambiance'], ['visite', 'Visite'], ['boutique', 'Boutique'], ['nouveaute', 'Nouveauté']] })}
        ${LK.field('Description', 'desc', { full: true, attrs: 'maxlength="140"' })}
        <button class="btn primary full" type="submit">${icon('upload')}Importer</button></form>`}
      ${list.length ? html`<div class="thumbs">${list.map(v => html`<div class="thumb">${LK.videoCard(v, 'pro')}<div class="t">${statusBadge(v.mediaId)}<div class="row">${smallBtn('del-video', v.id, 'trash', 'Supprimer', 'danger')}</div></div></div>`)}</div>` : html`<div class="empty">${icon('video')}<p>Aucune vidéo.</p></div>`}`;
  },
  galerie() {
    const s = shop(), q = plan(), vids = shopVids();
    return html`${h1('Galerie', 'L’ordre vu par les visiteurs. Ce qui dépasse la formule est masqué, jamais supprimé.')}
      <div class="panel"><h3>Photos</h3>${s.photos.length ? thumbs(s.photos, (id, i) => html`${smallBtn('move-photo', id + ':-1', 'left', 'Avancer')}${smallBtn('move-photo', id + ':1', 'right', 'Reculer')}${i >= q.photos && html`<span class="badge warn">Masquée</span>`}`) : html`<p class="mut">Aucune photo.</p>`}</div>
      <div class="panel"><h3>Vidéos</h3>${vids.length ? vids.map((v, i) => html`<div class="between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>${v.title} ${i >= q.videos && html`<span class="badge warn">Masquée</span>`}</span><div class="row">${smallBtn('move-video', v.id + ':-1', 'up', 'Monter')}${smallBtn('move-video', v.id + ':1', 'down', 'Descendre')}</div></div>`) : html`<p class="mut">Aucune vidéo.</p>`}</div>`;
  },
  menu() {
    const s = cur(), menu = s.menu || [];
    return html`<div class="between">${h1('Menus et catalogues', plan().custom ? 'Avec photos par élément.' : 'Liste simple (les photos par élément commencent avec Business).')}<button type="button" class="btn primary" data-act="edit-section">${icon('plus')}Rubrique</button></div>
      ${menu.length ? menu.map((m, si) => html`<div class="panel"><div class="between"><h3 style="margin:0">${m.section}</h3><div class="row">${smallBtn('edit-section', si, 'edit', 'Renommer')}${smallBtn('del-section', si, 'trash', 'Supprimer la rubrique', 'danger')}</div></div>
        ${m.items.map((i, ii) => html`<div class="menu-item">${plan().custom && i.photo && LK.img(i.photo, '', { badge: false })}<div><strong>${i.name}</strong>${i.desc && html`<p class="small mut">${i.desc}</p>`}</div><b class="p">${i.price}</b><div class="row" style="flex-wrap:nowrap">${smallBtn('edit-item', si + ':' + ii, 'edit', 'Modifier')}${smallBtn('del-item', si + ':' + ii, 'trash', 'Supprimer', 'danger')}</div></div>`)}
        <button type="button" class="btn sm" data-act="edit-item" data-id="${si}:-1" style="margin-top:12px">${icon('plus')}Ajouter un élément</button></div>`) : html`<div class="empty">${icon('list')}<p>Créez une première rubrique (Entrées, Coupes, Forfaits…).</p></div>`}`;
  },
  produits() {
    const list = cur().products || [];
    return html`<div class="between">${h1('Produits et services')}<button type="button" class="btn primary" data-act="edit-product" data-id="-1">${icon('plus')}Ajouter</button></div>
      ${list.length ? html`<div class="panel">${list.map((p, i) => html`<div class="menu-item"><div><strong>${p.name}</strong>${p.desc && html`<p class="small mut">${p.desc}</p>`}</div><b class="p">${p.price}</b><div class="row" style="flex-wrap:nowrap">${smallBtn('edit-product', i, 'edit', 'Modifier')}${smallBtn('del-product', i, 'trash', 'Supprimer', 'danger')}</div></div>`)}</div>` : html`<div class="empty">${icon('tag')}<p>Aucun produit ou service.</p></div>`}`;
  },
  horaires() {
    const h = cur().hours || {};
    const t = m => m == null ? '' : String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const inp = (d, n, v) => html`<input type="time" class="input" name="${d}-${n}" value="${v}" aria-label="${LK.days[d]} ${n % 2 ? 'fermeture' : 'ouverture'} ${n > 1 ? '2' : '1'}" style="padding:8px">`;
    return html`${h1('Horaires', 'Deux plages par jour. Laissez vide un jour fermé.')}<form class="stack" data-form="pro-hours">
      ${[1, 2, 3, 4, 5, 6, 0].map(d => { const [a, b] = h[d] || []; return html`<div class="panel"><h3 style="margin-bottom:8px">${LK.days[d]}</h3><div class="grid tight"><div class="row" style="flex-wrap:nowrap">${inp(d, 0, t(a && a[0]))}<span>–</span>${inp(d, 1, t(a && a[1]))}</div><div class="row" style="flex-wrap:nowrap">${inp(d, 2, t(b && b[0]))}<span>–</span>${inp(d, 3, t(b && b[1]))}</div></div></div>`; })}
      <button type="button" class="btn" data-act="copy-monday">${icon('copy')}Recopier le lundi jusqu’au vendredi</button>
      <button class="btn primary" type="submit">Enregistrer le brouillon</button></form>`;
  },
  contacts() {
    const s = cur();
    return html`${h1('Contacts')}<form class="panel form-grid" data-form="pro-contacts">
      ${LK.field('Téléphone', 'phone', { type: 'tel', value: s.phone, required: true })}
      ${LK.field('WhatsApp (facultatif)', 'whatsapp', { type: 'tel', value: (s.socials || {}).whatsapp })}
      ${LK.field('Site web', 'website', { type: 'url', value: s.website, full: true, placeholder: 'https://…' })}
      <button class="btn primary full" type="submit">Enregistrer le brouillon</button></form>`;
  },
  reseaux() {
    const so = cur().socials || {};
    return html`${h1('Réseaux sociaux', 'Collez l’adresse complète de chaque compte.')}<form class="panel form-grid" data-form="pro-socials">
      ${[['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['snapchat', 'Snapchat'], ['youtube', 'YouTube']].map(([k, l]) => LK.field(l, k, { type: 'url', value: so[k], placeholder: 'https://…', full: true }))}
      <button class="btn primary full" type="submit">Enregistrer le brouillon</button></form>`;
  },
  promotions() {
    const q = plan().promos, list = shopPromoList();
    if (!q) return html`${h1('Promotions')}${lock('Les promotions commencent avec Business', 'Affichez vos offres sur votre fiche, l’accueil et la recherche.')}`;
    const active = list.filter(p => p.status === 'active').length;
    return html`${h1('Promotions', 'Publiées immédiatement.')}${meter('Promotions actives', active, q)}
      ${list.map(p => html`<div class="panel between"><div><strong>${p.title}</strong><p class="small mut">${p.desc}</p><p class="small">${p.until ? 'Jusqu’au ' + LK.date(p.until) : 'Sans date de fin'} · <span class="badge ${p.status === 'active' ? 'ok' : 'warn'}">${p.status === 'active' ? 'Active' : 'En pause'}</span></p></div><div class="row"><button type="button" class="btn sm" data-act="toggle-promo" data-id="${p.id}">${p.status === 'active' ? 'Mettre en pause' : 'Activer'}</button>${smallBtn('edit-promo', p.id, 'edit', 'Modifier')}${smallBtn('del-promo', p.id, 'trash', 'Supprimer', 'danger')}</div></div>`)}
      <form class="panel form-grid" data-form="pro-promo"><h3 class="full" style="margin:0">Nouvelle promotion</h3>
        ${LK.field('Titre', 'title', { required: true, attrs: 'maxlength="50"' })}
        ${LK.field('Dernier jour', 'until', { type: 'date', attrs: `min="${LK.today()}"` })}
        ${LK.field('Conditions', 'desc', { full: true, required: true, attrs: 'maxlength="140"' })}
        <div class="full promo"><h3 data-live="title">Votre offre</h3><p data-live="desc">Aperçu en direct</p></div>
        <button class="btn primary full" type="submit" ${active >= q && raw('disabled')}>${active >= q ? 'Quota atteint' : 'Publier l’offre'}</button></form>`;
  },
  abonnement() {
    const current = shop().plan;
    return html`${h1('Abonnement', 'Formule actuelle : ' + plan().name)}
      <div class="demo-note">${icon('info')}<span>Aucun paiement : Stripe n’est pas encore branché. « Essayer » change la formule de démonstration sur cet appareil.</span></div>
      <div class="stack">${LK.db.plans.map(p => html`<div class="plan ${p.id}" style="padding:20px"><div class="between"><h3>${p.name}</h3>${p.id === current ? html`<span class="badge ok">Ma formule</span>` : html`<span class="mut">${p.price}</span>`}</div><ul>${p.perks.map(x => html`<li>${icon('check')}<span>${x}</span></li>`)}</ul>
        ${p.id !== current && html`<div class="row"><button type="button" class="btn primary" data-act="ask-plan" data-id="${p.id}">Demander ${p.name}</button><button type="button" class="btn" data-act="try-plan" data-id="${p.id}">Essayer (démo)</button></div>`}</div>`)}</div>`;
  },
  facturation() {
    const b = merchant().billing || {};
    return html`${h1('Facturation')}<div class="panel">${icon('card')} <span>Aucune facture ni aucun moyen de paiement : le paiement en ligne sera branché avec Stripe.</span></div>
      <form class="panel form-grid" data-form="pro-billing"><h3 class="full" style="margin:0">Informations de facturation</h3>
      ${LK.field('Raison sociale', 'company', { value: b.company, required: true })}
      ${LK.field('SIRET (14 chiffres)', 'siret', { value: b.siret, attrs: 'inputmode="numeric" maxlength="14" minlength="14"' })}
      ${LK.field('Adresse de facturation', 'address', { value: b.address, required: true, full: true })}
      ${LK.field('E-mail de facturation', 'email', { type: 'email', value: b.email, required: true, full: true })}
      <button class="btn primary full" type="submit">Enregistrer</button></form>`;
  },
  compte() {
    const m = merchant(), n = m.notif || { stats: true, offers: false };
    return html`${h1('Paramètres du compte')}<form class="panel form-grid" data-form="pro-account">
      ${LK.field('Nom du responsable', 'name', { value: m.name, required: true })}
      ${LK.field('E-mail', 'email', { type: 'email', value: m.email, required: true })}
      <div class="full">${LK.check('Recevoir un bilan mensuel (quand l’envoi d’e-mails sera branché)', 'stats', n.stats)}${LK.check('Recevoir les nouveautés LOKUP', 'offers', n.offers)}</div>
      <button class="btn primary full" type="submit">Enregistrer</button></form>
      <div class="panel between"><p class="mut small">Déconnectez-vous sur un appareil partagé.</p><button type="button" class="btn" data-act="logout">${icon('logout')}Se déconnecter</button></div>`;
  }
};

const items = [['tableau', 'Tableau de bord', 'home'], ['stats', 'Statistiques', 'chart'], ['fiche', 'Ma fiche', 'store'], ['logo', 'Logo et couverture', 'star'], ['photos', 'Photos', 'image'], ['videos', 'Vidéos', 'video'], ['galerie', 'Galerie', 'layers'], ['menu', 'Menus et catalogues', 'list'], ['produits', 'Produits et services', 'tag'], ['horaires', 'Horaires', 'clock'], ['contacts', 'Contacts', 'phone'], ['reseaux', 'Réseaux sociaux', 'share'], ['promotions', 'Promotions', 'spark'], ['abonnement', 'Abonnement', 'shield'], ['facturation', 'Facturation', 'card'], ['compte', 'Paramètres', 'settings']];
const space = LK.space(main, {
  items,
  who: html`<div class="row">${LK.logo(shop())}<span><strong>${shop().name}</strong><br><span class="small mut">${plan().name}</span></span></div>`,
  render: key => html`${sess.fromAdmin && html`<div class="demo-note between"><span>Vous gérez ce commerce depuis l’administration.</span><button type="button" class="btn sm" data-act="back-admin">Revenir</button></div>`}${key !== 'abonnement' && draftBar()}${V[key]()}`,
  after: (key, view) => {
    if (key === 'fiche') { const u = new URL(LK.shopUrl(shop()), location.href); u.searchParams.set('preview', '1'); view.insertAdjacentHTML('beforeend', String(html`<section class="live"><h2>Aperçu de votre fiche</h2><p class="mut small">Il reprend vos informations enregistrées, brouillon compris.</p><iframe src="${u.href}" title="Aperçu de la fiche publique"></iframe></section>`)); }
    if (key === 'tableau') view.insertAdjacentHTML('afterbegin', String(html`<section class="apercu"><div><h2>Votre vitrine en ligne</h2><p class="mut">Voici la carte que voient les clients. Touchez-la pour ouvrir votre fiche publique.</p><a class="btn primary" href="${LK.shopUrl(shop())}">Voir ma fiche publique</a></div>${LK.card(shop())}</section>`));
    view.querySelectorAll('[data-upload]').forEach(input => {
      input.addEventListener('change', () => upload(input.dataset.upload, [...input.files]));
      const z = input.closest('.drop');
      ['dragover', 'dragenter'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.add('over'); }));
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('over'); upload(input.dataset.upload, [...e.dataTransfer.files]); });
    });
    const promo = view.querySelector('[data-form=pro-promo]');
    if (promo) promo.addEventListener('input', () => { view.querySelector('[data-live=title]').textContent = promo.elements.title.value || 'Votre offre'; view.querySelector('[data-live=desc]').textContent = promo.elements.desc.value || 'Aperçu en direct'; });
  }
});

async function upload(kind, files) {
  const s = shop();
  if (kind === 'photo') { const room = plan().photos - s.photos.length; if (files.length > room) LK.toast('Seules ' + room + ' photos peuvent encore être ajoutées.', true); files = files.slice(0, room); }
  else files = files.slice(0, 1);
  let added = 0;
  for (const f of files) {
    try {
      if (!/^image\//.test(f.type)) throw new Error('Choisissez une image.');
      const m = await LK.upload(f, { shopId: s.id, folder: kind === 'logo' ? 'Logos' : 'Photos commerces', by: 'merchant', status: 'pending', alt: s.name });
      if (kind === 'photo') s.photos.push(m.id);
      if (kind === 'cover') { s.cover = m.id; if (s.draft) delete s.draft.cover; }
      if (kind === 'logo') { s.logo = m.id; if (s.draft) delete s.draft.logo; }
      added++;
    } catch (e) { LK.toast(e.message, true); }
  }
  if (added) { log('Média à valider : ' + s.name); save(LK.plural(added, 'média importé', 'médias importés') + ' · en attente de validation'); }
}

/* ---------- formulaires ---------- */
const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
LK.forms['pro-fiche'] = (d, form, fd) => setDraft(Object.assign(d, LK.geo.coords(d, cur().city), { trades: fd.getAll('trades'), activities: d.activities.split(',').map(x => x.trim()).filter(Boolean), modes: ['shop', 'mobile', 'home', 'online'].filter(k => d['m_' + k]), tags: d.tags.split(',').map(x => x.trim()).filter(Boolean), infos: lines(d.infos) }));
LK.forms['pro-contacts'] = d => setDraft({ phone: d.phone, website: d.website, socials: Object.assign({}, cur().socials, { whatsapp: d.whatsapp }) });
LK.forms['pro-socials'] = d => setDraft({ socials: Object.assign({}, cur().socials, d) });
LK.forms['pro-hours'] = (d, form) => {
  const min = v => v ? +v.slice(0, 2) * 60 + +v.slice(3) : null, hours = {};
  for (let day = 0; day < 7; day++) {
    hours[day] = [];
    for (const n of [0, 2]) {
      const a = min(d[day + '-' + n]); let b = min(d[day + '-' + (n + 1)]);
      if ((a == null) !== (b == null)) return LK.toast(LK.days[day] + ' : indiquez l’ouverture et la fermeture.', true);
      if (a == null) continue;
      if (b <= a) b += 1440;
      hours[day].push([a, b]);
    }
    hours[day].sort((x, y) => x[0] - y[0]);
    if (hours[day].length === 2 && hours[day][0][1] > hours[day][1][0]) return LK.toast(LK.days[day] + ' : les deux plages se chevauchent.', true);
  }
  setDraft({ hours });
};
LK.forms['pro-video'] = async (d, form) => {
  const btn = form.querySelector('button[type=submit]'), file = form.elements.file.files[0], s = shop();
  if (shopVids().length >= plan().videos) return LK.toast('Quota de vidéos atteint.', true);
  if (!file || !/^video\//.test(file.type)) return LK.toast('Choisissez un fichier vidéo.', true);
  btn.disabled = true; btn.textContent = 'Import en cours…';
  try {
    const m = await LK.upload(file, { shopId: s.id, folder: 'Vidéos', by: 'merchant', status: 'pending', name: d.title });
    LK.db.videos.push({ id: LK.uid('vid'), title: d.title, desc: d.desc, mediaId: m.id, poster: m.poster, shopId: s.id, catId: s.catId, type: d.type, status: 'published', featured: false, placements: ['videos', 'category'], position: LK.db.videos.length + 1, by: 'merchant', createdAt: LK.today() });
    log('Vidéo à valider : ' + s.name); save('Vidéo importée · en attente de validation');
  } catch (e) { LK.toast(e.message, true); btn.disabled = false; btn.textContent = 'Importer'; }
};
LK.forms['pro-promo'] = d => {
  if (shopPromoList().filter(p => p.status === 'active').length >= plan().promos) return LK.toast('Quota de promotions atteint.', true);
  if (d.until && d.until < LK.today()) return LK.toast('La date de fin est déjà passée.', true);
  LK.db.promos.push({ id: LK.uid('pr'), shopId: shop().id, title: d.title, desc: d.desc, until: d.until, status: 'active', createdAt: LK.today() });
  log('Nouvelle promotion : ' + shop().name); save('Offre publiée');
};
LK.forms['pro-billing'] = d => { merchant().billing = d; save('Informations enregistrées'); };
LK.forms['pro-account'] = d => { Object.assign(merchant(), { name: d.name, email: d.email, notif: { stats: !!d.stats, offers: !!d.offers } }); save('Compte enregistré'); };

/* ---------- actions ---------- */
const move = (list, i, d) => { const j = i + d; if (i < 0 || j < 0 || j >= list.length) return false; [list[i], list[j]] = [list[j], list[i]]; return true; };
const ask = async (text, fn) => { if (await LK.confirm(text, 'Supprimer')) fn(); };
const itemForm = (title, item, withPhoto, onSave, isProd) => {
  const s = shop();
  const m = LK.modal(title, html`<form class="form-grid" data-form="pro-item">
    ${LK.field('Nom', 'name', { value: item.name, required: true })}${LK.field('Prix', 'price', { value: item.price, placeholder: '12 € ou Sur demande' })}
    ${LK.field('Description', 'desc', { value: item.desc, full: true })}
    ${isProd && LK.field('Catégorie', 'cat', { value: item.cat, placeholder: 'Ex. : Accessoires' })}${LK.field('Disponibilité', 'dispo', { type: 'select', value: item.dispo, options: [['', 'Disponible'], ['non', 'Indisponible']] })}
    <div class="full"><p class="small mut">Aperçu</p><div class="prod" data-apercu></div></div>
    ${withPhoto && LK.field('Photo', 'photo', { type: 'select', full: true, value: item.photo, options: [['', 'Aucune'], ...s.photos.map((p, i) => [p, 'Photo ' + (i + 1) + ' de ma galerie']), ...(item.photo && !s.photos.includes(item.photo) ? [[item.photo, 'Photo actuelle']] : [])] })}
    <button class="btn primary full" type="submit">Enregistrer</button></form>`);
  const form = m.el.querySelector('form'), box = form.querySelector('[data-apercu]');
  const show = () => { const d = Object.fromEntries(new FormData(form)); box.innerHTML = String(LK.html`<span><strong>${d.name || 'Nom du produit'}</strong><small>${d.desc}</small><em>${d.price}${d.dispo === 'non' && LK.html`<i>Indisponible</i>`}</em></span>${d.photo && LK.img(d.photo, '', { badge: false })}`); LK.mount(box); };
  form.addEventListener('input', show); show();
  LK.forms['pro-item'] = d => { onSave(Object.assign({}, item, d)); m.close(); };
};
Object.assign(LK.actions, {
  'back-admin'() { Object.assign(sess, { role: 'admin', fromAdmin: false }); if (LK.save()) location.href = LK.url('admin#commerces'); },
  preview() {
    const m = LK.modal('Aperçu de ma fiche', html`<div class="row"><button type="button" class="chip on" data-w="390px">Téléphone</button><button type="button" class="chip" data-w="100%">Ordinateur</button></div><div class="frame-preview" style="max-width:390px"><iframe title="Aperçu de la fiche" src="${LK.shopUrl(shop(), { preview: 1 })}"></iframe></div>`, { wide: true });
    m.el.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { m.el.querySelector('.frame-preview').style.maxWidth = b.dataset.w; m.el.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === b)); }));
  },
  publish() { const s = shop(); Object.assign(s, s.draft); s.draft = null; log('Fiche mise à jour : ' + s.name); save('Publié : la fiche est à jour'); },
  async discard() { if (await LK.confirm('Abandonner les modifications non publiées ?', 'Abandonner')) { shop().draft = null; save('Brouillon supprimé'); } },
  'set-cover'(el) { const s = shop(); s.cover = el.dataset.id; if (s.draft) delete s.draft.cover; save('Couverture modifiée'); },
  'remove-logo'() { const s = shop(); s.logo = ''; if (s.draft) delete s.draft.logo; save('Logo retiré'); },
  'del-photo'(el) { ask('Supprimer cette photo ?', () => { const s = shop(), id = el.dataset.id, m = LK.media(id); s.photos = s.photos.filter(x => x !== id); if (s.cover === id) s.cover = ''; if (m && m.by === 'merchant') LK.removeMedia(id); save('Photo supprimée'); }); },
  'move-photo'(el) { const [id, d] = el.dataset.id.split(':'), list = shop().photos; if (move(list, list.indexOf(id), +d)) save(); },
  'move-video'(el) {
    const [id, d] = el.dataset.id.split(':'), list = shopVids(), i = list.findIndex(v => v.id === id), slots = list.map(v => v.position);
    if (move(list, i, +d)) { list.forEach((v, k) => { v.position = slots[k]; }); save(); }
  },
  'del-video'(el) { ask('Supprimer cette vidéo ?', () => { const v = LK.video(el.dataset.id), m = v && LK.media(v.mediaId); LK.db.videos = LK.db.videos.filter(x => x.id !== el.dataset.id); if (m && m.by === 'merchant') LK.removeMedia(m.id); save('Vidéo supprimée'); }); },
  'toggle-promo'(el) {
    const p = LK.db.promos.find(p => p.id === el.dataset.id);
    if (p.status !== 'active' && shopPromoList().filter(x => x.status === 'active').length >= plan().promos) return LK.toast('Quota de promotions atteint.', true);
    p.status = p.status === 'active' ? 'paused' : 'active'; save();
  },
  'edit-promo'(el) {
    const p = shopPromoList().find(x => x.id === el.dataset.id);
    const m = LK.modal('Modifier la promotion', html`<form class="form-grid" data-form="pro-promo-edit">${LK.field('Titre', 'title', { value: p.title, required: true, full: true })}${LK.field('Description', 'desc', { value: p.desc, full: true })}${LK.field('Fin (facultatif)', 'until', { type: 'date', value: p.until })}<button type="submit" class="btn primary full">Enregistrer</button></form>`);
    LK.forms['pro-promo-edit'] = d => { if (d.until && d.until < LK.today()) return LK.toast('La date de fin est déjà passée.', true); Object.assign(p, { title: d.title, desc: d.desc, until: d.until }); m.close(); save('Promotion mise à jour'); };
  },
  'del-promo'(el) { ask('Supprimer cette promotion ?', () => { LK.db.promos = LK.db.promos.filter(p => p.id !== el.dataset.id); save('Promotion supprimée'); }); },
  'edit-section'(el) {
    const menu = LK.clone(cur().menu || []), i = el.dataset.id == null ? -1 : +el.dataset.id;
    const m = LK.modal(i < 0 ? 'Nouvelle rubrique' : 'Renommer la rubrique', html`<form class="stack" data-form="pro-section">${LK.field('Nom de la rubrique', 'section', { value: i < 0 ? '' : menu[i].section, required: true })}<button class="btn primary" type="submit">Enregistrer</button></form>`);
    LK.forms['pro-section'] = d => { if (i < 0) menu.push({ section: d.section, items: [] }); else menu[i].section = d.section; m.close(); setDraft({ menu }); };
  },
  'del-section'(el) { ask('Supprimer cette rubrique et ses éléments ?', () => { const menu = LK.clone(cur().menu); menu.splice(+el.dataset.id, 1); setDraft({ menu }); }); },
  'edit-item'(el) {
    const [si, ii] = el.dataset.id.split(':').map(Number), menu = LK.clone(cur().menu);
    itemForm(ii < 0 ? 'Nouvel élément' : 'Modifier', ii < 0 ? { name: '', desc: '', price: '', photo: '' } : menu[si].items[ii], plan().custom, item => { if (ii < 0) menu[si].items.push(item); else menu[si].items[ii] = item; setDraft({ menu }); });
  },
  'del-item'(el) { const [si, ii] = el.dataset.id.split(':').map(Number); ask('Supprimer cet élément ?', () => { const menu = LK.clone(cur().menu); menu[si].items.splice(ii, 1); setDraft({ menu }); }); },
  'edit-product'(el) {
    const i = +el.dataset.id, list = LK.clone(cur().products || []);
    itemForm(i < 0 ? 'Nouveau produit ou service' : 'Modifier', i < 0 ? { name: '', desc: '', price: '' } : list[i], plan().custom, item => { if (i < 0) list.push(item); else list[i] = item; setDraft({ products: list }); }, true);
  },
  'del-product'(el) { ask('Supprimer cet élément ?', () => { const list = LK.clone(cur().products); list.splice(+el.dataset.id, 1); setDraft({ products: list }); }); },
  'copy-monday'() {
    const f = D.querySelector('[data-form=pro-hours]');
    for (let d = 2; d <= 5; d++) for (let n = 0; n < 4; n++) f.elements[d + '-' + n].value = f.elements['1-' + n].value;
    LK.toast('Lundi recopié : pensez à enregistrer.');
  },
  'ask-plan'(el) {
    const s = shop(), m = merchant();
    LK.db.leads.unshift({ id: LK.uid('l'), kind: 'plan', name: s.name, contact: m.name, email: m.email, phone: s.phone, city: LK.city(s.city).name, plan: el.dataset.id, shopId: s.id, message: 'Changement de formule demandé.', status: 'à rappeler', createdAt: LK.today() });
    log('Changement de formule demandé : ' + s.name); save('Demande enregistrée pour l’équipe LOKUP');
  },
  async 'try-plan'(el) {
    const p = LK.plan(el.dataset.id);
    if (!await LK.confirm('Passer votre fiche de démonstration en ' + p.name + ' ? Aucun paiement. Les médias hors quota sont masqués, jamais supprimés.', 'Essayer')) return;
    shop().plan = p.id; if (LK.save()) location.reload();
  }
});
LK.mount(main);
})();
