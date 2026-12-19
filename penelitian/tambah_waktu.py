"""Tambahkan jam terbit (WIB) ke data berita, dicocokkan lewat URL, tanpa mengubah id dan label.

Google News memberi pubDate dalam GMT. Jam terbit dipakai untuk menentukan hari bursa yang terkena berita:
berita setelah bursa tutup (16.00 WIB) dihitung ke hari bursa berikutnya.

Keluaran: kolom `waktu_wib` di data/berita.csv dan data/berita_label.csv

    python penelitian/tambah_waktu.py
"""
import time
from datetime import timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

import pandas as pd

from kumpul_berita import END, QUERIES, START, fetch, months

ROOT = Path(__file__).resolve().parent.parent
WIB = timezone(timedelta(hours=7))


def main():
    waktu = {}
    for after, before in months(START, END):
        for query in QUERIES:
            for item in fetch(query, after, before):
                url = item.findtext('link', '')
                waktu.setdefault(url, parsedate_to_datetime(item.findtext('pubDate')).astimezone(WIB).isoformat())
            time.sleep(1)
        print(f'{after:%Y-%m}: {len(waktu)} url', flush=True)
    for name in ['berita.csv', 'berita_label.csv']:
        f = ROOT / 'data' / name
        d = pd.read_csv(f)
        d['waktu_wib'] = d['url'].map(waktu) if 'url' in d else pd.read_csv(ROOT / 'data' / 'berita.csv').set_index('id').loc[d['id'], 'url'].map(waktu).values
        print(f'{name}: {d["waktu_wib"].notna().sum()} dari {len(d)} judul dapat jam terbit')
        d.to_csv(f, index=False, encoding='utf-8')


if __name__ == '__main__':
    main()
