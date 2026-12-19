"""Bersihkan judul mentah: buang yang tidak membahas AMMAN, rapikan judul, tandai berita kembar.

Masukan: data/berita_mentah.csv    Keluaran: data/berita.csv

Berita kembar (satu peristiwa ditulis beberapa media dengan judul mirip) diberi nomor `kelompok` yang sama.
Kelompok ini dipakai saat membagi data latih dan uji, supaya judul kembar tidak bocor ke dua sisi.

    python penelitian/bersihkan.py
"""
import re
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parent.parent

# Judul harus menyebut perusahaan, kodenya, anak usahanya, atau tambang dan proyeknya.
RELEVAN = re.compile(r'\bamman\b|\bammn\b|\bamnt\b|batu hijau|blok elang|\belang\b.*(tambang|tembaga|proyek)|smelter.*sumbawa|sumbawa barat.*smelter', re.I)
KEMBAR = 0.6  # kemiripan TF-IDF karakter untuk dianggap peristiwa yang sama (dicek manual pada contoh)


def rapikan(judul):
    judul = re.sub(r'\s+-\s+[\w.]+\.(com|id|co\.id)\s*$', '', judul)  # sisa nama media, mis. "- kumparan.com"
    return re.sub(r'\s+', ' ', judul).strip()


def main():
    d = pd.read_csv(ROOT / 'data' / 'berita_mentah.csv')
    d['judul'] = d['judul'].map(rapikan)
    d = d[d['judul'].str.contains(RELEVAN) & (d['judul'].str.split().str.len() >= 4)]
    d = d.drop_duplicates('judul').sort_values('tanggal').reset_index(drop=True)

    # Kelompokkan judul kembar dalam jendela 7 hari.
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
