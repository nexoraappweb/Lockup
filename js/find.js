/* « Retrouver un commerce » : référentiel des métiers, moteur local (sans IA) et page. */
(() => {
const LK = window.LK, { html, raw, icon, norm } = LK, D = document;

/* Catégorie > « Métier=synonymes ». @id rattache à une catégorie existante, ! = métier identique à celle-ci. */
const SEED = {
'Restauration': 'Restaurant@restaurants!=resto;Fast-food@fast-foods!=snack;Burgers@fast-foods=burger,hamburger,smash;Tacos@fast-foods=tacos;Kebab=kebab;Pizzeria@pizzerias!=pizza,pizzaiolo;Sushis=sushi,japonais;Restaurant asiatique=chinois,thai,vietnamien,wok;Gastronomique=gastronomique;Halal=halal;Sandwicherie=sandwich;Food truck@food-trucks!=foodtruck,camion restaurant,camion a pizza,restauration ambulante;Traiteur=traiteur,buffet,plateaux,anniversaire,mariage;Crêperie=crepe,galette;Café et salon de thé=cafe,salon de the;Bar=bar',
'Alimentation': 'Boulangerie@boulangeries!=boulanger,pain;Pâtisserie=patissier,gateau,cake design;Chocolaterie=chocolat;Boucherie=boucher,charcuterie,viande;Poissonnerie=poisson;Primeur=fruits,legumes;Épicerie@epiceries!=superette,alimentation de nuit;Fromagerie=fromage;Caviste=vin;Produits locaux=producteur,terroir',
'Beauté et bien-être': 'Coiffeur@coiffeurs!=coiffeuse,coiffure,coloriste;Barbier@barbiers!=barber,barbe;Extensions capillaires=extensions,rajouts;Institut de beauté@beaute!=estheticienne,epilation,soin visage;Ongles=ongle,onglerie,prothesiste ongulaire,manucure;Cils=cils;Maquilleur=maquillage;Tatoueur=tatouage,tattoo,piercing;Massage et spa=masseur,massage,spa',
'Automobile': 'Garage@garages!=garagiste,mecanicien,mecanique;Carrossier=carrosserie;Pneus=pneu;Lavage et detailing=lavage auto,detailing;Dépannage auto=depanneuse,remorquage;Vente et location de véhicules=concessionnaire,location voiture;Taxi et VTC=taxi,vtc,chauffeur;Auto-école=permis de conduire;Deux-roues=moto,scooter,trottinette',
'Téléphonie et informatique': 'Réparation de téléphones@telephones!=iphone,samsung,smartphone,telephone,portable,ecran casse,tablette;Informatique=ordinateur,pc,mac,recuperation de donnees;Consoles=console,playstation,manette',
'Mode': 'Vêtements@mode!=vetement,fringues,boutique de mode;Sneakers@mode=sneaker,basket,chaussures;Streetwear@mode=streetwear,sweat;Friperie@mode=seconde main,vintage;Bijouterie=bijoux,montre,horlogerie;Maroquinerie=sac,accessoires',
'Maison et travaux': 'Plombier=plomberie,fuite,chauffagiste,climatisation;Électricien=electricite;Peintre=peinture;Maçon=maconnerie,carreleur,placo;Menuisier=menuiserie;Couvreur=toiture;Serrurier@services=serrure,porte claquee,cle;Paysagiste=jardinier,jardinage,piscine;Rénovation=travaux,architecte,decorateur',
'Services à domicile': 'Ménage=menage,nettoyage,repassage;Garde d’enfants=nounou,babysitter;Aide à domicile=aide a domicile,assistance;Déménagement=demenageur,montage de meubles;Livraison et transport=coursier;Conciergerie=conciergerie',
'Animaux': 'Vétérinaire=veto;Toilettage=toiletteur;Animalerie=croquettes;Éducateur canin=dresseur,dressage;Pet-sitter=garde animaux,pension,eleveur',
'Sport et loisirs': 'Salle et coach sportif=coach,fitness,musculation;Club et cours=danse,arts martiaux,boxe;Loisirs=escape game,parc,plein air;Événementiel=animation,dj',
'Professionnels': 'Photographe et vidéaste=photo,video;Graphiste et communication=graphisme,logo,marketing;Imprimerie=imprimeur,flyer;Comptable et conseil=consultant,comptabilite,administratif,assurance;Immobilier=agence immobiliere;Formation=cours particuliers',
'Commerces mobiles et en ligne': 'Vendeur ambulant=marche,itinerant;Cuisinier à domicile=chef a domicile,fait maison;Vente en ligne=revendeur,boutique en ligne'
};
if (!LK.db.trades) LK.db.trades = Object.entries(SEED).flatMap(([group, list]) => list.split(';').map(x => {
  const [head, keys = ''] = x.split('='), [name, cat = ''] = head.replace('!', '').split('@');
  return { id: LK.slug(name), name, group, cat, same: head.includes('!'), keys, on: true };
}));
const LOOK = ['fork:resto-2', 'basket:epicerie-2', 'scissors:coiffeur-2', 'car:garage-2', 'phone:phone-2', 'shirt:mode-2', 'tool:service-2', 'spark:service-1', 'spark:', 'spark:', 'spark:', 'truck:truck-2'];
if (!LK.db.groups) LK.db.groups = [...new Set(LK.db.trades.map(t => t.group))].map((name, i) => { const [ic, img] = (LOOK[i] || 'spark:').split(':'); return { id: 'g-' + LK.slug(name), name, icon: ic, image: img ? 'demo/' + img + '.jpg' : '', order: i, visible: true }; });
if (!LK.db.geoV) { LK.db.trades.forEach(t => { if (/^(sneakers|streetwear|friperie)$/.test(t.id) && !t.cat) t.cat = 'mode'; }); LK.db.geoV = 1; }
const groups = () => LK.db.groups.filter(g => g.visible).sort((a, b) => a.order - b.order);
const trades = () => LK.db.trades.filter(t => t.on && groups().some(g => g.name === t.group));
const declares = (s, t) => s.trade === t.id || (s.trades || []).includes(t.id) || !!(t.same && s.catId === t.cat);
LK.declares = declares; LK.near = (a, b) => near(a, b);

const PLACES = 'Chambéry,45.566,5.921;Voiron,45.364,5.591;Paris,48.857,2.352;Marseille,43.296,5.37;Toulouse,43.605,1.444;Lille,50.629,3.057;Bordeaux,44.838,-.579;Nantes,47.218,-1.554;Nice,43.71,7.262;Valence,44.933,4.892;Saint-Étienne,45.44,4.387'
  .split(';').map(x => x.split(',')).map(([name, a, b]) => ({ name, lat: +a, lng: +b }));
const places = () => [...LK.db.cities, ...PLACES.filter(p => !LK.db.cities.some(c => c.name === p.name))];
const NET = { snapchat: /\bsnap/, instagram: /\binsta/, tiktok: /tik ?tok/, facebook: /facebook|\bfb\b/, whatsapp: /whats ?app/, youtube: /you ?tube/ };
const MODES = { shop: 'Boutique physique', mobile: 'Ambulant', home: 'Se déplace à domicile', online: 'En ligne' };
const STOP = new Set('je tu il elle on un une des de du la le les l d au aux a à et ou qui que qu dans sur vers pres autour chez cherche recherche retrouve retrouver trouve avais avait ai est etait faisait fait faire vend vendait vendre vendeur vendeuse gars fille homme femme personne celui celle mec dame commerce boutique magasin professionnel pro crois pour mon ma mes son sa ses se ce cette plus pas travaille ouvert ouverte tard soir nuit maintenant proximite moi compte perdu domicile deplace ligne ambulant camion livraison livre repare reparer reparateur reparation'.split(' '));

const words = s => norm(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean).map(w => w.length > 3 ? w.replace(/[sx]$/, '') : w);
/* Tolérance aux fautes : 1 erreur dès 5 lettres, 2 dès 8 (inversion de lettres comprise). */
function near(a, b) {
  if (a === b) return true;
  const max = Math.min(a.length, b.length) >= 8 ? 2 : Math.min(a.length, b.length) >= 5 ? 1 : 0;
  if (!max || Math.abs(a.length - b.length) > max) return false;
  const d = [[...Array(b.length + 1).keys()]];
  for (let i = 1; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length] <= max;
}
const has = (list, phrase) => { const p = words(phrase); return p.length > 0 && p.every(w => list.some(x => near(x, w))); };
const termsOf = t => [t.name, ...t.keys.split(',')].filter(Boolean);

function parse(q) {
  const n = norm(q), w = words(q);
  const place = places().find(p => has(w, p.name));
  const found = trades().filter(t => termsOf(t).some(k => has(w, k)));
  const used = [...found.flatMap(termsOf), place ? place.name : '', ...Object.keys(NET)].flatMap(words);
  return {
    trades: found, place,
    net: Object.keys(NET).find(k => NET[k].test(n)) || '',
    mode: /domicile|se deplace/.test(n) ? 'home' : /camion|ambulant|food ?truck|marche/.test(n) ? 'mobile' : /en ligne/.test(n) ? 'online' : '',
    evening: /\bsoir|\btard\b|\bnuit/.test(n), open: /maintenant|en ce moment/.test(n), delivery: /livr/.test(n),
    rest: w.filter(x => x.length > 2 && !STOP.has(x) && !/^(snap|insta)/.test(x) && !used.some(u => near(x, u)))
  };
}

function search(q, f = {}) {
  const p = parse(q);
  if (f.trade) p.trades = trades().filter(t => t.id === f.trade);
  const g = f.geo || {}; p.place = g.place; p.area = g.area; p.unknown = g.unknown; if (p.place) p.rest = p.rest.filter(x => !words(p.place.name).includes(x)); if (p.area) p.rest = p.rest.filter(x => !words(p.area.name).includes(x));
  if (f.net) p.net = f.net;
  if (f.mode) p.mode = f.mode;
  const radius = +f.radius || 30, all = [];
  if (!q.trim() && !f.trade && !f.promo) return { p, all: [], exact: [], close: [] };
  for (const s of LK.published()) {
    const text = words([s.name, s.short, s.description, s.hood, s.address, (s.tags || []).join(' '), (s.activities || []).join(' '), s.zones,
      (s.menu || []).flatMap(m => m.items.map(i => i.name + ' ' + i.desc)).join(' '), (s.products || []).map(x => x.name).join(' ')].join(' '));
    const modes = s.modes && s.modes.length ? s.modes : [s.catId === 'food-trucks' ? 'mobile' : 'shop'];
    if ((f.open || p.open) && !LK.openState(s).open) continue;
    if (f.verified && !s.verified) continue;
    if (f.promo && !LK.shopPromos(s).length) continue;
    if ((f.delivery || p.delivery) && !s.delivery) continue;
    let activity = 0, label = ''; const why = [], miss = [];
    for (const x of p.trades) {
      const lvl = declares(s, x) ? 3 : termsOf(x).some(k => !/^(telephone|portable|photo|video|sac|animation)$/.test(k) && words(k).every(w => text.includes(w))) ? 2
        : (x.cat && s.catId === x.cat) || trades().some(o => o.group === x.group && (s.trade === o.id || (s.trades || []).includes(o.id))) ? 1 : 0;
      if (lvl > activity) { activity = lvl; label = (lvl === 3 ? 'Activité déclarée : ' : lvl === 2 ? 'Mentionnée dans la fiche : ' : 'Activité similaire à : ') + x.name; }
    }
    const hits = p.rest.filter(r => text.some(x => near(x, r)));
    if (p.trades.length ? !activity : !hits.length && q.trim()) continue;
    if (label) why.push(label);
    if (hits.length) why.push('Mentionne « ' + hits.join(', ') + ' »');
    let dist = null, far = false, close = false;
    if (p.place) {
      dist = LK.dist(p.place, s);
      const same = dist <= 5 || LK.norm(LK.city(s.city).name) === LK.norm(p.place.name), zone = !!s.zones && LK.geo.key(s.zones).includes(LK.geo.key(p.place.name));
      if (same || zone) why.push(zone && !same ? 'Intervient à ' + p.place.name : 'Secteur de ' + p.place.name);
      else if (dist <= radius) { close = true; why.push('À ' + LK.km(dist) + ' de ' + p.place.name); }
      else if (f.radius) continue; else { far = true; miss.push('Éloigné de ' + p.place.name); }
    }
    if (p.area) { if (p.area.codes.includes(LK.geo.deptOf(s.zip || ''))) why.push('Situé : ' + p.area.name); else { far = true; miss.push('Hors ' + p.area.name); } }
    if (p.unknown) miss.push('Lieu « ' + p.unknown + ' » non vérifié');
    if (p.net) { if ((s.socials || {})[p.net]) why.push('Présent sur ' + p.net); else miss.push(p.net + ' non renseigné'); }
    if (p.mode) { if (modes.includes(p.mode)) why.push(MODES[p.mode]); else miss.push('« ' + MODES[p.mode] + ' » non indiqué'); }
    if (p.evening) { if (Object.values(s.hours || {}).some(d => d.some(x => x[1] >= 1200))) why.push('Ouvert certains soirs'); else miss.push('Pas d’horaires en soirée'); }
    const level = far ? 3 : activity === 1 || miss.length ? 2 : p.trades.length && activity === 3 && !close && hits.length === p.rest.length ? 0 : 1;
    all.push({ s, level, dist, why, miss, score: activity * 20 + hits.length * 8 - miss.length * 10 - Math.min(dist || 0, 200) / 10 });
  }
  all.sort((a, b) => a.level - b.level || b.score - a.score || a.s.name.localeCompare(b.s.name, 'fr'));
  return { p, all, exact: all.filter(x => x.level < 2), close: all.filter(x => x.level >= 2) };
}
LK.find = search;

const link = (k, v) => k === 'whatsapp' ? 'https://wa.me/' + v.replace(/\D/g, '').replace(/^0/, '33') : /^https?:\/\//i.test(v) ? v : '';
const card = ({ s, dist, why, miss }) => html`<article class="panel find-card">
  ${LK.img(LK.cover(s), s.name)}
  <div class="stack" style="gap:6px"><div class="row" style="gap:6px">${LK.badges(s)}</div>
    <h3>${s.name}</h3><p class="mut small">${LK.cat(s.catId).single}, ${LK.city(s.city).name}${dist != null && ' (' + LK.km(dist) + ')'}</p>
    ${LK.status(s)}<p class="small">${s.short}</p>
    <p class="small find-why">${why.join(' · ')}</p>${miss.length > 0 && html`<p class="small mut">À vérifier : ${miss.join(', ')}</p>`}
    <div class="row" style="gap:6px">${s.phone && html`<a class="btn sm" data-track="phone" href="tel:${s.phone.replace(/\s/g, '')}">${s.phone}</a>`}${Object.entries(s.socials || {}).map(([k, v]) => v && link(k, v) && html`<a class="btn sm" target="_blank" rel="noopener" href="${link(k, v)}">${k}</a>`)}<a class="btn sm primary" href="${LK.shopUrl(s)}">Voir la fiche</a></div>
  </div></article>`;

const suggestions = () => html`<datalist id="find-sug">${trades().map(t => html`<option value="Je cherche : ${t.name}"></option>`)}</datalist>`;
const box = q => html`<form class="search" action="${LK.url('retrouver')}" method="get" role="search">
  <label>${icon('search')}<input name="q" value="${q}" list="find-sug" autocomplete="off" aria-label="Décrivez le commerce recherché" placeholder="Exemple : Je cherche un vendeur de burgers sur Snapchat vers Grenoble…"></label>
  <button class="btn primary" type="submit">Retrouver mon commerce</button></form>${suggestions()}`;
const intro = tag => html`${raw(`<${tag}>Vous avez perdu le contact d’un commerce ?</${tag}>`)}<p class="lead">Décrivez ce dont vous vous souvenez pour retrouver ce professionnel.</p>`;

if (LK.page === 'home') {
  const hero = D.querySelector('#main .hero'), sec = String(html`<section class="sec tight"><div class="wrap panel find-home">${intro('h2')}${box('')}</div></section>`);
  if (hero) hero.insertAdjacentHTML('afterend', sec); else D.getElementById('main').insertAdjacentHTML('afterbegin', sec);
}

if (LK.page === 'find') {
  const main = LK.shell(), q = LK.params.get('q') || '';
  const sel = (name, first, list) => html`<select name="${name}" aria-label="${first}"><option value="">${first}</option>${list.map(([v, t]) => html`<option value="${v}">${t}</option>`)}</select>`;
  main.innerHTML = String(html`<section class="sec tight"><div class="wrap">${intro('h1')}${box(q)}
    <form class="row find-filters"><input name="where" aria-label="Commune ou code postal" placeholder="Commune ou code postal">${sel('radius', 'Rayon', [5, 15, 30, 60].map(n => [n, n + ' km']))}
      ${sel('trade', 'Métier', trades().map(t => [t.id, t.name]))}${sel('net', 'Réseau', Object.keys(NET).map(k => [k, k]))}${sel('mode', 'Type', Object.entries(MODES))}
      ${[['open', 'Ouvert maintenant'], ['delivery', 'Livraison'], ['verified', 'Vérifié'], ['promo', 'En promotion']].map(([k, t]) => LK.check(t, k, false))}</form>
    <div data-out aria-live="polite"></div></div></section>`);
  const out = main.querySelector('[data-out]'), filters = main.querySelector('.find-filters');
  let pick = -1, seq = 0;
  const render = async () => {
    const n = ++seq, f = Object.fromEntries(new FormData(filters));
    const geo = f.where ? await LK.geo.detect('à ' + f.where) : await LK.geo.detect(q);
    if (n !== seq) return;
    if (pick >= 0 && geo.choices) geo.place = geo.choices[pick];
    const r = search(q, Object.assign(f, { geo })), none = !r.exact.length && !r.close.length;
    if (!q && !f.trade && !f.promo) { out.innerHTML = String(html`<div class="row">${['Une coiffeuse à domicile à Lyon', 'Réparateur iPhone près de Chambéry', 'Un traiteur pour un anniversaire'].map(x => html`<a class="chip" href="${LK.url('retrouver', { q: x })}">${x}</a>`)}</div>`); return r; }
    out.innerHTML = String(html`${LK.published().some(s => s.demo) && html`<p class="demo-note">Les fiches marquées « Démo » sont fictives. La recherche porte uniquement sur les fiches LOKUP, pas sur Internet ni sur les réseaux sociaux.</p>`}
      ${none && html`<div class="panel"><h3>Aucune fiche ne correspond</h3><p class="mut">Essayez avec le métier seul, une ville voisine ou moins de filtres.</p></div>`}
      ${(geo.choices || []).length > 1 && html`<div class="row find-filters"><span>Quelle commune ?</span>${geo.choices.slice(0, 8).map((c, i) => html`<button type="button" class="chip ${c === geo.place && 'on'}" data-pick="${i}">${c.name} (${LK.geo.deptOf(c.zips[0] || '')})</button>`)}</div>`}
      ${['Correspondances exactes', 'Très pertinents', 'Activité similaire ou critère à vérifier', 'Plus éloignés'].map((title, l) => { const list = r.all.filter(x => x.level === l); return list.length > 0 && html`<h2>${title} (${list.length})</h2><div class="find-list">${list.slice(0, 12).map(card)}</div>`; })}`);
    return r;
  };
  out.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { pick = +b.dataset.pick; render(); } });
  filters.addEventListener('change', e => { if (e.target.name === 'where') pick = -1; render(); });
  filters.addEventListener('submit', e => e.preventDefault());
  render().then(r => { if (!q || !r) return; /* Statistiques : ni identité, ni date ; le texte n'est gardé que sans résultat. */
    const zero = !r.exact.length;
    (LK.db.searches = LK.db.searches || []).push({ trade: r.p.trades[0] ? r.p.trades[0].name : '', city: r.p.place ? r.p.place.name : '', zero, q: zero ? q.replace(/[\d@]{3,}\S*/g, '…').slice(0, 120) : '' });
    LK.db.searches = LK.db.searches.slice(-300); LK.save(true);
  });
}
const catId = LK.page === 'category' ? D.body.dataset.cat : LK.page === 'categories' && LK.params.get('id');
if (catId) {
  const nav = D.querySelector('#main .lk-nav'), list = trades().filter(t => t.cat === catId);
  if (nav && list.length) nav.insertAdjacentHTML('afterend', String(html`<nav class="scroll-x" aria-label="Sous-catégories">${list.map(t => { const n = LK.published().filter(s => declares(s, t)).length; return html`<a class="chip" href="${LK.url('categories', { g: groups().find(g => g.name === t.group).id, t: t.id })}">${t.name}${n > 0 && ' (' + n + ')'}</a>`; })}</nav>`));
}
if (LK.page === 'categories' && !catId) {
  const main = D.getElementById('main'), g = groups().find(x => x.id === LK.params.get('g')), t = trades().find(x => x.id === LK.params.get('t'));
  const count = list => LK.published().filter(s => list.some(x => declares(s, x))).length;
  const inG = g ? trades().filter(x => x.group === g.name) : [];
  const shops = LK.published().filter(s => (t ? [t] : inG).some(x => declares(s, x)));
  if (g) LK.listing(main, { title: (t || g).name, image: g.image, match: x => (t ? [t] : inG).some(y => declares(x, y)), key: x => x.city, chips: base => LK.db.cities.filter(c => base.some(x => x.city === c.id)).map(c => [c.id, c.name]), nav: [[LK.url('categories'), '← Catégories'], ...[{ id: '', name: 'Tout' }, ...inG].map(x => [LK.url('categories', { g: g.id, t: x.id }), x.name + (x.id && count([x]) ? ' (' + count([x]) + ')' : ''), (t ? t.id : '') === x.id])] });
  if (g) D.title = (t || g).name + ' — LOKUP';
  else main.innerHTML = String(g ? html`<section class="sec tight"><div class="wrap"><p><a href="${LK.url('categories')}">Toutes les catégories</a></p><h1>${g.name}</h1>
    <nav class="row find-filters" aria-label="Sous-catégories">${[{ id: '', name: 'Tout' }, ...inG].map(x => html`<a class="chip ${(t ? t.id : '') === x.id && 'on'}" href="${LK.url('categories', { g: g.id, t: x.id })}">${x.name}${x.id && ' (' + count([x]) + ')'}</a>`)}</nav>
    ${shops.length ? html`<div class="grid">${shops.map(s => LK.card(s))}</div>` : html`<div class="panel"><h3>Aucun commerce référencé ici pour le moment</h3><p><a class="btn" href="${LK.url('partenaire')}">Référencer mon commerce</a></p></div>`}</div></section>`
    : html`<section class="sec tight"><div class="wrap"><h1>Catégories</h1><div class="grid">${groups().map(x => { const list = trades().filter(y => y.group === x.name); return html`<a class="panel cat-tile" href="${LK.url('categories', { g: x.id })}">${x.image ? LK.img(x.image, '', { badge: false }) : html`<div class="media">${icon(x.icon)}</div>`}<h2>${icon(x.icon)}${x.name}</h2><p class="small mut">${list.slice(0, 4).map(y => y.name).join(', ')}</p><p class="small">${LK.plural(count(list), 'commerce')}</p></a>`; })}</div></div></section>`);
}
})();
