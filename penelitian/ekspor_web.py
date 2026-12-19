"""Siapkan data dan model untuk website (folder aset/).

aset/model.json  TF-IDF (n-gram kata 1-2 dan karakter 3-5) + Logistic Regression untuk sentimen dan aspek,
                 dilatih ulang pada seluruh judul berlabel setelah evaluasi selesai; inferensi di browser oleh js/model.js.
aset/situs.json  judul berlabel, ringkasan bulanan dan per aspek, indeks mingguan, hasil eksperimen,
                 dan jumlah data per tahap pipeline.

    python penelitian/ekspor_web.py
"""
import json
import warnings
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from eksperimen import ASPEK, SENT, tfidf_logreg  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ASET = ROOT / 'aset'


def vectorizer_json(v):
    vocab = sorted(v.vocabulary_, key=v.vocabulary_.get)
    return {'analyzer': v.analyzer, 'ngram': list(v.ngram_range), 'terms': vocab, 'idf': [round(float(x), 5) for x in v.idf_]}


def model_json(d):
    texts = d['judul'].tolist()
    ps = tfidf_logreg().fit(texts, d['sentimen'])
    pa = tfidf_logreg().fit(texts, d['aspek'])
    vs, va = ps.steps[0][1].transformer_list, pa.steps[0][1].transformer_list
    for (_, a), (_, b) in zip(vs, va):
        assert a.vocabulary_ == b.vocabulary_, 'kosakata dua model harus sama'
    out = {'catatan': 'Dilatih pada semua judul berlabel. Fitur = gabungan vektor kata lalu vektor karakter, masing-masing dinormalkan L2.',
           'vektor': [vectorizer_json(v) for _, v in vs], 'tugas': {}}
    for name, p in [('sentimen', ps), ('aspek', pa)]:
        clf = p.steps[1][1]
        out['tugas'][name] = {'kelas': clf.classes_.tolist(), 'bias': [round(float(x), 5) for x in clf.intercept_],
                              'bobot': [[round(float(x), 4) for x in row] for row in clf.coef_]}
    # Sampel untuk memverifikasi bahwa inferensi versi browser identik dengan versi Python
    sample = d.sample(40, random_state=1)['judul'].tolist()
    out['uji'] = [{'judul': t, 'sentimen': s, 'aspek': a, 'p_sentimen': [round(float(x), 4) for x in pp]}
                  for t, s, a, pp in zip(sample, ps.predict(sample), pa.predict(sample), ps.predict_proba(sample))]
    return out


def alur_data(d, s):
    """Jumlah data di setiap tahap pipeline, untuk diagram alur di halaman Metode dan slide."""
    import bersihkan
    mentah = pd.read_csv(ROOT / 'data' / 'berita_mentah.csv')
    judul = mentah['judul'].map(bersihkan.rapikan)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", UserWarning)  # pola regex memakai grup, hanya dipakai untuk menyaring
        relevan = judul[judul.str.contains(bersihkan.RELEVAN)]
    bersih = pd.read_csv(ROOT / 'data' / 'berita.csv')
    saham = pd.read_csv(ROOT / 'data' / 'saham_ammn.csv')
    ihsg = pd.read_csv(ROOT / 'data' / 'ihsg.csv')
    bagian = d.groupby('bagian').agg(judul=('id', 'size'), peristiwa=('kelompok', 'nunique'))
    return {
        'mentah': int(len(mentah)), 'kueri': mentah['kueri'].value_counts().to_dict(),
        'tidak_relevan': int(len(mentah) - len(relevan)),
        'terlalu_pendek': int(len(relevan) - (relevan.str.split().str.len() >= 4).sum()),
        'bersih': int(len(bersih)), 'bersih_peristiwa': int(bersih['kelompok'].nunique()),
        'dibuang_anotasi': int(len(bersih) - len(d)),
        'berlabel': int(len(d)), 'berlabel_peristiwa': int(d['kelompok'].nunique()),
        'latih': int(bagian.loc['latih', 'judul']), 'latih_peristiwa': int(bagian.loc['latih', 'peristiwa']),
        'uji': int(bagian.loc['uji', 'judul']), 'uji_peristiwa': int(bagian.loc['uji', 'peristiwa']),
        'jam_terbit': int(s['judul_ada_jam_terbit']), 'hari_bursa': int(len(saham)),
        'saham_dari': str(saham.iloc[0, 0])[:10], 'saham_sampai': str(saham.iloc[-1, 0])[:10],
        'ihsg_hari': int(len(ihsg)), 'judul_hari_bursa': int(s['judul_dipakai']),
    }


