/* LOKUP — socle : données locales, composants, animations.
   Aucune connexion serveur : tout reste dans ce navigateur (localStorage + IndexedDB).
   Supabase et Stripe seront branchés plus tard à la place de l'adaptateur « Store ». */
(function () {
'use strict';
const D = document, W = window, B = D.body;
const LK = W.LK = {};
LK.root = B.dataset.root || '';
LK.page = B.dataset.page || '';
LK.reduced = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
LK.params = new URLSearchParams(location.search);
LK.preview = LK.params.get('preview') === '1';
const explicit = location.protocol === 'file:' || B.dataset.explicit === '1';

/* Une transition de page annulée par le navigateur ne doit pas remonter comme une erreur. */
['pageswap', 'pagereveal'].forEach(t => W.addEventListener(t, e => {
  const v = e.viewTransition; if (v) [v.ready, v.finished, v.updateCallbackDone].forEach(p => p && p.catch(() => {}));
}));

/* ---------- texte ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
LK.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = LK.raw = s => new Safe(s);
const val = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(val).join('') : v instanceof Safe ? v.s : LK.esc(v);
const html = LK.html = (str, ...v) => new Safe(str.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
LK.norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
LK.slug = s => LK.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
LK.uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
LK.plural = (n, one, many) => n + ' ' + (n > 1 ? (many || one + 's') : one);
LK.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
LK.date = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };

/* ---------- adresses ---------- */
LK.url = (route = '', params) => {
  let hash = ''; const h = route.indexOf('#');
  if (h >= 0) { hash = route.slice(h); route = route.slice(0, h); }
  let u = LK.root + (route ? route.replace(/\/?$/, '/') : '') + (explicit ? 'index.html' : '');
  if (!u) u = './';
  if (params) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null && v !== false) q.set(k, v); });
    if (String(q)) u += '?' + q;
  }
  return u + hash;
};
LK.href = h => !h ? LK.url() : h[0] === '#' || /^(https?:|mailto:|tel:)/i.test(h) ? h : /^[a-z][\w+.-]*:/i.test(h) ? LK.url() : LK.url(h);
LK.catUrl = c => c.static === false ? LK.url('categories', { id: c.id }) : LK.url('categories/' + c.id);
LK.shopUrl = (s, extra) => s.static ? LK.url(s.path, extra) : LK.url('commerce', Object.assign({ id: s.id }, extra));

/* ---------- données ---------- */
const KEY = 'lokup.v1';
const clone = o => JSON.parse(JSON.stringify(o));
LK.clone = clone;
/* Si data.js a été remplacé sur le serveur (rev différent), le nouveau contenu s'applique
   et les données propres au visiteur (favoris, session, demandes…) sont conservées. */
/* Les images intégrées à data.js (export de l'administration) ne sont pas recopiées dans le
   stockage du navigateur, limité à quelques Mo : seule leur position y est notée. */
const inline = [];
(function walk(o) { Object.values(o).forEach(v => { if (typeof v === 'string') { if (v.startsWith('data:') && !inline.includes(v)) inline.push(v); } else if (v && typeof v === 'object') walk(v); }); })(W.LK_SEED);
const pack = (k, v) => typeof v === 'string' && v.startsWith('data:') && inline.includes(v) ? '\u0001' + inline.indexOf(v) : v;
const unpack = (k, v) => typeof v === 'string' && v[0] === '\u0001' ? inline[+v.slice(1)] || '' : v;
function load() {
  const seed = W.LK_SEED;
  try {
    const s = JSON.parse(localStorage.getItem(KEY), unpack);
    if (s && s.version === seed.version) return s.rev === seed.rev ? s : Object.assign(clone(seed), { user: s.user, session: s.session, leads: s.leads, clients: s.clients, merchants: s.merchants });
  } catch (e) {}
  return clone(seed);
}
LK.db = load();
/* [titre, texte, bouton, destination, icône] */
const X = LK.EXTRA = {
  'mot-de-passe-oublie': ['Mot de passe oublié', 'Indiquez l’e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.', 'Recevoir le lien', '', 'lock'],
  'nouveau-mot-de-passe': ['Nouveau mot de passe', 'Choisissez au moins 8 caractères.', 'Enregistrer', '', 'lock'],
  'verifier-email': ['Vérifiez votre boîte mail', 'Ouvrez le lien que nous vous avons envoyé. Pensez à regarder dans les indésirables.', 'Retour à l’accueil', '', 'inbox'],
  'email-confirme': ['Adresse confirmée', 'Votre compte est prêt.', 'Me connecter', 'connexion', 'check'],
  'paiement-reussi': ['Merci pour votre commande', 'Votre formule sera activée dès que le paiement sera confirmé.', 'Aller à mon espace', 'pro', 'check'],
  'paiement-annule': ['Paiement annulé', 'Vous avez quitté le paiement avant la fin.', 'Revoir les formules', 'partenaire', 'x'],
  'paiement-echoue': ['Le paiement n’a pas abouti', 'Vérifiez votre carte ou essayez un autre moyen de paiement.', 'Réessayer', 'partenaire', 'x'],
  'merci': ['Merci pour votre message', 'Votre demande a bien été enregistrée.', 'Retour à l’accueil', '', 'check'],
  'aide': ['Centre d’aide', '## Trouver un commerce\n\nUtilisez la recherche ou la page Découvrir.\n\n## Ajouter mon commerce\n\nRemplissez la demande sur la page Devenir partenaire.', 'Nous contacter', 'contact', 'info'],
  'remboursement': ['Remboursement et résiliation', '## Résiliation\n\n[Délai et démarche à compléter]\n\n## Remboursement\n\n[Conditions à compléter]', 'Nous contacter', 'contact', 'info'],
  'cookies': ['Cookies et stockage', 'Le site garde sur votre appareil vos favoris, votre session et vos préférences.\n\n[Services tiers à compléter]', 'Confidentialité', 'confidentialite', 'info'],
  'accessibilite': ['Accessibilité', '[État de conformité à compléter]\n\nUne difficulté pour utiliser le site ? Écrivez-nous.', 'Nous contacter', 'contact', 'info'],
  'supprimer-mon-compte': ['Supprimer mon compte', 'Envoyez-nous votre demande avec l’adresse e-mail du compte.', 'Faire la demande', 'contact', 'user'],
  'maintenance': ['Nous revenons bientôt', 'Le site est en cours de mise à jour.', 'Réessayer', '', 'tool'],
  'plan-du-site': ['Plan du site', 'Toutes les pages au même endroit.', '', '', 'layers']
};
LK.extraPage = k => { if (!X[k]) return null; const [title, text, button, to, icon] = X[k]; return Object.assign({ title, text, button, to, icon }, (LK.db.extra || {})[k]); };
LK.db.extra = LK.db.extra || {};
if (!LK.db.extra._seeded) {
  ['draft', 'published'].forEach(v => {
    const home = LK.db.cms[v].home, at = home.findIndex(s => s.type === 'cta');
    home.splice(at < 0 ? home.length : at, 0,
      { id: 'x-pour-qui', type: 'cards', visible: true, kicker: 'Pour vous', title: 'Pensé pour les clients', accent: 'et les commerçants.', items: [['Côté client', 'Cherchez, gardez vos favoris et voyez qui est ouvert.'], ['Côté commerçant', 'Montrez votre logo, vos photos, vos vidéos et vos offres.']] },
      { id: 'x-faq', type: 'faq', visible: true, kicker: 'Aide', title: 'Vos questions', accent: 'fréquentes.', items: [['Comment ajouter mon commerce ?', 'Remplissez la demande sur la page Devenir partenaire.'], ['Comment garder un commerce en favori ?', 'Touchez le cœur sur sa carte.'], ['J’ai oublié mon mot de passe', 'Ouvrez la page « Mot de passe oublié » depuis la connexion.']] });
  });
  LK.db.extra._seeded = true;
}
if (!LK.db.extra.v10) {
  ['draft', 'published'].forEach(v => { const h = LK.db.cms[v].home, add = (after, s) => { if (h.some(x => x.id === s.id || (!['cta', 'cards'].includes(s.type) && x.type === s.type))) return; const i = h.findIndex(x => x.type === after); h.splice(i < 0 ? h.length : i + 1, 0, Object.assign({ visible: true, kicker: '', text: '', items: [], images: [], buttons: [], source: { mode: 'auto', limit: 8, ids: [] } }, s)); };
    add('solution', { id: 'v-prox', type: 'cta', title: 'Les pros difficiles à trouver', accent: 'sur Google.', text: 'Food trucks, vendeurs indépendants, artisans et prestataires présents surtout sur les réseaux sociaux : une fiche réunit leurs informations.', buttons: [{ label: 'Retrouver un commerce', href: 'retrouver' }] });
    add('videos', { id: 'v-promos', type: 'promos', title: 'Les offres', accent: 'du moment.' });
    add('partner', { id: 'v-pro', type: 'cards', title: 'Ce que LOKUP apporte', accent: 'aux commerçants.', items: [['Sans site Internet', 'Coordonnées, horaires et contacts sur une fiche.'], ['Photos et vidéos', 'Montrez votre travail.'], ['Offres', 'Annoncez vos promotions.']] });
    const f = h.find(x => x.id === 'x-faq'); if (f) f.items.push(['Peut-on commander sur LOKUP ?', 'Non, vous contactez directement le commerce.'], ['Les commerces affichés sont-ils réels ?', 'Les fiches marquées « Démo » sont fictives.'], ['Faut-il un site Internet ?', 'Non, la fiche LOKUP réunit vos informations.']);
  });
  LK.db.extra.v10 = true;
}
LK.save = quiet => {
  try { localStorage.setItem(KEY, JSON.stringify(LK.db, pack)); return true; }
  catch (e) { if (!quiet) LK.toast('Stockage plein ou bloqué : la modification n’est pas enregistrée.', true); return false; }
};
LK.reset = () => { try { localStorage.removeItem(KEY); indexedDB.deleteDatabase('lokup'); } catch (e) {} LK.db = clone(W.LK_SEED); };
/* Mise à jour immédiate des pages ouvertes (même navigateur). */
const sig = d => JSON.stringify([d.shops, d.categories, d.cities, d.plans, d.media, d.videos, d.promos, d.cms.published, d.extra], pack);
let shown = sig(LK.db), dirty = false;
D.addEventListener('input', () => { dirty = true; });
D.addEventListener('submit', () => { dirty = false; });
const reload = () => { try { sessionStorage.setItem('lk-y', scrollY); } catch (e) {} location.reload(); };
const redraw = LK.redraw = () => {
  if (dirty || D.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) {
    if (!D.querySelector('.lk-new')) { const n = D.createElement('button'); n.type = 'button'; n.className = 'btn primary lk-new'; n.textContent = 'Nouveautés disponibles : actualiser'; n.onclick = reload; B.append(n); }
    return;
  }
  shown = sig(LK.db);
  if (LK.onSync) LK.onSync(); else reload();
};
const sync = () => {
  try { if (!localStorage.getItem(KEY)) return; } catch (e) { return; }
  LK.db = load();
  if (sig(LK.db) !== shown) redraw();
};
D.addEventListener('DOMContentLoaded', () => ['supabase', 'sync'].forEach(n => { const t = D.createElement('script'); t.src = LK.root + 'assets/js/' + n + '.js'; t.async = false; D.head.append(t); }));
W.addEventListener('storage', e => { if (e.key === KEY) sync(); });
W.addEventListener('pageshow', e => { if (e.persisted) sync(); });
D.addEventListener('visibilitychange', () => { if (!D.hidden) sync(); });
W.addEventListener('load', () => { try { const y = sessionStorage.getItem('lk-y'); if (y) { sessionStorage.removeItem('lk-y'); setTimeout(() => scrollTo({ top: +y, behavior: 'instant' }), 80); } } catch (e) {} });

