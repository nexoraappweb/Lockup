#!/usr/bin/env python3
"""Régénère les pages HTML de LOKUP à partir de assets/js/data.js.

Usage :  python3 outils/generer.py [https://adresse-du-site/]
Avec l'adresse du site, le script écrit aussi sitemap.xml, robots.txt et les liens canoniques.
Le CSS, les scripts, les polices et les images doivent être rangés dans assets/.
Le script se termine par une vérification : il s'arrête avec une erreur si un fichier cité est introuvable.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Futur nom de domaine : à écrire dans outils/domaine.txt (ex. https://votre-domaine), laissé vide tant qu'il n'existe pas.
CONF = ROOT / 'outils/domaine.txt'
DOMAINE = sys.argv[1] if len(sys.argv) > 1 else (CONF.read_text(encoding='utf-8').strip() if CONF.exists() else '')
BASE = (DOMAINE.rstrip('/') + '/') if DOMAINE else ''
if not (ROOT / 'assets/js/data.js').is_file():
    sys.exit('ERREUR : assets/js/data.js introuvable. Les dossiers css/, js/, brand/ et fonts/ doivent être rangés dans assets/.')
txt = (ROOT / 'assets/js/data.js').read_text(encoding='utf-8')
DB = json.loads(txt[txt.index('= ') + 2:].rstrip().rstrip(';'))
indexed = []


def esc(s):
    return html.escape(str(s), quote=True)


def page(path, key, title, desc, h1, attrs=None, extra=(), noindex=False, jsonld=None):
    custom = DB['settings'].get('seo', {}).get(key, {}) if key in ('home', 'discover', 'categories', 'cities', 'videos', 'about', 'partner', 'contact') else {}
    title, desc = custom.get('title') or title, custom.get('description') or desc
    root = '../' * (path.count('/') + 1) if path else ''
    data = ''.join(f' data-{k}="{esc(v)}"' for k, v in (attrs or {}).items())
    head = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
        '<meta name="theme-color" content="#0A0F2C">',
        f'<title>{esc(title)}</title>',
        f'<meta name="description" content="{esc(desc)}">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(desc)}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="fr_FR">',
    ]
    if noindex:
        head.append('<meta name="robots" content="noindex">')
    else:
        indexed.append(path)
        if BASE:
            head.append(f'<link rel="canonical" href="{esc(BASE + (path + "/" if path else ""))}">')
            head.append(f'<meta property="og:image" content="{esc(BASE)}assets/brand/og.jpg">')
    head.append(f'<link rel="icon" href="{root}assets/brand/icon-64.png" type="image/png">')
    head.append(f'<link rel="apple-touch-icon" href="{root}assets/brand/icon-180.png">')
    head.append(f'<link rel="stylesheet" href="{root}assets/css/app.css">')
    head.append("<script>addEventListener('pagereveal',function(e){var v=e.viewTransition;if(v){v.ready.catch(function(){});v.finished.catch(function(){})}})</script>")
    if BASE and not noindex and not jsonld:  # données structurées, seulement avec un vrai domaine
        jsonld = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': n, 'name': t, 'item': u} for n, (t, u) in enumerate((('Accueil', BASE), (h1, BASE + path + '/')), 1)]} if path else {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'LOKUP', 'url': BASE}
    if jsonld:
        head.append('<script type="application/ld+json">' + json.dumps(jsonld, ensure_ascii=False).replace('<', '\\u003c') + '</script>')
    nav = ' · '.join(f'<a href="{root}{p}/">{t}</a>' for p, t in (('decouvrir', 'Découvrir'), ('categories', 'Catégories'), ('videos', 'Vidéos'), ('partenaire', 'Devenir partenaire'), ('contact', 'Contact')))
    scripts = ''.join(f'<script src="{root}assets/js/{s}.js"></script>\n' for s in ('data', 'core', 'public', *(('geo', 'find') if key in ('home', 'find', 'categories', 'category', 'pro', 'admin') else ()), *extra))
    out = f'''<!doctype html>
<html lang="fr">
<head>
{chr(10).join(head)}
</head>
<body data-page="{key}" data-root="{root}"{data}>
<div id="app"><main style="max-width:680px;margin:auto;padding:32px 20px"><h1>{esc(h1)}</h1><p>{esc(desc)}</p><p>{nav}</p><noscript><p>LOKUP a besoin de JavaScript pour s'afficher complètement.</p></noscript></main></div>
{scripts}</body>
</html>
'''
    target = ROOT / path / 'index.html' if path else ROOT / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(out, encoding='utf-8')


seo = DB['settings'].get('seo', {})
site = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'LOKUP', 'inLanguage': 'fr-FR', 'description': DB['settings']['footer']}
if BASE:
    site['url'] = BASE
page('', 'home', 'LOKUP — Les commerces près de chez vous', 'Restaurants, boutiques, artisans et services : horaires, photos, vidéos et contacts au même endroit.', 'Les commerces près de chez vous, au même endroit', jsonld=site)
page('decouvrir', 'discover', 'Découvrir les commerces — LOKUP', 'Cherchez un commerce par nom, ville, code postal, catégorie ou besoin.', 'Découvrir les commerces')
page('retrouver', 'find', 'Retrouver un commerce — LOKUP', 'Décrivez ce dont vous vous souvenez pour retrouver un commerce ou un professionnel.', 'Retrouver un commerce')
page('categories', 'categories', 'Catégories de commerces — LOKUP', 'Restaurants, boulangeries, coiffeurs, garages et plus : parcourez les catégories.', 'Catégories')
page('villes', 'cities', 'Commerces par ville — LOKUP', 'Explorez les commerces ville par ville.', 'Villes')
page('videos', 'videos', 'Les commerces en vidéo — LOKUP', 'Plats, ambiances, visites et nouveautés des commerces locaux.', 'Vidéos des commerces')
page('a-propos', 'about', 'À propos — LOKUP', 'LOKUP, plateforme française de découverte des commerces locaux.', 'À propos de LOKUP')
page('partenaire', 'partner', 'Référencer mon commerce — LOKUP', 'Une fiche professionnelle avec photos, vidéos et offres. Formules Starter, Business et Premium.', 'Devenir partenaire LOKUP')
page('contact', 'contact', 'Contact — LOKUP', 'Contactez l’équipe LOKUP.', 'Contact')
page('comment-nous-classons', 'ranking', 'Comment nous classons — LOKUP', 'Les critères de classement des commerces et les emplacements sponsorisés.', 'Comment nous classons')
for slug, doc, title in (('mentions-legales', 'mentions', 'Mentions légales'), ('confidentialite', 'confidentialite', 'Confidentialité'), ('cgu', 'cgu', 'Conditions générales'), ('cgv-pro', 'cgv', 'Conditions professionnelles')):
    page(slug, 'legal', f'{title} — LOKUP', f'{title} de LOKUP.', title, {'doc': doc}, noindex=True)
for c in DB['categories']:
    page(f"categories/{c['id']}", 'category', f"{c['name']} — LOKUP", f"{c['name']} : horaires, photos et contacts des commerces.", c['name'], {'cat': c['id']})
for c in DB['cities']:
    local = [s for s in DB['shops'] if s['city'] == c['id']]
    page(f"villes/{c['id']}", 'city', f"Commerces à {c['name']} — LOKUP", f"Restaurants, boutiques et services à {c['name']}.", f"Commerces à {c['name']}", {'city': c['id']}, noindex=all(s['demo'] for s in local))
for s in DB['shops']:
    ld = None
    if not s['demo']:
        ld = {'@context': 'https://schema.org', '@type': 'LocalBusiness', 'name': s['name'], 'telephone': s['phone'],
              'address': {'@type': 'PostalAddress', 'streetAddress': s['address'], 'postalCode': s['zip'], 'addressLocality': next(c['name'] for c in DB['cities'] if c['id'] == s['city']), 'addressCountry': 'FR'},
              'geo': {'@type': 'GeoCoordinates', 'latitude': s['lat'], 'longitude': s['lng']}}
    title = f"{s['name']} (démonstration) — LOKUP" if s['demo'] else f"{s['name']} — LOKUP"
    page(s['path'], 'shop', title, s['short'], s['name'], {'shop': s['id']}, noindex=s['demo'], jsonld=ld)
page('commerce', 'shop', 'Fiche commerce — LOKUP', 'Fiche d’un commerce sur LOKUP.', 'Fiche commerce', noindex=True)
page('connexion', 'login', 'Connexion — LOKUP', 'Accédez à votre espace LOKUP.', 'Connexion', noindex=True)
page('inscription', 'signup', 'Inscription — LOKUP', 'Créez votre compte client LOKUP.', 'Inscription', noindex=True)
SOON = """/* Provisoire */
(function () { const LK = window.LK; const main = LK.shell();
main.innerHTML = String(LK.html`<section class="sec"><div class="wrap"><div class="empty">${LK.icon('tool')}<h1 style="font-size:1.6rem">Cet espace arrive dans la prochaine version</h1><a class="btn primary" href="${LK.url()}">Retour à l’accueil</a></div></div></section>`); })();
"""
for key, title in (('client', 'Mon espace'), ('pro', 'Espace commerçant'), ('admin', 'Administration')):
    js = ROOT / f'assets/js/{key}.js'
    if not js.exists():
        js.write_text(SOON, encoding='utf-8')
    page(key, key, f'{title} — LOKUP', f'{title} LOKUP.', title, extra=(key,), noindex=True)

(ROOT / '404.html').write_text('''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page introuvable — LOKUP</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#0A0F2C;color:#F4F6FF;font:16px/1.6 system-ui,sans-serif;padding:24px}a{display:inline-block;margin-top:14px;padding:12px 22px;border-radius:999px;background:linear-gradient(110deg,#6D3AE8,#2557E8);color:#fff;text-decoration:none;font-weight:600}</style></head>
<body><main><h1>Cette adresse n'existe pas</h1><p>La page a peut-être été déplacée.</p><a id="home" href="/">Retour à l'accueil</a></main>
<script>var p=location.pathname.split('/');if(/github\\.io$/.test(location.hostname)&&p[1])document.getElementById('home').href='/'+p[1]+'/';</script></body></html>
''', encoding='utf-8')
robots = 'User-agent: *\nAllow: /\n'
if BASE:
    urls = ''.join(f'<url><loc>{esc(BASE + (p + "/" if p else ""))}</loc></url>\n' for p in indexed)
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n', encoding='utf-8')
    robots += f'Sitemap: {BASE}sitemap.xml\n'
(ROOT / 'robots.txt').write_text(robots, encoding='utf-8')
(ROOT / '.nojekyll').write_text('', encoding='utf-8')
# Référentiel des communes : « null » tant que outils/communes.py n'a pas été lancé (le site interroge alors geo.api.gouv.fr).
communes = ROOT / 'assets/geo/communes.json'
if not communes.exists():
    communes.parent.mkdir(parents=True, exist_ok=True)
    communes.write_text('null', encoding='utf-8')


def verifier():
    """Liste les fichiers cités par les pages, le CSS ou core.js et absents du dossier (casse comprise sur GitHub Pages)."""
    absents = set()
    for f in ROOT.rglob('*.html'):
        for ref in re.findall(r'<(?:link|script|a|img)\b[^>]*?\s(?:href|src)="([^"?#]+)', f.read_text(encoding='utf-8')):
            if re.match(r'[a-z]+:|/', ref):
                continue
            cible = f.parent / ref
            if not (cible / 'index.html' if ref.endswith('/') else cible).is_file():
                absents.add(f'{f.relative_to(ROOT).as_posix()} : {ref}')
    css = ROOT / 'assets/css/app.css'
    if not css.is_file():
        absents.add('assets/css/app.css')
    else:
        for ref in re.findall(r'url\([\'"]?(\.\./[^)\'"?#]+)', css.read_text(encoding='utf-8')):
            if not (css.parent / ref).is_file():
                absents.add(f'assets/css/app.css : {ref}')
    for n in ('supabase', 'sync', 'online'):  # chargés par core.js, donc invisibles dans le HTML
        if not (ROOT / f'assets/js/{n}.js').is_file():
            absents.add(f'assets/js/{n}.js')
    return sorted(absents)


absents = verifier()
if absents:
    sys.exit(f'ERREUR : {len(absents)} fichier(s) introuvable(s), ne publiez pas en l’état :\n  ' + '\n  '.join(absents[:20]))
print(f'Pages générées et chemins vérifiés. Indexables : {len(indexed)}')
