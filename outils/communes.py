#!/usr/bin/env python3
"""Télécharge le référentiel officiel des communes dans assets/geo/communes.json (à relancer une fois par an)."""
import json, pathlib, urllib.request
get = lambda q: json.load(urllib.request.urlopen('https://geo.api.gouv.fr/' + q, timeout=120))
reg = {r['code']: r['nom'] for r in get('regions')}
d = {x['code']: [x['nom'], reg.get(x['codeRegion'], '')] for x in get('departements?fields=nom,code,codeRegion')}
c = [[x['nom'], x['code'], x.get('codesPostaux', []), round(x['centre']['coordinates'][1], 4), round(x['centre']['coordinates'][0], 4), x.get('codeDepartement', ''), x.get('population', 0)]
     for x in get('communes?fields=nom,code,codesPostaux,centre,codeDepartement,population') if x.get('centre')]
out = pathlib.Path(__file__).resolve().parent.parent / 'assets/geo'
out.mkdir(exist_ok=True)
(out / 'communes.json').write_text(json.dumps({'d': d, 'c': c}, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print(len(c), 'communes')