const by = (list, id) => LK.db[list].find(x => x.id === id);
LK.shop = id => by('shops', id);
LK.cat = id => by('categories', id) || { id: '', name: 'Autres', single: 'Commerce', icon: 'spark', image: '' };
LK.city = id => by('cities', id) || { id: id, name: id || '', lat: 45.19, lng: 5.72, zips: [] };
LK.plan = id => by('plans', id) || LK.db.plans[0];
LK.media = id => by('media', id);
LK.video = id => by('videos', id);
LK.categories = () => LK.db.categories.filter(c => c.visible !== false).sort((a, b) => a.order - b.order);
LK.published = () => LK.db.shops.filter(s => s.status === 'published');
LK.okMedia = ref => { const m = LK.media(ref); return !m || m.status === 'approved' || (LK.preview && m.status === 'pending'); };
LK.photos = s => s.photos.filter(LK.okMedia).slice(0, LK.plan(s.plan).photos);
LK.cover = s => s.cover && LK.okMedia(s.cover) ? s.cover : LK.photos(s)[0] || '';
LK.shopVideos = s => LK.db.videos.filter(v => v.shopId === s.id && v.status === 'published' && LK.okMedia(v.mediaId))
  .sort((a, b) => a.position - b.position).slice(0, LK.plan(s.plan).videos);
LK.videos = () => LK.published().flatMap(LK.shopVideos).sort((a, b) => a.position - b.position);
LK.shopPromos = s => LK.db.promos.filter(p => p.shopId === s.id && p.status === 'active' && (!p.until || p.until >= LK.today())).slice(0, LK.plan(s.plan).promos);
LK.cms = page => { const set = LK.preview ? LK.db.cms.draft : LK.db.cms.published; const l = set[page] || []; return l.map(s => String(s.text).includes('[Racontez') ? (W.LK_SEED.cms.published[page] || []).find(x => x.id === s.id) || s : s); };

/* ---------- médias et fichiers importés ---------- */
LK.ref = ref => {
  const m = ref && LK.media(ref), r = m ? m.ref : /^(m|lib)-/.test(ref || '') ? '' : ref || '';
  return r.startsWith('demo/') && !(W.LK_MEDIA && W.LK_MEDIA[r]) ? '' : r;
};
LK.src = ref => { const r = LK.ref(ref); if (!r || r.startsWith('idb:')) return ''; if (W.LK_MEDIA && W.LK_MEDIA[r]) return W.LK_MEDIA[r]; return /^(https?:|data:|blob:)/.test(r) ? r : LK.root + 'assets/media/' + r.replace(/^(demo\/.+)\.jpg$/, '$1.webp'); };
LK.img = (ref, alt = '', o = {}) => {
  const r = LK.ref(ref); let tag = '';
  if (r.startsWith('idb:')) tag = `<img data-idb="${LK.esc(r.slice(4))}" alt="${LK.esc(alt)}">`;
  else if (r) tag = `<img src="${LK.esc(LK.src(r))}" alt="${LK.esc(alt)}" loading="${o.eager ? 'eager' : 'lazy'}" decoding="async">`;
  return raw(`<div class="media ${o.cls || ''}" ${o.attrs || ''}>${tag}${r.startsWith('demo/') && o.badge !== false ? '<span class="badge demo">Photo démo</span>' : ''}</div>`);
};
let idbP;
const idb = () => idbP || (idbP = new Promise((res, rej) => {
  const r = indexedDB.open('lokup', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('blobs');
  r.onsuccess = () => res(r.result); r.onerror = () => { idbP = null; rej(r.error); };
}));
const tx = (mode, fn) => idb().then(db => new Promise((res, rej) => {
  const t = db.transaction('blobs', mode), q = fn(t.objectStore('blobs'));
  t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error);
}));
const urlCache = {};
LK.blobUrl = async id => {
  if (!urlCache[id]) { const b = await tx('readonly', s => s.get(id)); if (!b) return ''; urlCache[id] = URL.createObjectURL(b); }
  return urlCache[id];
};
LK.hydrate = (root = D) => root.querySelectorAll('[data-idb]').forEach(async n => {
  const id = n.getAttribute('data-idb'); n.removeAttribute('data-idb');
  try { const u = await LK.blobUrl(id); if (u) { n.src = u; if (n.tagName === 'VIDEO' && n.hasAttribute('autoplay')) n.play().catch(() => {}); } } catch (e) {}
});
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = D.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // fond blanc pour les logos transparents
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('image')), 'image/jpeg', .82));
}
function frame(blob) {
  return new Promise(res => {
    const v = D.createElement('video'), url = URL.createObjectURL(blob);
    let done = false;
    const end = b => { if (done) return; done = true; URL.revokeObjectURL(url); res(b); };
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
    v.onseeked = () => { const c = D.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(end, 'image/jpeg', .8); };
    v.onerror = () => end(null); setTimeout(() => end(null), 5000); v.src = url;
  });
}
/* Importe une photo ou une vidéo depuis l'appareil. Renvoie la fiche média créée. */
LK.upload = async (file, o = {}) => {
  const isImg = /^image\//.test(file.type), isVid = /^video\//.test(file.type);
  if (!isImg && !isVid) throw new Error('Format non pris en charge : choisissez une image ou une vidéo.');
  if (isImg && file.size > 15e6) throw new Error('Image trop lourde (15 Mo maximum).');
  if (isVid && file.size > 40e6) throw new Error('Vidéo trop lourde (40 Mo maximum).');
  const id = LK.uid('m-');
  let blob = file, poster = '';
  if (isImg) { try { blob = await shrink(file); } catch (e) { throw new Error('Image illisible par ce navigateur. Essayez en JPEG ou PNG.'); } }
  try {
    await tx('readwrite', s => s.put(blob, id));
    if (isVid) { const p = await frame(file); if (p) { await tx('readwrite', s => s.put(p, id + '-p')); poster = 'idb:' + id + '-p'; } }
  } catch (e) { throw new Error('Ce navigateur ne permet pas d’enregistrer le fichier (espace insuffisant ou navigation privée).'); }
  const m = { id, ref: 'idb:' + id, kind: isImg ? 'image' : 'video', name: o.name || file.name.replace(/\.\w+$/, ''), folder: o.folder || 'Bibliothèque', alt: o.alt || '', demo: false, shopId: o.shopId || '', status: o.status || 'approved', by: o.by || 'admin', poster };
  LK.db.media.push(m);
  if (!LK.save()) { LK.db.media.pop(); throw new Error('Enregistrement impossible : stockage plein.'); }
  return m;
};
LK.removeMedia = id => {
  const m = LK.media(id); if (!m) return;
  if (m.ref.startsWith('idb:')) { tx('readwrite', s => s.delete(id)).catch(() => {}); tx('readwrite', s => s.delete(id + '-p')).catch(() => {}); }
  const db = LK.db;
  db.media = db.media.filter(x => x.id !== id);
  db.shops.forEach(s => { s.photos = s.photos.filter(x => x !== id); if (s.cover === id) s.cover = ''; if (s.logo === id) s.logo = ''; });
  db.videos = db.videos.filter(v => v.mediaId !== id);
  LK.save();
};

