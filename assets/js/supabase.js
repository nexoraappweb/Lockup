/* LOKUP — connexion à Supabase. À placer dans assets/js/supabase.js
   Utiliser uniquement la clé PUBLIQUE (publishable). Jamais la clé secrète / service_role. */
(() => {
'use strict';

const SB_URL = 'https://hhvtslzxxtzxefyvipmr.supabase.co';
const SB_KEY = 'sb_publishable_KZL3_RTvp1M9wiDOyW2QyA_cSQaC-cG';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4';

let pending;
const client = () => pending || (pending = new Promise((ok, ko) => {
  if (SB_URL.includes('VOTRE-') || SB_KEY.includes('VOTRE_')) return ko(new Error('Supabase n’est pas configuré.'));
  const start = () => ok(window.supabase.createClient(SB_URL, SB_KEY));
  if (window.supabase) return start();
  const s = document.createElement('script');
  s.src = LIB;
  s.onload = start;
  s.onerror = () => { s.remove(); pending = null; ko(new Error('Supabase est injoignable.')); };
  document.head.append(s);
}));

const check = ({ data, error }) => { if (error) throw error; return data; };
const user = async () => { const { data } = await (await client()).auth.getSession(); return data.session ? data.session.user : null; };
const me = async () => { const u = await user(); if (!u) throw new Error('Connectez-vous.'); return u.id; };
const from = async table => (await client()).from(table);
const rpc = async (name, args) => check(await (await client()).rpc(name, args));

const DB = window.LKDB = {
  client,

  /* ---------- comptes ---------- */
  inscription: async ({ email, password, first, last, city }) => check(await (await client()).auth.signUp({
    email, password, options: { data: { first_name: first, last_name: last, city_id: city } } })),
  connexion: async (email, password) => check(await (await client()).auth.signInWithPassword({ email, password })),
  deconnexion: async () => check(await (await client()).auth.signOut()),
  motDePasseOublie: async (email, redirectTo) => check(await (await client()).auth.resetPasswordForEmail(email, { redirectTo })),
  nouveauMotDePasse: async password => check(await (await client()).auth.updateUser({ password })),
  profil: async () => {
    const u = await user();
    return u ? check(await (await from('profiles')).select('*').eq('id', u.id).maybeSingle()) : null;
  },

  /* ---------- lecture publique ---------- */
  categories: async () => check(await (await from('categories')).select('*').order('position')),
  villes: async () => check(await (await from('cities')).select('*').order('name')),
  formules: async () => check(await (await from('plans')).select('*').order('position')),
  commerces: async () => check(await (await from('shops')).select('*, shop_trades(trade_id)').eq('status', 'published')),
  commerce: async slug => check(await (await from('shops')).select('*, shop_trades(trade_id)').eq('slug', slug).maybeSingle()),
  medias: async shopId => check(await (await from('media')).select('*').eq('shop_id', shopId).order('position')),
  videos: async shopId => check(await (await from('videos')).select('*').eq('shop_id', shopId).order('position')),
  promotions: async shopId => check(await (await from('promotions')).select('*').eq('shop_id', shopId)),
  urlMedia: async media => {
    if (media.external_url) return media.external_url;
    const c = await client();
    return check(await c.storage.from('shop-media').createSignedUrl(media.storage_path, 3600)).signedUrl;
  },

  /* ---------- favoris ---------- */
  favoris: async () => {
    const id = await me();
    return check(await (await from('favorites')).select('shop_id').eq('user_id', id)).map(x => x.shop_id);
  },
  ajouterFavori: async shopId => check(await (await from('favorites')).upsert(
    { user_id: await me(), shop_id: shopId }, { ignoreDuplicates: true })),
  retirerFavori: async shopId => check(await (await from('favorites')).delete().eq('user_id', await me()).eq('shop_id', shopId)),

  /* ---------- formulaires et statistiques ---------- */
  demande: async (kind, f) => check(await (await from('leads')).insert({
    kind, name: f.name || '', contact_name: f.contact || '', email: f.email, phone: f.phone || '',
    city: f.city || '', category_id: f.cat || null, plan_id: f.plan || null,
    subject: f.subject || '', message: f.message || '', consent: true })),
  suivre: (shopId, kind) => rpc('track_event', { p_shop: shopId, p_kind: kind }),
  recherche: ({ trade, city, zero, q }) => rpc('log_search', { p_trade: trade, p_city: city, p_zero: zero, p_query: q }),

  /* ---------- espace commerçant ---------- */
  mesCommerces: async () => {
    const id = await me();
    return check(await (await from('shop_owners')).select('shops(*)').eq('user_id', id)).map(x => x.shops);
  },
  /* data utilise les noms des colonnes : name, summary, category_id, city_id, hours... */
  brouillon: async (shopId, data) => check(await (await from('shop_drafts')).upsert({ shop_id: shopId, data })),
  publier: shopId => rpc('publish_shop_draft', { p_shop: shopId }),
  /* purpose : 'photo', 'logo' ou 'cover' (ou 'video'). La validation admin reste obligatoire. */
  envoyerFichier: async (shopId, file, purpose = 'photo') => {
    const c = await client();
    const path = `${shopId}/${crypto.randomUUID()}.${file.name.split('.').pop().toLowerCase()}`;
    check(await c.storage.from('shop-media').upload(path, file, { contentType: file.type }));
    try {
      return check(await c.from('media').insert({
        shop_id: shopId, kind: purpose === 'video' ? 'video' : 'image', purpose,
        storage_path: path, name: file.name, mime_type: file.type, size_bytes: file.size
      }).select().single());
    } catch (e) {
      await c.storage.from('shop-media').remove([path]);
      throw e;
    }
  },
  envoyerVideo: async (shopId, file, { title, type = 'plat', description = '' }) => {
    const media = await DB.envoyerFichier(shopId, file, 'video');
    try {
      check(await (await from('videos')).insert({ shop_id: shopId, media_id: media.id, title, video_type: type, description }));
    } catch (e) {
      const c = await client();
      await c.from('media').delete().eq('id', media.id);
      await c.storage.from('shop-media').remove([media.storage_path]);
      throw e;
    }
    return media;
  }
};
})();
