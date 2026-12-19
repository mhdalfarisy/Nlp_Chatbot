"""Ambil harga penutupan harian saham AMMN.JK dan IHSG (^JKSE) dari Yahoo Finance.

Keluaran: data/saham_ammn.csv dan data/ihsg.csv (tanggal, close, volume, return harian dalam persen).
IHSG dipakai sebagai faktor pasar untuk menghitung return abnormal AMMN (model pasar).

    python penelitian/kumpul_saham.py
"""
import csv
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
URL = 'https://query1.finance.yahoo.com/v8/finance/chart/{}?range=10y&interval=1d'
SAHAM = [('AMMN.JK', ROOT / 'data' / 'saham_ammn.csv'), ('^JKSE', ROOT / 'data' / 'ihsg.csv')]


def ambil(kode, out):
    r = requests.get(URL.format(kode), timeout=30, headers={'User-Agent': 'Mozilla/5.0'})
    r.raise_for_status()
    res = r.json()['chart']['result'][0]
    quote = res['indicators']['quote'][0]
    tz = timezone.utc
    rows, prev = [], None
    for ts, close, vol in zip(res['timestamp'], quote['close'], quote['volume']):
        if close is None:
            continue
        # Bursa Jakarta tutup pukul 16.00 WIB; tanggal UTC dari Yahoo sudah sama dengan tanggal bursa.
        day = datetime.fromtimestamp(ts + 7 * 3600, tz).date().isoformat()
        ret = '' if prev is None else round((close / prev - 1) * 100, 4)
        rows.append({'tanggal': day, 'close': round(close, 2), 'volume': vol or 0, 'return_pct': ret})
        prev = close
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f'{kode}: {len(rows)} hari bursa, {rows[0]["tanggal"]} s.d. {rows[-1]["tanggal"]} -> {out}')


def main():
    for kode, out in SAHAM:
        ambil(kode, out)


if __name__ == '__main__':
    main()