/* ---------- icônes ---------- */
const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const IC = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', compass: c(12, 12, 9) + 'M15.5 8.5l-2 5-5 2 2-5z', play: 'M8 5v14l11-7z',
  heart: 'M12 20s-8-4.9-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6.1-8 11-8 11z', user: c(12, 8, 4) + 'M4 21c0-4 4-6 8-6s8 2 8 6',
  search: c(11, 11, 7) + 'M21 21l-4.5-4.5', pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z' + c(12, 9.5, 2.5),
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  globe: c(12, 12, 9) + 'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', clock: c(12, 12, 9) + 'M12 7v5l3 2',
  share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', route: 'M12 2.5l9.5 9.5-9.5 9.5L2.5 12zM9 15v-4h6M13 8.5l2.5 2.5-2.5 2.5',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z', check: 'M5 12.5l4.5 4.5L19 7.5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', x: 'M6 6l12 12M18 6L6 18', menu: 'M4 7h16M4 12h16M4 17h10',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', arrow: 'M4 12h16M14 6l6 6-6 6', plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3',
  image: 'M3 4h18v16H3zM21 16l-5-5-9 9' + c(8.5, 9.5, 1.5), video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' + c(12, 12, 3), up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', locate: c(12, 12, 5) + 'M12 2v5M12 17v5M2 12h5M17 12h5',
  filter: 'M4 6h16M7 12h10M10 18h4', bell: 'M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21h4', chart: 'M5 20V10M11 20V4M17 20v-7M2 20h20',
  card: 'M3 6h18v12H3zM3 10h18', settings: c(12, 12, 3) + 'M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10', store: 'M4 11v9h16v-9M3 9l2-5h14l2 5a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM10 20v-5h4v5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01', spark: 'M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3', sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M18.5 7a8 8 0 010 10',
  mute: 'M4 9h4l5-4v14l-5-4H4zM16 9l6 6M22 9l-6 6', download: 'M12 4v12M7 11l5 5 5-5M4 20h16', mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  chat: 'M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1z', instagram: 'M8 3h8a5 5 0 015 5v8a5 5 0 01-5 5H8a5 5 0 01-5-5V8a5 5 0 015-5zM17.5 6.5h.01' + c(12, 12, 4),
  facebook: 'M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z', tiktok: 'M14 4v11a4 4 0 11-4-4M14 4c.5 3 2.5 4.5 5 5',
  snapchat: 'M12 3c3 0 5 2 5 5v3l2 1-2 1.5c.5 2 2 3 4 3.5-1 1-3 1-3.5 2-2-.5-3 2-5.5 2s-3.5-2.5-5.5-2C6 18 4 18 3 17c2-.5 3.5-1.500 4-3.5L5 12l2-1V8c0-3 2-5 5-5z',
  info: c(12, 12, 9) + 'M12 11v6M12 7.5h.01', users: c(9, 8, 3.5) + 'M3 20c0-3.5 3-5 6-5s6 1.500 6 5M16 5a3.500 3.500 0 010 7M17 15c2.500.500 4 2 4 5',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', inbox: 'M4 5h16l1 9v5H3v-5zM3 14h5l1.5 2.5h5L16 14h5', folder: 'M3 6h6l2 2h10v11H3z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  fork: 'M7 3v18M5 3v5a2 2 0 004 0V3M17 3c-2 2-3 5-3 9h3v9', burger: 'M4 10c0-8 16-8 16 0zM3 14h18M4 17h16c0 4-16 4-16 0',
  pizza: 'M12 21L3 6c5-3 13-3 18 0zM9 9h.01M14.5 9h.01M12 14h.01', truck: 'M3 16V6h11v10M14 9h4l3 3v4h-1.5M9 17h6' + c(7, 17, 2) + c(17.500, 17, 2),
  bread: 'M6 20V11a4 4 0 011-7.5h10a4 4 0 011 7.5v9zM10 8v3M14 8v3', basket: 'M4 9h16l-1.5 11h-13zM8 9l3-6M16 9l-3-6',
  scissors: c(6, 7, 3) + c(6, 17, 3) + 'M8.5 8.500L20 18M8.500 15.500L20 6', razor: 'M5 3h14v5H5zM9 8v4h6V8M11 12v9h2v-9',
  shirt: 'M8 4L3 8l3 3 1-1v10h10V10l1 1 3-3-5-4c0 4-8 4-8 0z', car: 'M5 16v3M19 16v3M3 16v-4l2-5h14l2 5v4zM3 12h18M7 14h.01M17 14h.01',
  tool: 'M15 6.500a4 4 0 005 5l-9 9a2.100 2.100 0 01-3-3zM15 6.500L17 4a5 5 0 00-6 6'
};
const icon = LK.icon = (n, cls) => raw(`<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.spark}"/></svg>`);
const logoMark = '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5c92f6"/><stop offset=".55" stop-color="#2557e8"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><path fill="url(#lkg)" d="M16 2C9.4 2 4 7.2 4 13.7 4 22 16 30 16 30s12-8 12-16.300C28 7.200 22.600 2 16 2z"/><circle cx="16" cy="13.500" r="5.200" fill="#0A0F2C"/><circle cx="18" cy="11.800" r="1.700" fill="#fff"/></svg>';
LK.brand = () => raw(`<a class="brand" href="${LK.url()}" aria-label="LOKUP, accueil"><img src="${LK.root}assets/brand/lokup-nav.webp" alt="" width="348" height="132"></a>`);
LK.initials = n => String(n || '?').split(/\s+/).filter(w => w.length > 2 || /^[A-ZÉ]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
LK.logo = (s, cls = '') => s.logo && LK.okMedia(s.logo) ? html`<span class="logo ${cls}">${raw(String(LK.img(s.logo, '', { badge: false })).replace(/^<div[^>]*>|<\/div>$/g, ''))}</span>` : html`<span class="logo ${cls}" aria-hidden="true">${LK.initials(s.name)}</span>`;

/* ---------- horaires et distances ---------- */
LK.days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const hm = LK.hm = m => { m = m % 1440; const h = Math.floor(m / 60), n = m % 60; return h + 'h' + (n ? String(n).padStart(2, '0') : ''); };
LK.slots = list => list && list.length ? list.map(([a, b]) => hm(a) + ' – ' + hm(b)).join('  ·  ') : 'Fermé';
LK.openState = (s, now = new Date()) => {
  const h = s.hours || {}, day = now.getDay(), min = now.getHours() * 60 + now.getMinutes();
  if (!Object.values(h).some(x => x && x.length)) return { open: false, label: 'Horaires non renseignés' };
  for (const [a, b] of h[day] || []) if (min >= a && min < b) return { open: true, label: 'Ouvert · ferme à ' + hm(b) };
  for (const [, b] of h[(day + 6) % 7] || []) if (b > 1440 && min < b - 1440) return { open: true, label: 'Ouvert · ferme à ' + hm(b) };
  for (const [a] of h[day] || []) if (a > min) return { open: false, label: 'Fermé · ouvre à ' + hm(a) };
  for (let i = 1; i <= 7; i++) { const d = (day + i) % 7; if (h[d] && h[d].length) return { open: false, label: 'Fermé · ouvre ' + (i === 1 ? 'demain' : LK.days[d].toLowerCase()) + ' à ' + hm(h[d][0][0]) }; }
  return { open: false, label: 'Fermé' };
};
LK.status = s => { const o = LK.openState(s); return html`<span class="status ${o.open ? 'open' : ''}"><i></i>${o.label}</span>`; };
LK.dist = (a, b) => { const r = x => x * Math.PI / 180, d = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(d)); };
LK.km = d => d < 1 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : d.toFixed(d < 10 ? 1 : 0).replace('.', ',') + ' km';
LK.locate = () => new Promise((res, rej) => {
  if (!navigator.geolocation) return rej(new Error('Localisation indisponible.'));
  navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => rej(new Error('Position non autorisée. Choisissez une ville.')), { timeout: 8000 });
});

/* ---------- favoris, historique, statistiques ---------- */
LK.isFav = id => LK.db.user.favorites.includes(id);
LK.remember = (kind, v) => {
  const u = LK.db.user; if (!v || u.prefs.history === false) return;
  u.history[kind] = [v, ...u.history[kind].filter(x => x !== v)].slice(0, 20); LK.save(true);
};
LK.track = (id, kind) => {
  if (LK.preview) return;
  (LK.file = LK.file || []).push([id, kind]); /* envoi en ligne : live.js */
  const st = LK.db.stats[id] || (LK.db.stats[id] = {}), t = LK.today();
  const d = st[t] || (st[t] = {}); d[kind] = (d[kind] || 0) + 1; LK.save(true);
};
LK.favButton = (id, cls = 'fav', label) => html`<button type="button" class="${cls} ${LK.isFav(id) ? 'on' : ''}" data-act="fav" data-id="${id}" aria-pressed="${String(LK.isFav(id))}" aria-label="Favori">${icon('heart')}${label}</button>`;

/* ---------- cartes ---------- */
LK.badges = (s, o = {}) => html`${o.sponsored && html`<span class="badge sponsored">Sponsorisé</span>`}${s.plan === 'premium' && html`<span class="badge premium">${icon('spark')}Premium</span>`}${s.plan === 'business' && html`<span class="badge business">Business</span>`}${s.verified && html`<span class="badge verified">${icon('shield')}Vérifié</span>`}${LK.shopPromos(s).length > 0 && html`<span class="badge offer">Offre</span>`}${s.demo && html`<span class="badge demo">Démo</span>`}`;
LK.card = (s, o = {}) => { const cat = LK.cat(s.catId), paid = s.plan !== 'starter', promo = paid && LK.shopPromos(s)[0];
  const vids = paid ? LK.shopVideos(s).length : 0;
  return html`<article class="lkc k-${s.catId} p-${s.plan} ${o.sponsored ? 'is-sponsored' : ''}" data-key="${s.id}" ${o.reveal && raw(`data-reveal="${o.reveal}"`)}>
  <div class="lkc-photo"><span class="lkc-mark" aria-hidden="true">${icon(cat.icon || 'store')}</span>${LK.img(LK.cover(s), s.name, { badge: false })}<div class="tags">${o.sponsored && html`<span class="badge sponsored">Sponsorisé</span>`}${s.plan === 'premium' && html`<span class="badge premium">${icon('spark')}Premium</span>`}${s.plan === 'business' && html`<span class="badge business">Business</span>`}${s.demo && html`<span class="badge demo">Démo</span>`}</div>${LK.favButton(s.id)}${vids > 0 && html`<span class="lkc-vids">${icon('play')}${vids} vidéo${vids > 1 ? 's' : ''}</span>`}</div>
  <div class="lkc-body"><div class="lkc-name">${LK.logo(s, 'sm')}<h3>${s.name}</h3>${s.verified && html`<span class="lkc-ok" role="img" aria-label="Commerce vérifié" title="Vérifié">${icon('check')}</span>`}</div><p class="lkc-meta">${cat.single} · ${LK.city(s.city).name}${o.dist != null && ' · ' + LK.km(o.dist)}</p><p class="lkc-desc">${s.short}</p><p class="lkc-line">${LK.status(s)}</p>${promo && html`<p class="lkc-offer">${promo.title}</p>`}</div>
  <a class="go" href="${LK.shopUrl(s)}" aria-label="Voir la fiche de ${s.name}"></a></article>`; };
