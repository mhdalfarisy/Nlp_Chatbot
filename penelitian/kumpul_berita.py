"""Kumpulkan judul berita tentang PT Amman Mineral dari Google News RSS, per bulan.

Google News hanya mengembalikan sekitar 100 hasil per pencarian, jadi pencarian dipecah per bulan
dengan operator after: dan before:. Hasilnya: data/berita_mentah.csv

    python penelitian/kumpul_berita.py
"""
import csv
import re
import time
import xml.etree.ElementTree as ET
from datetime import date
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import quote

import requests

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'berita_mentah.csv'

QUERIES = ['"Amman Mineral"', 'AMMN saham', '"smelter Amman"', 'Amman "Batu Hijau"']
START = date(2023, 1, 1)
END = date(2026, 12, 31)


def months(start, end):
    y, m = start.year, start.month
    while date(y, m, 1) <= end:
        ny, nm = (y + 1, 1) if m == 12 else (y, m + 1)
        yield date(y, m, 1), date(ny, nm, 1)
        y, m = ny, nm


def fetch(query, after, before):
    q = quote(f'{query} after:{after.isoformat()} before:{before.isoformat()}')
    url = f'https://news.google.com/rss/search?q={q}&hl=id&gl=ID&ceid=ID:id'
    for attempt in range(5):
        try:
            r = requests.get(url, timeout=30, headers={'User-Agent': 'Mozilla/5.0 (penelitian NLP)'})
            if r.status_code == 200:
                return ET.fromstring(r.content).iter('item')
        except requests.RequestException as e:
            print(f'  koneksi gagal ({e.__class__.__name__}), coba lagi', flush=True)
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(f'Gagal mengambil {url}')


def norm(title):
    return re.sub(r'[^a-z0-9]+', ' ', title.lower()).strip()


def main():
    rows, seen = [], set()
    for after, before in months(START, END):
        n = 0
        for query in QUERIES:
            for item in fetch(query, after, before):
                full = item.findtext('title', '')
                source = item.findtext('source', '')
                # Judul Google News berakhiran " - Nama Media"
                title = full[: -len(source) - 3] if source and full.endswith(' - ' + source) else full
                key = norm(title)
                if not key or key in seen:
                    continue
                seen.add(key)
                published = parsedate_to_datetime(item.findtext('pubDate'))
                rows.append({'tanggal': published.date().isoformat(), 'judul': title.strip(), 'media': source,
                             'url': item.findtext('link', ''), 'kueri': query})
                n += 1
            time.sleep(1)
        print(f'{after:%Y-%m}: {n} judul baru (total {len(rows)})', flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    rows.sort(key=lambda r: r['tanggal'])
    with OUT.open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f'Tersimpan {len(rows)} judul di {OUT}')


if __name__ == '__main__':
    main()
