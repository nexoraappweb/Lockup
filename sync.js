/* LOKUP — synchronisation en ligne (tables : voir supabase-sync.sql) */
(async () => {
'use strict';
const LK = window.LK, admin = LK.page === 'admin', save = LK.save;
if (LK.preview) return;
let sb, ready = false, timer, queue = Promise.resolve();
const uploaded = {};
try { sb = await window.LKDB.client(); } catch (e) { return console.warn(e.message); }

const content = () => JSON.stringify(Object.fromEntries(['shops', 'categories', 'cities', 'plans', 'media', 'videos', 'promos', 'cms', 'extra'].map(k => [k, LK.db[k]])));
const sign = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; };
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
  merge(r.data); LK.db.remoteAt = r.updated_at;
  if (admin) LK.db.sentSig = sign(content()); else if (LK.vitrines) LK.vitrines();
  if (save(true)) LK.redraw(); else if (LK.onSync) LK.onSync();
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
    const json = content(), sig = sign(json); if (sig === LK.db.sentSig) return;
    const d = JSON.parse(json);
    const full = await upload(d), at = new Date().toISOString();
    const { error } = await sb.from('lk_content').upsert([{ id: 'admin', data: full, updated_at: at }, { id: 'public', data: publicDoc(full), updated_at: at }]);
    if (error) throw error;
    LK.db.sentSig = sig; LK.db.remoteAt = at; save(true); LK.toast('Publié pour tous les visiteurs.');
  } catch (e) { LK.toast('Publication impossible : ' + e.message, true); }
};
if (admin) LK.save = quiet => {
  const done = save(quiet);
  if (done && ready) { clearTimeout(timer); timer = setTimeout(() => { queue = queue.then(push); }, 700); }
  return done;
};

const start = async () => {
  if (admin) {
    const { data, error } = await sb.from('lk_admins').select('user_id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Ce compte n’est pas administrateur.');
    ready = true;
    if (!(await pull())) await push();
  } else await pull();
  sb.channel('lk').on('postgres_changes', { event: '*', schema: 'public', table: 'lk_content' }, () => pull().catch(console.warn)).subscribe();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull().catch(console.warn); });
};
const login = () => {
  const f = document.createElement('form'); f.className = 'panel lk-login';
  f.innerHTML = '<strong>Mise en ligne</strong><input type="email" placeholder="E-mail admin" autocomplete="username" required><input type="password" placeholder="Mot de passe" autocomplete="current-password" required><button class="btn primary">Activer</button>';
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
  f.insertAdjacentHTML('beforeend', '<button type="button" class="btn sm">Plus tard</button>');
  f.lastElementChild.onclick = () => f.remove();
  document.body.append(f);
};
const fail = e => { console.warn('Supabase :', e.message); if (admin) { LK.toast(e.message, true); login(); } };
if (admin && !(await sb.auth.getSession()).data.session) login(); else start().catch(fail);
})();