LK.rowCard = (s, o = {}) => html`<article class="shop-row ${o.sponsored ? 'is-sponsored' : ''}" data-key="${s.id}" ${o.reveal && raw(`data-reveal="${o.reveal}"`)}>
  ${LK.img(LK.cover(s), s.name, { badge: false })}
  <div class="stack" style="gap:3px"><div class="row" style="gap:5px">${LK.badges(s, o)}</div><div class="row" style="flex-wrap:nowrap">${LK.logo(s, 'sm')}<h3>${s.name}</h3></div>
    <p class="mut small">${LK.cat(s.catId).single} · ${LK.city(s.city).name}${o.dist != null && ' · ' + LK.km(o.dist)}</p>${LK.status(s)}</div>
  <a class="go" href="${LK.shopUrl(s)}" aria-label="Voir la fiche de ${s.name}"></a>${LK.favButton(s.id)}
</article>`;
LK.videoCard = (v, group = 'v', o = {}) => {
  const s = LK.shop(v.shopId), src = LK.src(v.mediaId);
  return html`<button type="button" class="vid" data-act="play" data-id="${v.id}" data-group="${group}" ${src && raw(`data-src="${LK.esc(src)}"`)} ${o.reveal && raw(`data-reveal="${o.reveal}"`)} aria-label="Lire la vidéo ${v.title}, ${s ? s.name : ''}">
    ${v.poster && v.poster.startsWith('idb:') ? html`<img data-idb="${v.poster.slice(4)}" alt="">` : v.poster ? html`<img src="${LK.src(v.poster)}" alt="" loading="lazy">` : ''}
    <span class="top-b">${s && s.plan === 'premium' && html`<span class="badge premium">Premium</span>`}${s && s.demo && html`<span class="badge demo">Démo</span>`}</span>
    <span class="play">${icon('play')}</span>
    <span class="cap">${s && LK.logo(s, 'sm')}<strong>${v.title}</strong><span class="small mut">${s ? s.name + ' · ' + LK.city(s.city).name : ''}</span></span></button>`;
};
/* Textes d’accueil : remplace seulement les anciens textes d’origine, jamais ceux modifiés dans l’admin. */
{ const TXT = { 'h-hero': { kicker: ['La découverte locale, réunie', 'Votre quartier dans une seule application', 'Introuvable sur Google ? Cherchez ici'], title: ['Tous les commerces près de chez vous,', 'Vos commerces de quartier,', 'Vous avez oublié son nom ?', 'Vous avez oublié son nom\u00a0?'], accent: ['au même endroit.', 'à portée de main.', 'Décrivez-le.'], text: ['Restaurants, boutiques, artisans et services : horaires, photos, vidéos et contacts sur une seule fiche.', 'Horaires, photos, vidéos et contact : de quoi choisir avant même de vous déplacer.', 'Horaires, photos, vidéos et contact de chaque commerce, réunis dans une seule application.', 'Un produit, une couleur, un quartier : écrivez ce qui vous revient. LOKUP cherche aussi les pros sans adresse fixe.'] } };
  ['draft', 'published'].forEach(v => LK.db.cms[v].home.forEach(s => { Object.entries(TXT[s.id] || {}).forEach(([k, l]) => { if (l.includes(s[k])) s[k] = l[l.length - 1]; });
    if (s.id === 'h-hero') (s.buttons || []).forEach(b => { if (b.label === 'Découvrir les commerces') b.label = 'Explorer les commerces'; }); })); }
/* Les anciennes teintes violettes des fiches passent au bleu. */
{ const T = {'#a78bfa': '#8baffa', '#c4b5fd': '#b5cafd'};
  (LK.db.shops || []).forEach(s => { if (T[s.accent]) s.accent = T[s.accent]; }); }
if (!LK.db.extra._v9) {
  ['draft', 'published'].forEach(v => { const h = LK.db.cms[v].home, at = h.findIndex(s => s.type === 'partner');
    h.splice(at < 0 ? h.length : at, 0, { id: 'v9-villes', type: 'cities', visible: true, kicker: 'Près de chez vous', title: 'Les commerces', accent: 'de votre ville.' }); });
  LK.db.extra._v9 = true;
}
['click', 'keydown'].forEach(n => document.addEventListener(n, e => { if (n === 'keydown' && e.key !== 'Escape') return;
  document.querySelectorAll('.dd[open]').forEach(d => { if (n === 'keydown' || !d.contains(e.target)) d.open = false; }); }));
if (!LK.db.extra._v9b) {
  ['draft', 'published'].forEach(v => { const h = LK.db.cms[v].home, put = (after, sec) => { if (h.some(x => x.type === sec.type)) return; const i = h.findIndex(x => x.type === after); h.splice(i < 0 ? h.length : i + 1, 0, sec); };
    put('categories', { id: 'v9-proches', type: 'nearby', visible: true, kicker: 'À proximité', title: 'Les commerces', accent: 'autour de vous.', source: { mode: 'auto', limit: 4, ids: [] } });
    put('shops', { id: 'v9-promos', type: 'promos', visible: true, kicker: 'En ce moment', title: 'Les offres', accent: 'des commerçants.', source: { mode: 'auto', limit: 8, ids: [] } }); });
  LK.db.extra._v9b = true;
}
LK.catCard = (cat, o = {}) => { const n = LK.published().filter(s => s.catId === cat.id).length; return html`<a class="cat" href="${LK.catUrl(cat)}" ${o.reveal && raw(`data-reveal="${o.reveal}"`)}>${LK.img(cat.image, '', { badge: false })}<div>${icon(cat.icon)}<strong>${cat.name}</strong><span class="small mut">${n ? LK.plural(n, 'commerce') : 'Bientôt'}</span></div></a>`; };

/* ---------- carrousels ---------- */
LK.carousel = (items, o = {}) => html`<div class="car ${o.cls || ''}" data-car ${o.auto && raw('data-auto')}>
  <div class="car-track" tabindex="0" role="region" aria-label="${o.label || 'Carrousel'}">${items}</div>
  <div class="car-foot"><div class="car-bar"><i></i></div><div class="car-arrows"><button type="button" class="btn icon sm" data-dir="-1" aria-label="Précédent">${icon('left')}</button><button type="button" class="btn icon sm" data-dir="1" aria-label="Suivant">${icon('right')}</button></div></div>
</div>`;
LK.carousels = (root = D) => root.querySelectorAll('[data-car]:not([data-on])').forEach(car => {
  car.dataset.on = 1;
  const t = car.querySelector('.car-track'), bar = car.querySelector('.car-bar i'), foot = car.querySelector('.car-foot');
  let raf = 0, hold = 0, drag = null, moved = false;
  const max = () => t.scrollWidth - t.clientWidth;
  const stops = () => [...t.children].map(c => Math.min(max(), c.offsetLeft - t.firstElementChild.offsetLeft));
  const nearest = x => stops().reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a, 0);
  const sync = () => {
    foot.style.visibility = max() > 8 ? '' : 'hidden';
    const w = Math.max(.08, t.clientWidth / (t.scrollWidth || 1));
    bar.style.width = w * 100 + '%'; bar.style.left = (max() > 0 ? t.scrollLeft / max() : 0) * (100 - w * 100) + '%';
  };
  const stop = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; t.style.scrollSnapType = ''; };
  const go = to => {
    stop(); const from = t.scrollLeft, d = to - from;
    if (LK.reduced || Math.abs(d) < 2) { t.scrollLeft = to; t.style.scrollSnapType = ''; return; }
    t.style.scrollSnapType = 'none'; let t0;
    const step = now => {
      t0 = t0 || now; const k = Math.min(1, (now - t0) / 520);
      t.scrollLeft = from + d * (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; t.style.scrollSnapType = ''; }
    };
    raf = requestAnimationFrame(step);
  };
  const move = dir => {
    const x = t.scrollLeft, s = stops(), page = Math.max(0, t.clientWidth * .8);
    if (dir > 0 && x >= max() - 4) return go(0);
    if (dir < 0 && x <= 4) return go(max());
    const ok = s.filter(v => dir > 0 ? v > x + 4 : v < x - 4);
    if (!ok.length) return go(dir > 0 ? max() : 0);
    const inPage = ok.filter(v => Math.abs(v - x) <= page);
    go(inPage.length ? (dir > 0 ? Math.max(...inPage) : Math.min(...inPage)) : (dir > 0 ? Math.min(...ok) : Math.max(...ok)));
  };
  const touched = () => { hold = Date.now() + 9000; };
  t.addEventListener('scroll', sync, { passive: true });
  if (W.ResizeObserver) new ResizeObserver(sync).observe(t);
  setTimeout(sync, 60); sync();
  car.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => { touched(); move(+b.dataset.dir); }));
  t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); touched(); move(d); } });
  ['wheel', 'touchstart', 'focusin'].forEach(ev => car.addEventListener(ev, () => { touched(); if (ev !== 'focusin') stop(); }, { passive: true }));
  t.addEventListener('pointerdown', e => { moved = false; touched(); if (e.pointerType !== 'mouse' || e.button) return; stop(); drag = { x: e.clientX, y: e.clientY, s: t.scrollLeft }; });
  t.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return; moved = true; t.classList.add('drag'); t.setPointerCapture(e.pointerId); }
    t.scrollLeft = drag.s - dx;
  });
  const end = () => {
    if (!drag) return; const from = drag.s; drag = null; if (!moved) return;
    t.style.scrollSnapType = 'none'; t.classList.remove('drag');
    const x = t.scrollLeft, s = stops(), fwd = x > from;
    const n = Math.abs(x - from) > 40 ? s.filter(v => fwd ? v >= x : v <= x) : [];
    go(n.length ? (fwd ? Math.min(...n) : Math.max(...n)) : nearest(x));
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => t.addEventListener(ev, end));
  W.addEventListener('pointerup', end);
  t.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  t.addEventListener('dragstart', e => e.preventDefault());
});
/* Diaporama en fondu (hero). */
LK.slides = (root = D) => root.querySelectorAll('[data-slides]:not([data-on])').forEach(box => {
  box.dataset.on = 1;
  const imgs = [...box.querySelectorAll('.slides>img')], dots = [...box.querySelectorAll('.dots button')];
  if (!imgs.length) return;
  let i = 0, timer;
  const show = n => { const was = i; i = (n + imgs.length) % imgs.length; imgs.forEach((m, k) => { m.classList.toggle('on', k === i); m.classList.toggle('was', k === was && k !== i); }); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  const play = () => { clearInterval(timer); if (!LK.reduced) timer = setInterval(() => { if (!box.isConnected) return clearInterval(timer); if (!D.hidden) show(i + 1); }, 4800); };
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
  requestAnimationFrame(() => show(0)); play();
});

/* ---------- animations au défilement ---------- */
let io;
function count(el) {
  const end = +el.dataset.count || 0;
  if (LK.reduced) { el.textContent = end.toLocaleString('fr-FR'); return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(end * (1 - (1 - k) ** 3)).toLocaleString('fr-FR'); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function reveal(el) {
  el.classList.add('in');
  if (el.dataset.count != null) count(el);
  if (el.hasAttribute('data-reveal')) setTimeout(() => el.removeAttribute('data-reveal'), 1100 + (+el.style.getPropertyValue('--i') || 0) * 80 + (LK.page === 'about' ? 500 : 0));
}
let px = [];
const parallax = () => {
  px = px.filter(el => el.isConnected);
  px.forEach(el => { const r = el.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) el.style.transform = `translate3d(0,${Math.max(-40, Math.min(70, -r.top * (+el.dataset.parallax || .18)))}px,0)`; });
};
let ticking = false;
W.addEventListener('scroll', () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; const top = D.querySelector('.top'); if (top) top.classList.toggle('scrolled', scrollY > 8); if (!LK.reduced) parallax(); });
}, { passive: true });
LK.motion = (root = D) => {
  const els = [...root.querySelectorAll('[data-reveal],.steps,.scatter,[data-count]')];
  if (LK.reduced || !('IntersectionObserver' in W)) { els.forEach(reveal); return; }
  io = io || new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target); } }), { threshold: 0, rootMargin: '0px 0px 12% 0px' });
  els.forEach(el => {
    if (el.hasAttribute('data-reveal') && !el.style.getPropertyValue('--i')) el.style.setProperty('--i', [...el.parentNode.children].filter(n => n.hasAttribute('data-reveal')).indexOf(el) % 6);
    io.observe(el);
  });
  setTimeout(() => els.forEach(el => { if (!el.classList.contains('in') && !el.hasAttribute('data-count')) { io.unobserve(el); reveal(el); } }), 2500);
  px.push(...root.querySelectorAll('[data-parallax]'));
};
/* Aperçu vidéo : au survol sur ordinateur, à l'écran sur mobile. */
let vio;
const startPreview = card => {
  if (card.querySelector('video') || !card.dataset.src) return;
  const v = D.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.src = card.dataset.src;
  card.insertBefore(v, card.querySelector('.top-b')); v.play().catch(() => v.remove());
};
const stopPreview = card => { const v = card.querySelector('video'); if (v) v.remove(); };
LK.previews = (root = D) => {
  if (LK.reduced || (navigator.connection && navigator.connection.saveData)) return;
  const hover = W.matchMedia('(hover:hover)').matches;
  root.querySelectorAll('.vid[data-src]:not([data-pv])').forEach(card => {
    card.dataset.pv = 1;
    if (hover) { card.addEventListener('pointerenter', () => startPreview(card)); card.addEventListener('pointerleave', () => stopPreview(card)); }
    else if ('IntersectionObserver' in W) {
      vio = vio || new IntersectionObserver(list => list.forEach(e => {
        if (e.intersectionRatio > .85 && D.querySelectorAll('.vid video').length < 2) startPreview(e.target); else if (e.intersectionRatio < .5) stopPreview(e.target);
      }), { threshold: [0, .5, .9] });
      vio.observe(card);
    }
  });
};
LK.mount = (root = D) => {
  root.querySelectorAll('form[data-form]').forEach(f => { f.noValidate = true; });
  LK.hydrate(root); LK.carousels(root); LK.slides(root); LK.motion(root); LK.previews(root);
  if (LK.onMount) LK.onMount(root);
};
/* Réordonne en glissant (filtres). */
LK.flip = (box, render) => {
  const before = new Map([...box.querySelectorAll('[data-key]')].map(n => [n.dataset.key, n.getBoundingClientRect()]));
  render();
  if (LK.reduced || !box.animate) return;
  [...box.querySelectorAll('[data-key]')].forEach((n, i) => {
    const a = before.get(n.dataset.key), b = n.getBoundingClientRect();
    if (b.top > innerHeight + 200) return;
    if (a) n.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.75,.2,1)' });
    else n.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 8) * 35, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.2,1)' });
  });
};
LK.words = (text, from = 0, cls = '') => raw(String(text).split(' ').map((w, i) => `<span class="word"><span class="${cls}" style="--w:${from + i}">${LK.esc(w)}</span></span>`).join(' '));