def main():
    ASET.mkdir(exist_ok=True)
    d = pd.read_csv(ROOT / 'data' / 'berita_label.csv')
    (ASET / 'model.json').write_text(json.dumps(model_json(d), ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    h = json.loads((ROOT / 'hasil' / 'hasil_eksperimen.json').read_text(encoding='utf-8'))
    s = json.loads((ROOT / 'hasil' / 'hasil_saham.json').read_text(encoding='utf-8'))
    harian = pd.read_csv(ROOT / 'hasil' / 'indeks_harian.csv', parse_dates=['tanggal']).set_index('tanggal')
    w = pd.DataFrame({
        'close': harian['close'].resample('W-FRI').last(),
        'return': harian['return_pct'].resample('W-FRI').apply(lambda r: (np.prod(1 + r.dropna() / 100) - 1) * 100),
        'n': harian['n_label_semua'].resample('W-FRI').sum(),
        'n_non_pasar': harian['n_label_non_pasar'].resample('W-FRI').sum(),
    })
    # Skor mingguan = rata-rata skor semua judul minggu itu (bukan rata-rata skor harian)
    for col, nn in [('skor_label_semua', 'n_label_semua'), ('skor_label_non_pasar', 'n_label_non_pasar')]:
        tot = (harian[col].fillna(0) * harian[nn]).resample('W-FRI').sum()
        w[col.replace('skor_label_', 'skor_')] = (tot / harian[nn].resample('W-FRI').sum()).where(lambda x: x.notna())
    w = w.dropna(subset=['close'])
    mingguan = [{'minggu': i.date().isoformat(), **{k: (None if pd.isna(v) else round(float(v), 3)) for k, v in r.items()}} for i, r in w.iterrows()]

    d['bulan'] = d['tanggal'].str.slice(0, 7)
    bulanan = d.pivot_table(index='bulan', columns='sentimen', values='id', aggfunc='count', fill_value=0).reindex(columns=SENT, fill_value=0)
    aspek = d.pivot_table(index='aspek', columns='sentimen', values='id', aggfunc='count', fill_value=0).reindex(index=ASPEK, columns=SENT, fill_value=0)
    situs = {
        'ringkasan': {'judul': len(d), 'peristiwa': int(d['kelompok'].nunique()), 'media': int(d['media'].nunique()),
                      'dari': d['tanggal'].min(), 'sampai': d['tanggal'].max(), 'sentimen': d['sentimen'].value_counts().to_dict(),
                      'media_teratas': d['media'].value_counts().head(10).to_dict(),
                      'sumber_label': d['sumber_label'].value_counts().to_dict()},
        'bulanan': [{'bulan': b, **{k: int(v) for k, v in r.items()}} for b, r in bulanan.iterrows()],
        'aspek': [{'aspek': a, **{k: int(v) for k, v in r.items()}} for a, r in aspek.iterrows()],
        'mingguan': mingguan,
        'eksperimen': h,
        'saham': s,
        'alur': alur_data(d, s),
        'berita': d[['id', 'tanggal', 'media', 'judul', 'url', 'sentimen', 'aspek', 'bagian']].to_dict('records'),
    }
    (ASET / 'situs.json').write_text(json.dumps(situs, ensure_ascii=False, separators=(',', ':'), default=str), encoding='utf-8')
    for f in ['model.json', 'situs.json']:
        print(f, round((ASET / f).stat().st_size / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
