/* LOKUP — pages complémentaires (textes modifiables dans Admin > Pages du site) */
(() => {
'use strict';
const LK = window.LK, { html } = LK, D = document;
const slug = D.body.dataset.slug, p = LK.extraPage(slug);
if (!p) return;
const main = LK.shell();
let body = '';
if (slug === 'mot-de-passe-oublie') body = html`<form class="panel stack" data-form="forgot">${LK.field('E-mail', 'email', { type: 'email', required: true, attrs: 'autocomplete="email"' })}<button class="btn primary">${p.button}</button></form>`;
if (slug === 'nouveau-mot-de-passe') body = html`<form class="panel stack" data-form="reset">${LK.field('Nouveau mot de passe', 'password', { type: 'password', required: true, attrs: 'autocomplete="new-password"' })}${LK.field('Confirmez-le', 'confirm', { type: 'password', required: true, attrs: 'autocomplete="new-password"' })}<button class="btn primary">${p.button}</button></form>`;
if (slug === 'plan-du-site') body = html`<div class="panel stack">${[['', 'Accueil'], ['decouvrir', 'Découvrir'], ['categories', 'Catégories'], ['villes', 'Villes'], ['videos', 'Vidéos'], ['partenaire', 'Devenir partenaire'], ['a-propos', 'À propos'], ['contact', 'Contact'], ['connexion', 'Connexion'], ['inscription', 'Inscription'], ...Object.keys(LK.EXTRA).map(k => [k, LK.extraPage(k).title])].map(([r, t]) => html`<a href="${LK.url(r)}">${t}</a>`)}</div>`;
main.innerHTML = String(html`<section class="sec"><div class="wrap stack" style="max-width:640px;gap:18px">
  <span class="xpage-ic">${LK.icon(p.icon)}</span><h1 style="font-size:clamp(1.9rem,6vw,3rem)">${p.title}</h1>
  ${p.text.split(/\n\s*\n/).map(t => t.startsWith('## ') ? html`<h2 style="font-size:1.25rem">${t.slice(3)}</h2>` : html`<p class="mut">${t}</p>`)}
  ${body}
  ${!['mot-de-passe-oublie', 'nouveau-mot-de-passe'].includes(slug) && p.button && html`<div class="row"><a class="btn primary" href="${LK.url(p.to)}">${p.button}</a></div>`}
</div></section>`);
LK.forms.forgot = async d => {
  try {
    await window.LKDB.motDePasseOublie(d.email, new URL(LK.url('nouveau-mot-de-passe'), location.href).href);
    LK.toast('Si un compte existe, un e-mail vient de partir.');
  } catch (e) { LK.toast(e.message, true); }
};
LK.forms.reset = async d => {
  if (d.password.length < 8) return LK.toast('8 caractères au minimum.', true);
  if (d.password !== d.confirm) return LK.toast('Les deux mots de passe sont différents.', true);
  try {
    await window.LKDB.nouveauMotDePasse(d.password);
    LK.toast('Mot de passe modifié.');
    setTimeout(() => { location.href = LK.url('connexion'); }, 1500);
  } catch (e) { LK.toast('Lien expiré ou invalide : demandez un nouvel e-mail.', true); }
};
LK.mount(main);
})();

/* FAQ de la page d’aide : uniquement des faits sur le fonctionnement actuel */
if (/\/aide\//.test(location.pathname)) window.addEventListener('load', () => {
  const box = document.querySelector('#main .wrap'); if (!box || document.getElementById('faq')) return;
  box.insertAdjacentHTML('beforeend', '<section id="faq" class="stack" style="margin-top:32px;text-align:left"><h2>Questions fréquentes</h2>' + [
    ['Puis-je commander ou me faire livrer par LOKUP ?', 'Non. LOKUP vous met en relation : vous contactez le commerce directement.'],
    ['Comment les résultats sont-ils classés ?', 'Vos filtres passent d’abord et les emplacements sponsorisés sont signalés. <a href="../comment-nous-classons/">Comment nous classons</a>'],
    ['La mention « Vérifié » s’achète-t-elle ?', 'Non, elle n’est pas vendue.'],
    ['Comment référencer mon commerce ?', 'Remplissez la demande sur la <a href="../partenaire/">page Partenaire</a>.'],
    ['Ma demande est-elle envoyée ?', 'Pas encore : dans cette version de démonstration, elle reste sur votre appareil.']
  ].map(([q, a]) => '<details class="panel"><summary><strong>' + q + '</strong></summary><p class="mut">' + a + '</p></details>').join('') + '</section>');
});