/* ---------- messages et fenêtres ---------- */
let toastT;
LK.toast = (msg, bad) => {
  let t = D.querySelector('.toast'); if (t) t.remove();
  t = D.createElement('div'); t.className = 'toast' + (bad ? ' err' : ''); t.setAttribute('role', bad ? 'alert' : 'status'); t.textContent = msg; B.append(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), bad ? 5000 : 2800);
};
const unlock = () => { if (!D.querySelector('.modal-bg,.player,.lightbox,.drawer.on')) B.style.overflow = ''; };
const layers = [];
D.addEventListener('keydown', e => { const top = layers[layers.length - 1]; if (top) top.key(e); });
function layer(el, onKey) {
  const prev = D.activeElement, l = {};
  l.close = () => { const i = layers.indexOf(l); if (i < 0) return; layers.splice(i, 1); el.remove(); unlock(); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  l.key = e => {
    if (e.key === 'Escape') return l.close();
    if (e.key === 'Tab') {
      const f = [...el.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(n => !n.disabled && n.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && D.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && D.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    if (onKey) onKey(e);
  };
  layers.push(l); B.append(el); B.style.overflow = 'hidden';
  return l;
}
LK.modal = (title, content, o = {}) => {
  const bg = D.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = String(html`<div class="modal ${o.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}"><div class="between"><h3>${title}</h3><button type="button" class="btn icon sm" data-close aria-label="Fermer">${icon('x')}</button></div><div class="stack" style="margin-top:14px">${content}</div></div>`);
  const l = layer(bg);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) l.close(); });
  LK.mount(bg);
  const f = bg.querySelector('[data-autofocus]') || bg.querySelector('[data-close]'); if (f) f.focus({ preventScroll: true });
  return { el: bg, close: l.close };
};
LK.confirm = (msg, yes = 'Confirmer') => new Promise(res => {
  const m = LK.modal('Confirmation', html`<p class="mut">${msg}</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>Annuler</button><button type="button" class="btn primary" data-yes>${yes}</button></div>`);
  let ok = false;
  m.el.querySelector('[data-yes]').addEventListener('click', () => { ok = true; res(true); m.close(); });
  new MutationObserver((_, o) => { if (!m.el.isConnected) { o.disconnect(); if (!ok) res(false); } }).observe(B, { childList: true });
});

/* ---------- lecteur vidéo vertical ---------- */
LK.play = (ids, start) => {
  let i = Math.max(0, ids.indexOf(start)), muted = true, l;
  const el = D.createElement('div'); el.className = 'player'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Lecteur vidéo');
  const go = n => { i = (n + ids.length) % ids.length; draw(); };
  function draw() {
    const v = LK.video(ids[i]); if (!v) return l.close();
    const s = LK.shop(v.shopId), src = LK.src(v.mediaId), ref = LK.ref(v.mediaId);
    el.innerHTML = String(html`<div class="frame">
      <div class="vbar" style="width:0"></div>
      <video playsinline autoplay ${muted && raw('muted')} ${src && raw(`src="${LK.esc(src)}"`)} ${ref.startsWith('idb:') && raw(`data-idb="${LK.esc(ref.slice(4))}"`)}></video>
      <div class="ctl"><button type="button" class="btn icon" data-p="sound" aria-label="${muted ? 'Activer le son' : 'Couper le son'}">${icon(muted ? 'mute' : 'sound')}</button><button type="button" class="btn icon" data-p="close" aria-label="Fermer">${icon('x')}</button></div>
      ${ids.length > 1 && html`<div class="pnav"><button type="button" class="btn icon" data-p="prev" aria-label="Vidéo précédente">${icon('up')}</button><button type="button" class="btn icon" data-p="next" aria-label="Vidéo suivante">${icon('down')}</button></div>`}
      <div class="info">
        <div class="row">${s && LK.badges(s)}</div>
        <h3>${v.title}</h3><p class="small">${v.desc}</p>
        ${s && html`<div class="between"><div class="row">${LK.logo(s)}<span><strong>${s.name}</strong><br><span class="small mut">${LK.cat(s.catId).single} · ${LK.city(s.city).name}</span></span></div><a class="btn primary sm" href="${LK.shopUrl(s)}">Voir la fiche ${icon('arrow')}</a></div>`}
      </div></div>`);
    const vid = el.querySelector('video'), bar = el.querySelector('.vbar');
    vid.muted = muted; vid.loop = ids.length < 2;
    vid.addEventListener('timeupdate', () => { bar.style.width = (vid.currentTime / (vid.duration || 1)) * 100 + '%'; });
    vid.addEventListener('ended', () => go(i + 1));
    vid.addEventListener('click', () => vid.paused ? vid.play() : vid.pause());
    vid.play().catch(() => {});
    LK.hydrate(el);
    LK.track(v.shopId, 'video');
  }
  l = layer(el, e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const p = b.dataset.p;
    if (p === 'close') l.close(); else if (p === 'next') go(i + 1); else if (p === 'prev') go(i - 1);
    else { muted = !muted; el.querySelector('video').muted = muted; b.innerHTML = String(icon(muted ? 'mute' : 'sound')); b.setAttribute('aria-label', muted ? 'Activer le son' : 'Couper le son'); }
  });
  let y0 = null;
  el.addEventListener('pointerdown', e => { if (!e.target.closest('button,a')) y0 = e.clientY; });
  el.addEventListener('pointerup', e => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) > 60 && ids.length > 1) go(i + (dy < 0 ? 1 : -1)); });
  draw(); el.querySelector('[data-p=close]').focus();
};

/* ---------- visionneuse photos ---------- */
LK.lightbox = (refs, index = 0) => {
  let i = index, l;
  const el = D.createElement('div'); el.className = 'lightbox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Galerie photo');
  const go = n => { i = (n + refs.length) % refs.length; draw(); };
  function draw() {
    const r = LK.ref(refs[i]);
    el.innerHTML = String(html`<img ${r.startsWith('idb:') ? raw(`data-idb="${LK.esc(r.slice(4))}"`) : raw(`src="${LK.esc(LK.src(r))}"`)} alt="Photo ${i + 1} sur ${refs.length}">
      <div class="ctl"><button type="button" class="btn icon" data-p="prev" aria-label="Précédente">${icon('left')}</button><span class="small">${i + 1} / ${refs.length}${r.startsWith('demo/') ? ' · photo démo' : ''}</span><button type="button" class="btn icon" data-p="next" aria-label="Suivante">${icon('right')}</button><button type="button" class="btn icon" data-p="close" aria-label="Fermer">${icon('x')}</button></div>`);
    LK.hydrate(el);
  }
  l = layer(el, e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) { if (e.target === el) l.close(); return; } if (b.dataset.p === 'close') l.close(); else go(i + (b.dataset.p === 'next' ? 1 : -1)); });
  let x0 = null;
  el.addEventListener('pointerdown', e => { if (!e.target.closest('button')) x0 = e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); });
  draw(); el.querySelector('[data-p=close]').focus();
};

