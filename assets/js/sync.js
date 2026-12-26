/* LOKUP — synchronisation en ligne (tables : voir supabase-sync.sql) */
(async () => {
'use strict';
const LK = window.LK, admin = LK.page === 'admin', save = LK.save;
if (LK.preview) return;
let sb, ready = false, timer, sent = '', queue = Promise.resolve();
const uploaded = {};
try { sb = await window.LKDB.client(); } catch (e) { return console.warn(e.message); }

const merge = d => {
  const db = LK.db;
  if (!admin) {
    d.shops = d.shops.map(r => { const l = db.shops.find(x => x.id === r.id); return l && l.draft ? { ...r, draft: l.draft } : r; })
      .concat(db.shops.filter(l => !d.shops.some(r => r.id === l.id)).map(l => l.status === 'published' ? { ...l, status: 'hidden' } : l));
    [['media', 'approved'], ['videos', 'published'], ['promos', 'active']].forEach(([k, ok]) => {
      d[k] = d[k].concat(db[k].filter(l => l.status !== ok && !d[k].some(r => r.id === l.id)));
    });
    d.cms = { ...db.cms, published: d.cms.published };
  }
  Object.assign(db, d);
};
/* true si une version plus récente a été appliquée */
const pull = async () => {
  const { data: r, error } = await sb.from('lk_content').select('data,updated_at').eq('id', admin ? 'admin' : 'public').maybeSingle();
  if (error) throw error;
  if (!r || Date.parse(r.updated_at) === Date.parse(LK.db.remoteAt)) return false;
  merge(r.data); LK.db.remoteAt = r.updated_at; save(true); LK.redraw();
  return true;
};

/* Envoie les photos, logos et vidéos restés dans ce navigateur. */
const upload = async v => {
  if (typeof v === 'string' && v.startsWith('idb:')) {
    if (!uploaded[v]) {
      const url = await LK.blobUrl(v.slice(4)); if (!url) return v;
      const blob = await (await fetch(url)).blob(), path = v.slice(4) + '.' + (blob.type.split('/')[1] || 'bin');
      const { error } = await sb.storage.from('lk-media').upload(path, blob, { upsert: true, contentType: blob.type });
      if (error) throw error;
      uploaded[v] = sb.storage.from('lk-media').getPublicUrl(path).data.publicUrl;
    }
    return uploaded[v];
  }
  if (Array.isArray(v)) return Promise.all(v.map(upload));
  if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await upload(x)])));
  return v;
};
const publicDoc = d => ({ ...d,
  shops: d.shops.filter(s => s.status === 'published').map(({ draft, ...s }) => s),
  media: d.media.filter(m => m.status === 'approved'),
  videos: d.videos.filter(v => v.status === 'published'),
  promos: d.promos.filter(p => p.status === 'active'),
  cms: { published: d.cms.published } });
const push = async () => {
  try {
    const d = {};
    ['shops', 'categories', 'cities', 'plans', 'media', 'videos', 'promos', 'cms', 'extra'].forEach(k => { d[k] = LK.db[k]; });
    const json = JSON.stringify(d); if (json === sent) return;
    const full = await upload(d), at = new Date().toISOString();
    const { error } = await sb.from('lk_content').upsert([{ id: 'admin', data: full, updated_at: at }, { id: 'public', data: publicDoc(full), updated_at: at }]);
    if (error) throw error;
    sent = json; LK.db.remoteAt = at; save(true); LK.toast('Publié pour tous les visiteurs.');
  } catch (e) { LK.toast('Publication impossible : ' + e.message, true); }
};
if (admin) LK.save = quiet => {
  const done = save(quiet);
  if (done && ready) { clearTimeout(timer); timer = setTimeout(() => { queue = queue.then(push); }, 700); }
  return done;
};

const start = async () => {
  if (admin) {
    const { data: { user }, error: e } = await sb.auth.getUser();
    if (e || !user) throw new Error('Session invalide.');
    const { data, error } = await sb.from('lk_admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Ce compte n’est pas administrateur.');
    if (LK.openAdmin) LK.openAdmin();
    ready = true;
    if (!(await pull())) await push();
  } else await pull();
  sb.channel('lk').on('postgres_changes', { event: '*', schema: 'public', table: 'lk_content' }, () => pull().catch(console.warn)).subscribe();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull().catch(console.warn); });
};
const login = () => {
  const f = document.createElement('form'); f.className = 'panel stack';
  f.innerHTML = '<strong>Connexion administrateur</strong><label class="field">E-mail<input type="email" autocomplete="username" required></label><label class="field">Mot de passe<input type="password" autocomplete="current-password" required></label><button class="btn primary">Se connecter</button>';
  f.onsubmit = async e => {
    e.preventDefault(); document.activeElement.blur();
    const [mail, pass] = f.querySelectorAll('input');
    try {
      const { error } = await sb.auth.signInWithPassword({ email: mail.value, password: pass.value });
      if (error) throw error;
      await start(); f.remove();
    } catch (x) { LK.toast(x.message, true); }
  };
  f.insertAdjacentHTML('beforeend', `<a class="small" href="${LK.url('mot-de-passe-oublie')}">Mot de passe oublié ?</a>`);
  (document.querySelector('[data-admin-login]') || document.body).append(f);
};
const fail = e => { console.warn('Supabase :', e.message); if (admin) { LK.toast(e.message, true); login(); } };
if (admin && !(await sb.auth.getSession()).data.session) login(); else start().catch(fail);
})();
