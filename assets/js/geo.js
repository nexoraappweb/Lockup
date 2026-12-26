/* Référentiel géographique : fichier local (outils/communes.py) sinon geo.api.gouv.fr ; secours = villes déjà connues. */
(() => {
const LK = window.LK, API = 'https://geo.api.gouv.fr/';
const key = s => LK.norm(s).replace(/[^a-z0-9]+/g, ' ').replace(/\bste?\b/g, m => m === 'st' ? 'saint' : 'sainte').trim();
let file;
const local = () => file || (file = fetch(LK.root + 'assets/geo/communes.json').then(r => r.ok ? r.json() : null).catch(() => null));
const get = async q => { const r = await fetch(API + q, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
const obj = a => ({ name: a[0], insee: a[1], zips: a[2], lat: a[3], lng: a[4], dept: a[5], pop: a[6] });
async function lookup(term) {
  const cp = /^\d{5}$/.test(term), k = key(term), match = c => cp ? c.zips.includes(term) : key(c.name) === k;
  const f = await local();
  if (f) return f.c.map(obj).filter(match).sort((a, b) => b.pop - a.pop);
  const cache = LK.db.geo || (LK.db.geo = {});
  if (cache[k]) return cache[k];
  try {
    const list = (await get('communes?' + (cp ? 'codePostal=' : 'nom=') + encodeURIComponent(term) + '&fields=nom,code,codesPostaux,centre,codeDepartement,population&boost=population&limit=20'))
      .filter(c => c.centre).map(c => obj([c.nom, c.code, c.codesPostaux || [], c.centre.coordinates[1], c.centre.coordinates[0], c.codeDepartement, c.population || 0]));
    let out = list.filter(match);
    if (!out.length && !cp && list[0] && LK.near(key(list[0].name), k)) out = [list[0]];
    if (out.length) { cache[k] = out; LK.save(true); }
    return out;
  } catch (e) { return LK.db.cities.filter(match); }
}
let zones;
async function areas() {
  if (zones) return zones;
  let d = (await local() || {}).d;
  if (!d) try {
    const reg = Object.fromEntries((await get('regions')).map(r => [r.code, r.nom]));
    d = Object.fromEntries((await get('departements?fields=nom,code,codeRegion')).map(x => [x.code, [x.nom, reg[x.codeRegion] || '']]));
  } catch (e) { return []; }
  const map = {};
  for (const [code, [name, region]] of Object.entries(d)) {
    map[key(name)] = { name, codes: [code] };
    if (region) { const r = map['r ' + key(region)] || (map['r ' + key(region)] = { name: region, codes: [] }); r.codes.push(code); }
  }
  return (zones = Object.entries(map).map(([k, v]) => [k.replace(/^r /, ''), v]));
}
const deptOf = zip => /^9[78]/.test(zip) ? zip.slice(0, 3) : /^20/.test(zip) ? (+zip < 20200 ? '2A' : '2B') : zip.slice(0, 2);
/* Repère dans une phrase un code postal, un département, une région ou une commune. */
async function detect(q) {
  const cp = q.match(/\b\d{5}\b/);
  if (cp) { const c = await lookup(cp[0]); return { place: c[0], choices: c, unknown: c[0] ? '' : cp[0] }; }
  const t = key(q), list = await areas();
  const area = list.filter(([k]) => new RegExp('\\b(en|dans|departement|region|de l|du|de la) (l |le |la )?' + k + '\\b').test(t)).sort((a, b) => b[0].length - a[0].length)[0];
  if (area) return { area: area[1] };
  const m = t.match(/\b(?:a|vers|pres de|pres d|autour de|autour d|sur) (?!domicile|proximite|cote|emporter)(.+)$/);
  const known = LK.db.cities.find(c => (' ' + t + ' ').includes(' ' + key(c.name) + ' '));
  if (m) {
    const w = m[1].split(' ');
    for (let n = Math.min(5, w.length); n; n--) {
      const term = w.slice(0, n).join(' ');
      if (term.length < 3 || /^(le|la|les|un|une)$/.test(term)) continue;
      const c = await lookup(term);
      if (c.length) return { place: c[0], choices: c };
    }
    if (!known) return { unknown: w[0] };
  }
  return known ? { place: known, choices: [known] } : {};
}
/* Ajoute une commune choisie aux villes existantes (même base) et renvoie son identifiant. */
function adopt(c) {
  const found = LK.db.cities.find(x => x.insee === c.insee || (LK.slug(x.name) === LK.slug(c.name) && x.zips.some(z => c.zips.includes(z))));
  if (found) return found.id;
  let id = LK.slug(c.name); if (LK.db.cities.some(x => x.id === id)) id += '-' + c.insee;
  LK.db.cities.push({ id, name: c.name, insee: c.insee, zips: c.zips, lat: c.lat, lng: c.lng, image: '' }); LK.save(true);
  return id;
}
LK.geo = { lookup, detect, deptOf, adopt, key, coords: (d, old) => { const c = LK.db.cities.find(x => x.id === d.city); return c && d.city !== old ? { lat: c.lat, lng: c.lng } : {}; } };
/* Fiches : un code postal saisi propose toutes les communes correspondantes. */
document.addEventListener('change', async e => {
  const i = e.target, sel = i.name === 'zip' && i.form && i.form.elements.city;
  if (!sel || !/^\d{5}$/.test(i.value)) return;
  const list = await lookup(i.value); if (!list.length) return LK.toast('Commune introuvable pour ce code postal.', true);
  sel.innerHTML = list.map(c => `<option value="${LK.esc(adopt(c))}">${LK.esc(c.name)}</option>`).join('');
});
})();
/* Ville : on l'écrit et des suggestions apparaissent. */
(() => {
const LK = window.LK, D = document, norm = s => LK.geo.key(s);
const known = t => LK.db.cities.filter(c => norm(c.name).startsWith(norm(t)) || (c.zips || []).some(z => z.startsWith(t)));
const remote = async t => {
  if (t.length < 2) return [];
  try {
    const r = await fetch('https://geo.api.gouv.fr/communes?' + (/^\d{5}$/.test(t) ? 'codePostal=' : 'nom=') + encodeURIComponent(t) + '&fields=nom,code,codesPostaux,centre&boost=population&limit=6');
    return r.ok ? (await r.json()).filter(c => c.centre).map(c => ({ name: c.nom, insee: c.code, zips: c.codesPostaux || [], lat: c.centre.coordinates[1], lng: c.centre.coordinates[0] })) : [];
  } catch (e) { return []; }
};
function enhance(field) {
  field.dataset.ac = 1;
  const sel = field.tagName === 'SELECT' && field, input = sel ? D.createElement('input') : field;
  const blank = () => [...sel.options].some(o => !o.value);
  if (sel) {
    input.type = 'text'; input.placeholder = blank() ? 'Écrivez une ville' : 'Votre ville'; input.setAttribute('aria-label', 'Ville');
    input.required = sel.required; sel.required = false; sel.hidden = true; sel.after(input);
    sel.acShow = () => { const t = sel.value ? sel.selectedOptions[0].text : ''; if (D.activeElement !== input && input.value !== t) input.value = t; };
    sel.acShow(); sel.addEventListener('change', sel.acShow);
  }
  input.autocomplete = 'off';
  const box = D.createElement('div'); box.className = 'sugg'; box.hidden = true; (input.closest('label') || input).after(box);
  let list = [], n = 0;
  const pick = c => {
    n++; input.value = c.name; box.hidden = true;
    if (!sel) return;
    const id = c.id || LK.geo.adopt(c);
    if (![...sel.options].some(o => o.value === id)) sel.add(new Option(c.name, id));
    sel.value = id; sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const show = () => {
    box.replaceChildren(...list.map(c => { const b = D.createElement('button'); b.type = 'button'; b.textContent = c.name + (c.zips && c.zips[0] ? ' (' + c.zips[0] + ')' : ''); b.onclick = () => pick(c); return b; }));
    box.hidden = !list.length;
  };
  input.addEventListener('input', async () => {
    const t = input.value.trim(), me = ++n;
    if (sel) { const x = known(t).find(c => norm(c.name) === norm(t)); if (t && x && [...sel.options].some(o => o.value === x.id)) sel.value = x.id; else if (blank()) sel.value = ''; }
    list = t ? known(t).slice(0, 6) : []; show();
    const more = await remote(t); if (me !== n) return;
    list = list.concat(more.filter(m => !list.some(c => norm(c.name) === norm(m.name)))).slice(0, 6); show();
  });
  box.addEventListener('mousedown', e => e.preventDefault());
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !box.hidden) { e.preventDefault(); pick(list[0]); } });
  input.addEventListener('focusout', e => {
    if (box.contains(e.relatedTarget)) return;
    if (sel && !box.hidden && list[0] && input.value.trim()) pick(list[0]); else if (sel) setTimeout(sel.acShow);
    box.hidden = true;
  });
}
const scan = () => D.querySelectorAll('select[name=city],input[name=city]:not([type=hidden])').forEach(f => f.dataset.ac ? f.acShow && f.acShow() : enhance(f));
new MutationObserver(scan).observe(D.body, { childList: true, subtree: true }); scan();
})();