/* ---------- formulaires ---------- */
LK.field = (label, name, o = {}) => {
  const v = o.value == null ? '' : o.value;
  const a = `name="${name}" ${o.required ? 'required' : ''} ${o.placeholder ? `placeholder="${LK.esc(o.placeholder)}"` : ''} ${o.attrs || ''}`;
  let ctl;
  if (o.type === 'textarea') ctl = `<textarea ${a}>${LK.esc(v)}</textarea>`;
  else if (o.type === 'select') ctl = `<select ${a}>${o.options.map(([k, t]) => `<option value="${LK.esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${LK.esc(t)}</option>`).join('')}</select>`;
  else ctl = `<input type="${o.type || 'text'}" ${a} value="${LK.esc(v)}">`;
  return raw(`<label class="field ${o.full ? 'full' : ''}"><span>${LK.esc(label)}${o.required ? ' *' : ''}</span>${ctl}<em aria-live="polite"></em></label>`);
};
LK.check = (label, name, checked, o = {}) => html`<label class="check ${o.full && 'full'}"><input type="checkbox" name="${name}" value="${o.value || '1'}" ${checked && raw('checked')} ${o.required && raw('required')} ${o.attrs && raw(o.attrs)}><span>${label}</span><em></em></label>`;
LK.validate = form => {
  let first = null;
  form.querySelectorAll('input,select,textarea').forEach(i => {
    const wrap = i.closest('.field,.check'); if (!wrap) return;
    const v = (i.value || '').trim(); let msg = '';
    if (i.required && (i.type === 'checkbox' ? !i.checked : !v)) msg = i.type === 'checkbox' ? 'À cocher pour continuer.' : 'Champ obligatoire.';
    else if (v && i.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) msg = 'Adresse e-mail non valide.';
    else if (v && i.type === 'tel' && !/^(\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(v)) msg = 'Numéro à 10 chiffres attendu (ex. 04 76 00 00 00).';
    else if (v && i.dataset.zip != null && !/^\d{5}$/.test(v)) msg = 'Code postal à 5 chiffres.';
    else if (v && i.type === 'url' && !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(v)) msg = 'Adresse complète attendue (https://…).';
    else if (v && i.minLength > 0 && v.length < i.minLength) msg = 'Au moins ' + i.minLength + ' caractères.';
    wrap.classList.toggle('bad', !!msg); i.setAttribute('aria-invalid', String(!!msg));
    const em = wrap.querySelector('em'); if (em) em.textContent = msg;
    if (msg && !first) first = i;
  });
  if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  return !first;
};

/* ---------- événements ---------- */
LK.actions = {
  fav(el) {
    const id = el.dataset.id, f = LK.db.user.favorites, i = f.indexOf(id), on = i < 0;
    if (on) { f.unshift(id); LK.track(id, 'fav'); } else f.splice(i, 1);
    LK.save();
    D.querySelectorAll(`[data-act=fav][data-id="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop'); });
    LK.toast(on ? 'Ajouté à vos favoris' : 'Retiré des favoris');
    D.dispatchEvent(new CustomEvent('lk:fav'));
  },
  play(el) { LK.play([...D.querySelectorAll(`[data-act=play][data-group="${el.dataset.group}"]`)].map(n => n.dataset.id), el.dataset.id); },
  zoom(el) { const all = [...el.closest('[data-gallery]').querySelectorAll('[data-act=zoom]')]; LK.lightbox(all.map(n => n.dataset.ref), all.indexOf(el)); },
  drawer(el) {
    const d = D.querySelector('.drawer'); if (!d) return;
    const on = !d.classList.contains('on'); d.classList.toggle('on', on); d.inert = !on;
    B.style.overflow = on ? 'hidden' : ''; if (on) d.querySelector('[data-act=drawer]').focus({ preventScroll: true });
  },
  async logout() { try { await (await window.LKDB.client()).auth.signOut({ scope: 'local' }); } catch (e) {} LK.db.session = Object.assign(LK.db.session, { role: 'guest', userId: '' }); LK.save(); location.href = LK.url(); },
  soon(el) { LK.modal(el.dataset.title || 'Information', html`<p class="mut">${el.dataset.msg}</p>`); }
};
LK.forms = {};
D.addEventListener('click', e => {
  const link = e.target.closest('.shop>.go,.shop-row>.go');
  if (link) { const m = link.parentElement.querySelector('.media'); if (m && !D.querySelector('[style*="shopimg"],.cover')) m.style.viewTransitionName = 'shopimg'; }
  const anchor = !e.target.closest('[data-act]') && e.target.closest('a[href^="#"]');
  if (anchor && anchor.getAttribute('href').length > 1 && !anchor.closest('.side')) { const t = D.getElementById(anchor.getAttribute('href').slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: LK.reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', anchor.getAttribute('href')); return; } }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = LK.actions[el.dataset.act]; if (!fn) return;
  if (el.tagName !== 'INPUT') e.preventDefault();
  fn(el, e);
});
D.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  if (!LK.validate(f)) return;
  const fd = new FormData(f);
  LK.forms[f.dataset.form](Object.fromEntries([...fd].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])), f, fd);
});
D.addEventListener('keydown', e => { if (e.key === 'Escape' && !layers.length && D.querySelector('.drawer.on')) LK.actions.drawer(); });

/* ---------- habillage des pages ---------- */
LK.account = () => ({ client: 'client', merchant: 'pro', admin: 'admin' })[LK.db.session.role] || 'connexion';
const NAV = [['', 'Accueil', 'home', 'home'], ['decouvrir', 'Découvrir', 'discover', 'compass'], ['categories', 'Catégories', 'categories', 'grid'], ['retrouver', 'Retrouver un commerce', 'find', 'search'], ['videos', 'Vidéos', 'videos', 'play'], ['partenaire', 'Partenaires', 'partner', 'store'], ['a-propos', 'À propos', 'about', 'info'], ['contact', 'Contact', 'contact', 'mail']];
const section = () => ({ category: 'categories', city: 'discover', cities: 'discover', shop: 'discover' })[LK.page] || LK.page;
const link = (route, label, ic, extra) => html`<a href="${LK.url(route)}" ${extra && raw(extra)}>${ic && icon(ic)}${label}</a>`;
const footer = () => {
  const s = LK.db.settings;
  const social = ['instagram', 'facebook', 'tiktok'].map(k => s.social[k] ? html`<a class="btn icon sm" href="${s.social[k]}" rel="noopener" target="_blank" aria-label="${k}">${icon(k)}</a>`
    : html`<button type="button" class="btn icon sm" data-act="soon" data-title="Réseaux sociaux LOKUP" data-msg="Le compte officiel n’est pas encore renseigné. Il s’ajoute dans l’administration, rubrique Réglages." aria-label="${k}">${icon(k)}</button>`);
  return html`<footer class="foot"><div class="wrap">
    <div class="cols"><div class="stack">${LK.brand()}<p class="mut small" style="max-width:34ch">${s.footer}</p><div class="row">${social}</div></div>
      <nav><h3>Découvrir</h3>${link('decouvrir', 'Découvrir')}${link('categories', 'Catégories')}${link('villes', 'Villes')}${link('videos', 'Vidéos')}</nav>
      <nav><h3>LOKUP</h3>${link('a-propos', 'À propos')}${link('contact', 'Contact')}${link('aide', 'Aide')}${link('plan-du-site', 'Plan du site')}${link('partenaire', 'Devenir partenaire')}${link('comment-nous-classons', 'Comment nous classons')}</nav>
      <nav><h3>Informations</h3>${link('mentions-legales', 'Mentions légales')}${link('confidentialite', 'Confidentialité')}${link('cgu', 'Conditions générales')}${link('cgv-pro', 'Conditions pro')}${link('cookies', 'Cookies')}${link('remboursement', 'Remboursement')}${link('accessibilite', 'Accessibilité')}</nav></div>
    <p class="demo-note" style="margin-top:28px">${icon('info')}<span>Version de démonstration : les commerces, photos, vidéos et chiffres sont fictifs. Ce ne sont pas des partenaires de LOKUP.</span></p>
    <p class="mut small" style="margin-top:16px">© ${new Date().getFullYear()} LOKUP</p>
  </div></footer>`;
};
/* Construit l'en-tête, le menu et le pied de page ; renvoie la zone de contenu. */
LK.shell = (o = {}) => {
  const app = D.getElementById('app'), space = o.space || 'public', cur = section();
  const seo = (LK.db.settings.seo || {})[LK.page];
  if (seo && seo.title) D.title = seo.title;
  const meta = D.querySelector('meta[name=description]'); if (meta && seo && seo.description) meta.content = seo.description;
  const priv = space === 'pro' || space === 'admin';
  const items = priv ? [] : NAV;
  const head = html`<a class="btn sm skip" href="#main">Aller au contenu</a><header class="top"><div class="wrap">${LK.brand()}
    ${priv ? html`<span class="badge">${space === 'admin' ? 'Administration' : 'Espace commerçant'}</span>` : html`<nav class="mainnav" aria-label="Navigation principale"><details class="dd"><summary>Explorer</summary><div class="dd-p"><div><strong>Catégories</strong>${LK.categories().map(x => html`<a href="${LK.catUrl(x)}">${x.name}</a>`)}</div><div><strong>Villes</strong>${LK.db.cities.map(x => html`<a href="${LK.url('decouvrir', { city: x.id, sort: 'distance' })}">${x.name}</a>`)}</div><div><strong>LOKUP</strong><a href="${LK.url('retrouver')}">Retrouver un commerce</a><a href="${LK.url('a-propos')}">À propos</a><a href="${LK.url('contact')}">Contact</a></div></div></details>${items.slice(1).map(([r, l, k]) => html`<a href="${LK.url(r)}" class="${cur === k && 'on'}" ${cur === k && raw('aria-current="page"')}>${l}</a>`)}</nav>`}
    <div class="top-actions">
      ${priv ? html`<a class="btn sm" href="${LK.url()}" aria-label="Voir le site">${icon('eye')}<span class="wide-only">Voir le site</span></a><button type="button" class="btn icon sm" data-act="logout" aria-label="Se déconnecter">${icon('logout')}</button>`
      : html`<a class="btn icon sm" href="${LK.url('decouvrir')}" aria-label="Rechercher">${icon('search')}</a><a class="btn icon sm" href="${LK.url(LK.account())}" aria-label="Mon compte">${icon('user')}</a><a class="btn primary sm cta" href="${LK.url('partenaire')}">Référencer mon commerce</a><button type="button" class="btn icon sm" data-act="drawer" aria-label="Ouvrir le menu">${icon('menu')}</button>`}
    </div></div></header>`;
  const item = (r, l, ic, on, cls = '') => html`<a href="${LK.url(r)}" class="${cls} ${on && 'on'}" ${raw(on ? 'aria-current="page"' : '')}>${ic}<span>${l}</span></a>`;
  /* Bouton signature : repère de lieu + loupe. */
  const orb = raw('<i class="orb" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7.5-6.4-7.5-12.2a7.5 7.5 0 0 1 15 0C19.5 15.6 12 22 12 22Z"/><circle cx="11.3" cy="9.2" r="3"/><path d="m13.5 11.4 2.2 2.2"/></svg></i>');
  const tabs = !priv && html`<nav class="tabbar" aria-label="Navigation mobile">
    ${item('decouvrir', 'Explorer', icon('compass'), cur === 'discover')}
    ${item('videos', 'Fil', icon('play'), cur === 'videos')}
    ${item('retrouver', 'Retrouver', orb, cur === 'find', 'hub')}
    ${item('categories', 'Catégories', icon('grid'), cur === 'categories')}
    ${item(LK.account(), 'Compte', icon('user'), ['client', 'login', 'signup'].includes(cur))}</nav>`;
  app.innerHTML = String(html`${head}<main id="main"></main>${!priv && footer()}${tabs}`);
  if (!priv) {
    B.classList.add('has-tabs'); if (space === 'public') B.classList.add('pub');
    const d = D.createElement('div'); d.className = 'drawer'; d.inert = true;
    d.innerHTML = String(html`<div class="veil" data-act="drawer"></div><div class="sheet" role="dialog" aria-label="Menu">
      <div class="between">${LK.brand()}<button type="button" class="btn icon sm" data-act="drawer" aria-label="Fermer le menu">${icon('x')}</button></div>
      <h3>Explorer</h3>${NAV.map(([r, l, , ic]) => link(r, l, ic))}${link('villes', 'Villes', 'pin')}
      <details class="sub"><summary>Toutes les catégories</summary>${LK.categories().map(x => html`<a href="${LK.catUrl(x)}">${x.name}</a>`)}</details>
      <details class="sub"><summary>Choisir une ville</summary>${LK.db.cities.map(x => html`<a href="${LK.url('decouvrir', { city: x.id, sort: 'distance' })}">${x.name}</a>`)}</details>
      <h3>Mon compte</h3>${link(LK.account(), LK.db.session.role === 'guest' ? 'Se connecter' : 'Mon espace', 'user')}${link('client#favoris', 'Mes favoris', 'heart')}
      <h3>Commerçants</h3>${link('partenaire', 'Référencer mon commerce', 'plus')}${link('pro', 'Espace commerçant', 'store')}
    </div>`);
    B.append(d);
  }
  if (LK.preview) {
    const bar = D.createElement('div'); bar.className = 'demo-note wrap'; bar.style.marginTop = '8px';
    bar.innerHTML = String(html`${icon('eye')}<span>Aperçu avant publication : ces modifications ne sont pas encore visibles par les visiteurs.</span>`);
    app.querySelector('header').after(bar);
  }
  return D.getElementById('main');
};
/* Espaces privés : menu latéral et vues animées (#cle ou #cle/argument). */
LK.space = (main, o) => {
  main.innerHTML = String(html`<div class="wrap app"><aside class="side"><div class="who">${o.who}</div><nav aria-label="Menu de l’espace">${o.items.map(([k, l, ic]) => html`<a href="#${k}" data-k="${k}">${icon(ic)}${l}</a>`)}</nav></aside><div class="view"></div></div>`);
  const view = main.querySelector('.view'), nav = main.querySelector('.side nav');
  let first = true;
  const draw = enter => {
    let [key, ...rest] = location.hash.slice(1).split('/');
    if (!o.items.some(i => i[0] === key)) key = o.items[0][0];
    nav.querySelectorAll('a').forEach(a => { const on = a.dataset.k === key; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); nav.scrollLeft = a.offsetLeft - nav.offsetLeft - 20; } else a.removeAttribute('aria-current'); });
    view.classList.remove('enter');
    view.innerHTML = String(o.render(key, rest.join('/')));
    if (enter) { void view.offsetWidth; view.classList.add('enter'); }
    LK.mount(view);
    if (o.after) o.after(key, view, rest.join('/'));
  };
  W.addEventListener('hashchange', () => { draw(true); if (!first) W.scrollTo(0, 0); });
  draw(true); first = false;
  LK.onSync = () => draw(false);
  return { refresh: () => draw(false), view };
};
})();

/* Chargement des images et perte de connexion. */
['load', 'error'].forEach(t => document.addEventListener(t, e => { if (e.target.tagName === 'IMG') e.target.classList.add(t === 'load' ? 'ok' : 'ko'); }, true));
addEventListener('offline', () => LK.toast('Vous êtes hors ligne.', true));
addEventListener('online', () => LK.toast('Connexion rétablie'));

/* Accord de stockage, création de compte et compteur de l’accueil. */
(() => {
const lire = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const noter = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
['remember', 'track'].forEach(n => { const f = LK[n]; LK[n] = (...a) => lire('lk-accord') === 'oui' && f(...a); });
const proposer = () => { noter('lk-compte', '1'); LK.modal('Créer un compte', LK.html`<p>Tous les commerces sont les bienvenus, de la micro-entreprise à la grande entreprise.</p><button type="button" class="btn primary" data-compte="client">Je suis client</button><button type="button" class="btn" data-compte="merchant">Je suis commerçant</button>`); };
const suite = () => {}; /* V9 : plus de fenêtre de compte automatique */
const bandeau = () => {
  if (document.querySelector('.accord')) return;
  const d = document.createElement('div'); d.className = 'accord'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies et stockage');
  d.innerHTML = `<p><strong>Cookies et stockage</strong><br>Vos favoris et votre session sont gardés sur cet appareil. Avec votre accord, vos recherches et consultations le sont aussi. Aucun cookie publicitaire. <a href="${LK.url('cookies')}">En savoir plus</a></p><div><button type="button" class="btn" data-v="non">Refuser</button><button type="button" class="btn" data-v="oui">Accepter</button></div>`;
  d.onclick = e => { const v = e.target.dataset.v; if (v) { noter('lk-accord', v); d.remove(); suite(); } };
  document.body.append(d);
};
const compteur = main => {
  const pub = LK.published(), vrais = pub.filter(s => !s.demo).length, tuile = (n, t) => `<div><strong>${n}</strong><span>${t}</span></div>`;
  const s = document.createElement('section'); s.className = 'sec tight';
  s.innerHTML = `<div class="wrap stack"><h2>Notre groupe</h2><div class="compte">${vrais ? tuile(vrais, vrais > 1 ? 'commerçants' : 'commerçant') : tuile(pub.length, 'commerces de démonstration') + tuile(LK.db.clients.length, 'clients de démonstration')}</div><p class="mut">Micro-entreprise, artisan, PME ou grand groupe : chacun peut demander sa fiche, même avec pour seule présence ses réseaux sociaux.</p><div class="row"><button type="button" class="btn primary">Créer un compte</button></div></div>`;
  s.querySelector('button').onclick = proposer;
  const first = main.querySelector('section'); first ? first.after(s) : main.append(s);
};
addEventListener('load', () => {
  const main = document.getElementById('main');
  if (!main || ['admin', 'pro'].includes(LK.page) || LK.preview) return;
  if (LK.page === 'home') compteur(main);
  if (location.pathname.includes('/cookies/')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Modifier mon choix'; b.onclick = bandeau; (main.querySelector('.wrap') || main).append(b); }
  lire('lk-accord') ? suite() : bandeau();
});
})();

/* Branchement en ligne : chargé après la page, dans cet ordre. */
addEventListener('load', () => {
  if (LK.preview) return;
  ['online', 'live'].forEach(n => { const s = document.createElement('script'); s.src = (document.body.dataset.root || '') + 'assets/js/' + n + '.js'; s.async = false; document.body.append(s); });
});
document.addEventListener('click', e => { const b = e.target.closest('[data-compte]'); if (b) LK.compte ? LK.compte(b.dataset.compte) : LK.toast('Comptes en ligne indisponibles pour le moment.', true); });

/* v7 : cartes animées à l'entrée, parallaxe des affiches Premium, progression */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const bar = Object.assign(document.createElement('div'), { id: 'v7bar' });
  document.body.append(bar);
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: .2 });
  let wait = false;
  const move = () => {
    wait = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    document.querySelectorAll('.shop.p-premium').forEach(c => {
      const r = c.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) c.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * -.035).toFixed(1) + 'px');
    });
  };
  const ask = () => { if (!wait) { wait = true; requestAnimationFrame(move); } };
  const scan = () => { document.querySelectorAll('.shop:not(.seen)').forEach(c => io.observe(c)); ask(); };
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  addEventListener('scroll', ask, { passive: true });
  scan();
})();

/* v8 : textes explicatifs, effets au scroll, avis de recherche */
(() => {
  const page = LK.page;
  if (!['home', 'discover', 'find', 'shop'].includes(page) || LK.preview) return;
  const WORDS = {
    home: 'Une devanture bleue, une rue, une odeur de pain chaud… mais le nom vous échappe. Écrivez vos indices, LOKUP vous aide à retrouver le commerce.',
    discover: 'Parcourez les commerces par ville ou par métier. Le badge « Sponsorisé » signale une mise en avant payante.',
    find: 'Plus vous donnez d’indices, plus la recherche est précise : un produit, une couleur, une rue, un horaire.'
  };
  const STEPS = [['Notez vos souvenirs', 'Un mot, un quartier, un produit, une couleur.'], ['Comparez les fiches', 'Photos, horaires et offres vous aident à reconnaître le bon commerce.'], ['Gardez-le en favori', 'La prochaine fois, vous le retrouvez sans chercher.']];
  const STOP = new Set('une des les qui que pres avec dans pour sur cherche commerce magasin mon son est'.split(' '));
  const esc = t => LK.esc(t);
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const txt = o => typeof o === 'string' ? (/^(https?:|data:|assets)/.test(o) ? '' : o) : o && typeof o === 'object' ? Object.values(o).map(txt).join(' ') : '';
  const read = () => { try { return JSON.parse(localStorage.getItem('lk-avis')) || []; } catch { return []; } };
  const save = a => { try { localStorage.setItem('lk-avis', JSON.stringify(a)); return true; } catch { return false; } };
  const cityName = id => id ? LK.city(id).name : '';
  const matches = a => {
    const words = norm(a.q).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/s$/, ''));
    return LK.published().filter(s => !a.city || s.city === a.city).map(s => {
      const hay = norm(txt(s) + ' ' + LK.cat(s.catId).single + ' ' + cityName(s.city));
      return [words.filter(w => hay.includes(w)).length, s];
    }).filter(x => x[0]).sort((x, y) => y[0] - x[0]).slice(0, 3).map(x => x[1]);
  };
  const el = (tag, cls, inner) => Object.assign(document.createElement(tag), { className: cls, innerHTML: inner });

  const avis = () => {
    const s = el('section', 'sec v8 v8-avis', `<div class="wrap"><div class="v8-box"><h2>Avis de recherche</h2>
      <p>Introuvable ? Décrivez le commerce ou le produit : nous affichons les fiches les plus proches et vous pouvez partager votre demande.</p>
      <form class="v8-form"><textarea name="q" rows="3" maxlength="200" required aria-label="Ce que vous cherchez" placeholder="Ex. : pizzeria au feu de bois près du marché"></textarea>
      <select name="city" aria-label="Ville"><option value="">Toutes les villes</option>${(LK.db.cities || []).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
      <button class="btn primary">Lancer l’avis</button></form>
      <p class="small mut" role="status">Vos avis restent sur cet appareil : les commerçants ne les reçoivent pas encore.</p><div class="v8-list"></div></div></div>`);
    const form = s.querySelector('form'), list = s.querySelector('.v8-list');
    const draw = () => {
      list.innerHTML = read().map((a, i) => {
        const found = matches(a);
        return `<div class="v8-item"><strong>${esc(a.q)}</strong><span class="small mut">${esc(cityName(a.city) || 'Toutes les villes')} · ${found.length ? 'Est-ce l’un de ceux-ci ?' : 'Aucune fiche proche pour le moment'}</span>
        ${found.map(x => `<a href="${LK.shopUrl(x)}">${esc(x.name)}</a>`).join('')}
        <div class="row"><button type="button" class="btn sm" data-v8="share" data-i="${i}">Partager</button><button type="button" class="btn sm" data-v8="del" data-i="${i}">Supprimer</button></div></div>`;
      }).join('');
    };
    form.onsubmit = e => {
      e.preventDefault();
      const q = form.q.value.trim();
      if (!q) return;
      if (save([{ q, city: form.city.value }, ...read()].slice(0, 5))) { form.reset(); draw(); }
      else s.querySelector('[role=status]').textContent = 'Impossible d’enregistrer : autorisez le stockage dans votre navigateur.';
    };
    list.onclick = e => {
      const b = e.target.closest('[data-v8]');
      if (!b) return;
      const all = read(), i = +b.dataset.i, a = all[i];
      if (b.dataset.v8 === 'del') { all.splice(i, 1); save(all); return draw(); }
      const text = `Avis de recherche : ${a.q} ${cityName(a.city)}`, url = new URL(LK.url('retrouver'), location.href).href;
      if (navigator.share) navigator.share({ text, url }).catch(() => {});
      else navigator.clipboard?.writeText(`${text} ${url}`).then(() => { b.textContent = 'Copié'; });
    };
    draw();
    return s;
  };

  const seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .15 });
  const move = () => {
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    document.querySelectorAll('.v8-words').forEach(p => {
      const r = p.getBoundingClientRect(), n = end ? 99 : (innerHeight * .9 - r.top) / (r.height + innerHeight * .25) * p.children.length;
      [...p.children].forEach((w, i) => w.classList.toggle('lit', i < n));
    });
    document.querySelectorAll('.v8-steps').forEach(o => {
      const r = o.getBoundingClientRect(), v = end ? 1 : Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / r.height));
      o.style.setProperty('--p', v);
      [...o.children].forEach((li, i) => li.classList.toggle('on', v > i / 3 + .05));
    });
  };
  const inject = () => {
    const main = document.getElementById('main');
    if (!main || !main.firstElementChild) return;
    if (page === 'shop') {
      const prods = main.querySelectorAll('.prod:not([data-v8p])');
      if (prods.length && !main.querySelector('.v8-note')) prods[0].parentElement.before(el('p', 'v8-note small mut', 'Disponibilités indiquées par le commerçant. En cas de doute, appelez avant de vous déplacer.'));
      prods.forEach((p, i) => { p.dataset.v8p = 1; p.style.animationDelay = (i % 4) * 80 + 'ms'; seen.observe(p); });
      return;
    }
    if (main.querySelector('.v8')) return;
    const intro = el('section', 'sec v8', `<div class="wrap"><p class="v8-words">${WORDS[page].split(' ').map(w => `<span>${w} </span>`).join('')}</p>${page === 'home' ? `<h2 class="sr">Comment ça marche</h2><ol class="v8-steps">${STEPS.map(([t, d], i) => `<li data-n="${i + 1}"><h3>${t}</h3><p class="mut">${d}</p></li>`).join('')}</ol>` : ''}</div>`);
    if (page === 'home') {
      const first = main.querySelector('section') || main.firstElementChild;
      first.after(intro); intro.after(avis());
      main.append(el('section', 'sec v8', `<div class="wrap"><div class="v8-box"><h2>Vous êtes commerçant ?</h2><p>Une fiche claire aide vos clients à vous retrouver. La mise en avant vous rend plus visible, avec la mention « Sponsorisé ».</p><a class="btn primary" href="${LK.url('pro')}">Mettre mon commerce en avant</a></div></div>`));
    } else { const h = main.querySelector('h1'); if (h) h.after(intro); else main.prepend(intro); main.append(avis()); }
    move();
  };
  let a = false, b = false;
  addEventListener('scroll', () => { if (!a) { a = true; requestAnimationFrame(() => { a = false; move(); }); } }, { passive: true });
  addEventListener('load', () => {
    inject();
    new MutationObserver(() => { if (!b) { b = true; requestAnimationFrame(() => { b = false; inject(); }); } }).observe(document.getElementById('app'), { childList: true, subtree: true });
  });
})();

/* V9 : lumière et relief des cartes, à la souris uniquement */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', e => {
    const c = document.body.classList.contains('pub') && e.target.closest && e.target.closest('.shop');
    if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    [['--mx', x * 100 + '%'], ['--my', y * 100 + '%'], ['--rx', (.5 - y) * 4 + 'deg'], ['--ry', (x - .5) * 5 + 'deg']].forEach(([k, v]) => c.style.setProperty(k, v));
  }, { passive: true });
}

/* Méga-menu des pages publiques, rempli après find.js (qui crée les métiers). */
addEventListener('DOMContentLoaded', () => {
  const b = document.body, dd = document.querySelector('.mainnav .dd');
  if (!('onpagereveal' in window)) b.classList.add('novt');
  if (!dd || !b.classList.contains('pub')) return;
  const u = LK.url, a = (h, t) => `<a href="${LK.esc(h)}">${LK.esc(t)}</a>`, col = (t, l) => `<div><strong>${t}</strong>${l.join('')}</div>`;
  const G = (LK.db.groups || []).filter(g => g.visible).sort((x, y) => x.order - y.order).slice(0, 6);
  dd.classList.add('mega');
  dd.querySelector('.dd-p').innerHTML = col('Sous-catégories', LK.categories().map(c => a(LK.catUrl(c), c.name)))
    + col('Catégories', G.map(g => `<details name="m"><summary>${LK.esc(g.name)}</summary>${(LK.db.trades || []).filter(t => t.group === g.name).slice(0, 6).map(t => a(u('categories', { g: g.id, t: t.id }), t.name)).join('')}</details>`))
    + col('Villes', LK.db.cities.slice(0, 8).map(c => a(u('decouvrir', { city: c.id, sort: 'distance' }), c.name)).concat(a(u('villes'), 'Toutes les villes')))
    + col('LOKUP', [['decouvrir', 'Découvrir'], ['videos', 'Vidéos'], ['retrouver', 'Retrouver un commerce'], ['partenaire', 'Référencer mon commerce'], ['a-propos', 'À propos'], ['contact', 'Contact']].map(([r, t]) => a(u(r), t)));
  const fine = matchMedia('(hover: hover)').matches; let timer;
  const open = () => { clearTimeout(timer); dd.classList.remove('closing'); dd.open = true; };
  const shut = () => { if (!dd.open) return; dd.classList.add('closing'); clearTimeout(timer); timer = setTimeout(() => { dd.open = false; dd.classList.remove('closing'); }, 300); };
  dd.querySelector('summary').addEventListener('click', e => { e.preventDefault(); dd.open && (!fine || !e.detail) ? shut() : open(); });
  if (fine) { dd.addEventListener('mouseenter', open); dd.addEventListener('mouseleave', shut); }
  addEventListener('click', e => { if (!dd.contains(e.target)) shut(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
});

/* un visuel non fourni ne compte pas comme média */
{ const o = LK.okMedia; LK.okMedia = r => !!LK.ref(r) && o(r); }

/* Réinitialisation des filtres de la page Découvrir. */
addEventListener('load', () => setTimeout(() => {
  const s = document.querySelector('[data-page=discover] main select'); if (!s) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = 'Réinitialiser les filtres';
  b.onclick = () => location.assign(location.pathname); s.parentNode.insertBefore(b, s);
}, 100));

/* Application installable depuis l'écran d'accueil. */
document.head.insertAdjacentHTML('beforeend', `<link rel="manifest" href="${LK.url()}manifest.webmanifest">`);

/* Animations en pause hors de l'écran. */
addEventListener('load', () => { if (!('IntersectionObserver' in window)) return;
  const o = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('lk-off', !x.isIntersecting)), { rootMargin: '200px' });
  document.querySelectorAll('main>*,.foot').forEach(el => o.observe(el)); });
/* La page suivante est préchargée dès que le doigt touche son lien. */
{ const vus = new Set(), pre = e => { const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.origin !== location.origin || a.pathname === location.pathname || vus.has(a.pathname) || navigator.connection?.saveData) return;
    vus.add(a.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); };
  addEventListener('touchstart', pre, { passive: true }); addEventListener('pointerover', pre, { passive: true }); }

/* Accueil ordonné : l’essentiel d’abord, les doublons masqués (retirez un titre de DOUBLONS pour le revoir). */
addEventListener('load', () => setTimeout(() => { const main = document.querySelector('main'), demo = main && main.querySelector(':scope>.demo'); if (!demo) return;
  const DOUBLONS = ['Comment ça marche', 'Notre groupe', 'Trois gestes', 'Pensé pour', 'Vous êtes commerçant', 'Ce que LOKUP'];
  const ORDRE = ['Vous avez perdu', 'Les pros difficiles', 'Avis de recherche', 'Que cherchez', 'Les commerces autour', 'Des adresses', 'Les vitrines', 'Les offres', 'Ils viennent', 'Les commerces de votre', 'Trois packs', 'Votre vitrine'];
  const blocs = [...main.children], titre = s => (s.querySelector('h2')?.textContent || '').trim();
  blocs.forEach(s => { if (DOUBLONS.some(d => titre(s).startsWith(d))) s.hidden = true; });
  demo.after(...ORDRE.map(d => blocs.find(s => titre(s).startsWith(d))).filter(Boolean)); }, 60));
