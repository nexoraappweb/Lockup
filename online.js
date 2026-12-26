/* LOKUP — comptes en ligne, compteur réel et vitrines (tables : supabase-comptes.sql) */
(async () => {
'use strict';
const LK = window.LK, D = document;
let sb; try { sb = await window.LKDB.client(); } catch (e) { return console.warn(e.message); }
const champs = ['short', 'description', 'phone', 'address', 'hours', 'menu', 'products', 'socials', 'website', 'infos', 'delivery'];

LK.compte = role => {
  const m = LK.modal(role === 'merchant' ? 'Compte commerçant' : 'Compte client', LK.html`<form class="stack"><label class="field">E-mail<input type="email" name="email" autocomplete="username" required></label><label class="field">Mot de passe (8 caractères au moins)<input type="password" name="password" minlength="8" autocomplete="current-password" required></label><button class="btn primary" value="creer">Créer mon compte</button><button class="btn" value="entrer">Me connecter</button></form><p class="small mut">Votre e-mail sert à gérer votre compte. <a href="${LK.url('confidentialite')}">Confidentialité</a></p>`);
  const f = m.el.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); e.stopPropagation();
    const email = f.elements.email.value, password = f.elements.password.value, creer = e.submitter.value === 'creer';
    const { error } = creer
      ? await sb.auth.signUp({ email, password, options: { data: { lk_role: role }, emailRedirectTo: new URL(LK.url('email-confirme'), location.href).href } })
      : await sb.auth.signInWithPassword({ email, password });
    if (error) return LK.toast(creer ? 'Compte non créé. Vérifiez vos informations.' : 'Connexion impossible. Vérifiez vos informations.', true);
    m.close();
    if (creer) return LK.toast('Vérifiez votre boîte e-mail pour confirmer.');
    const { data } = await sb.from('lk_owners').select('shop_id').limit(1);
    if (data && data[0]) { Object.assign(LK.db.session, { role: 'merchant', shopId: data[0].shop_id, userId: 'merchant' }); if (LK.save()) location.href = LK.url('pro'); }
    else LK.toast('Vous êtes connecté.');
  };
};

const publier = LK.actions.publish;
if (publier) LK.actions.publish = async (...a) => {
  await publier(...a);
  const s = LK.db.shops.find(x => x.id === LK.db.session.shopId); if (!s) return;
  if (!(await sb.auth.getSession()).data.session) return LK.toast('Connectez-vous pour publier en ligne.', true);
  const { error } = await sb.from('lk_vitrines').upsert({ shop_id: s.id, data: Object.fromEntries(champs.map(k => [k, s[k]])), updated_at: new Date().toISOString() });
  LK.toast(error ? 'Publication en ligne impossible.' : 'Vitrine publiée en ligne.', !!error);
};

const box = D.querySelector('.compte');
if (box) sb.rpc('lk_counts').then(({ data, error }) => {
  if (error || !data) return;
  const t = (n, un, des) => `<div><strong>${Number(n)}</strong><span>${n > 1 ? des : un}</span></div>`;
  box.innerHTML = t(data.clients, 'client inscrit', 'clients inscrits') + t(data.merchants, 'commerçant inscrit', 'commerçants inscrits');
});

if (LK.page === 'admin') return;
const { data: vitrines } = await sb.from('lk_vitrines').select('shop_id,data,updated_at');
const version = (vitrines || []).reduce((m, v) => v.updated_at > m ? v.updated_at : m, '');
/* Rappelée par sync.js après chaque mise à jour, pour ne pas perdre les vitrines. */
LK.vitrines = () => {
  let change = false;
  (vitrines || []).forEach(v => {
    const s = LK.db.shops.find(x => x.id === v.shop_id); if (!s) return;
    champs.forEach(k => { if (v.data[k] != null && JSON.stringify(v.data[k]) !== JSON.stringify(s[k])) { s[k] = v.data[k]; change = true; } });
  });
  return change;
};
const change = LK.vitrines();
/* Une seule actualisation par version, pour ne jamais boucler. */
try { if (change && sessionStorage.getItem('lk-vu') !== version && LK.save(true)) { sessionStorage.setItem('lk-vu', version); LK.redraw(); } } catch (e) {}
})();
