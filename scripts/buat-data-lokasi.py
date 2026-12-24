"""Rebuild public/data from airportsdata (MIT) and geonamescache (GeoNames, CC BY 4.0).

pip install airportsdata geonamescache && python3 scripts/buat-data-lokasi.py
"""
import json
import unicodedata
from collections import defaultdict
from pathlib import Path

import airportsdata
import geonamescache

OUT = Path(__file__).parent.parent / 'public/data'
# Zones too new for older browsers, mapped to an equivalent they know.
ZONA_LAMA = {
    'Europe/Kyiv': 'Europe/Kiev',
    'America/Ciudad_Juarez': 'America/Denver',
    'America/Coyhaique': 'America/Punta_Arenas',
}
# Indonesian and older spellings people still type: alias -> (GeoNames name, country).
ALIAS = {
    'Singapura': ('Singapore', 'SG'), 'Mekkah': ('Makkah', 'SA'), 'Mecca': ('Makkah', 'SA'), 'Medina': ('Madinah', 'SA'),
    'Kairo': ('Cairo', 'EG'), 'Moskwa': ('Moscow', 'RU'), 'Roma': ('Rome', 'IT'), 'Wina': ('Vienna', 'AT'),
    'Praha': ('Prague', 'CZ'), 'Kopenhagen': ('Copenhagen', 'DK'), 'Yerusalem': ('Jerusalem', 'IL'),
    'Athena': ('Athens', 'GR'), 'Lisabon': ('Lisbon', 'PT'), 'Jenewa': ('Geneva', 'CH'), 'Brussel': ('Brussels', 'BE'),
    'Damaskus': ('Damascus', 'SY'), 'Bagdad': ('Baghdad', 'IQ'), 'Teheran': ('Tehran', 'IR'), 'Kiev': ('Kyiv', 'UA'),
    'Saigon': ('Ho Chi Minh City', 'VN'), 'Bombay': ('Mumbai', 'IN'), 'Peking': ('Beijing', 'CN'),
    'Hongkong': ('Hong Kong', 'HK'), 'Makau': ('Macau', 'MO'), 'Jogja': ('Yogyakarta', 'ID'), 'Solo': ('Surakarta', 'ID'),
}


def huruf(nama):
    """First a-z letter once accents are dropped. Must match hurufAwal() in lokasi.js."""
    polos = unicodedata.normalize('NFD', nama.lower().translate(str.maketrans('øłđıæœðəħ', 'oldiaodeh')))
    return next((c for c in polos if 'a' <= c <= 'z'), '_')


def tulis(path, baris, **lain):
    zona = sorted({z for *_, z in baris})
    no = {z: i for i, z in enumerate(zona)}
    isi = ['|'.join([*kolom, str(no[z])]) for *kolom, z in baris]
    assert all(b.count('|') == len(baris[0]) - 1 for b in isi)
    path.write_text(json.dumps({'zona': zona, **lain, 'isi': isi}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def main():
    (OUT / 'kota').mkdir(parents=True, exist_ok=True)
    zona = lambda z: ZONA_LAMA.get(z, z)
    tulis(OUT / 'bandara.json', [
        (kode, b['name'], b['city'], b['country'], zona(b['tz']))
        for kode, b in sorted(airportsdata.load('IATA').items())
    ])

    kota = sorted(geonamescache.GeonamesCache(min_city_population=500).get_cities().values(), key=lambda k: -k['population'])
    alias = defaultdict(list)
    for a, asli in ALIAS.items():
        alias[asli].append(a)
    # Same name, country and zone always show the same time, so keep one.
    pecahan = defaultdict(dict)
    for k in kota:
        for nama in [k['name'], *alias.pop((k['name'], k['countrycode']), [])]:
            kunci = (nama, k['countrycode'], zona(k['timezone']))
            pecahan[huruf(nama)].setdefault(kunci, k['population'])
    assert not alias, alias
    for h, baris in pecahan.items():
        # Rows run from largest to smallest; `besar` counts those with 100,000 people or more.
        tulis(OUT / f'kota/{h}.json', list(baris), besar=sum(p >= 100_000 for p in baris.values()))


main()
