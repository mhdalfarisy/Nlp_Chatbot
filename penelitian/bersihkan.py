"""Pra-pemrosesan judul: penyaringan relevansi, normalisasi, dan pengelompokan near-duplicate.

Masukan: data/berita_mentah.csv    Keluaran: data/berita.csv

Judul near-duplicate (satu peristiwa yang diberitakan beberapa media) diberi nomor `kelompok` yang sama.
Nomor kelompok dipakai pada group split agar judul dari satu peristiwa tidak masuk ke data latih
dan data uji sekaligus (mencegah data leakage).

    python penelitian/bersihkan.py
"""
import re
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parent.parent

# Judul relevan jika menyebut nama perusahaan, kode saham, anak usaha, atau tambang dan proyeknya.
RELEVAN = re.compile(r'\bamman\b|\bammn\b|\bamnt\b|batu hijau|blok elang|\belang\b.*(tambang|tembaga|proyek)|smelter.*sumbawa|sumbawa barat.*smelter', re.I)
KEMBAR = 0.6  # ambang kemiripan kosinus TF-IDF karakter untuk satu peristiwa (divalidasi manual pada sampel)


def rapikan(judul):
    judul = re.sub(r'\s+-\s+[\w.]+\.(com|id|co\.id)\s*$', '', judul)  # sufiks nama media, mis. "- kumparan.com"
    return re.sub(r'\s+', ' ', judul).strip()


def main():
    d = pd.read_csv(ROOT / 'data' / 'berita_mentah.csv')
    d['judul'] = d['judul'].map(rapikan)
    d = d[d['judul'].str.contains(RELEVAN) & (d['judul'].str.split().str.len() >= 4)]
    d = d.drop_duplicates('judul').sort_values('tanggal').reset_index(drop=True)

    # Pengelompokan near-duplicate dalam jendela 7 hari (union-find).
    vec = TfidfVectorizer(analyzer='char_wb', ngram_range=(3, 5), sublinear_tf=True).fit_transform(d['judul'].str.lower())
    sim = cosine_similarity(vec)
    tanggal = pd.to_datetime(d['tanggal']).values
    kelompok = list(range(len(d)))

    def akar(i):
        while kelompok[i] != i:
            kelompok[i] = kelompok[kelompok[i]]
            i = kelompok[i]
        return i
    for i in range(len(d)):
        for j in range(i + 1, len(d)):
            if (tanggal[j] - tanggal[i]).astype('timedelta64[D]').astype(int) > 7:
                break
            if sim[i, j] >= KEMBAR:
                kelompok[akar(j)] = akar(i)
    d['kelompok'] = [akar(i) for i in range(len(d))]
    d.insert(0, 'id', range(1, len(d) + 1))
    d.to_csv(ROOT / 'data' / 'berita.csv', index=False, encoding='utf-8')
    print(f'{len(d)} judul relevan, {d["kelompok"].nunique()} peristiwa unik')
    besar = d.groupby('kelompok').filter(lambda g: len(g) > 1).groupby('kelompok')['judul'].apply(list)
    for g in besar.head(8):
        print(' |', ' || '.join(g[:3]))


if __name__ == '__main__':
    main()
