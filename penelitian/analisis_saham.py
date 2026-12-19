"""Eksperimen 3: hubungan indeks sentimen berita dengan return saham AMMN.

Indeks sentimen harian = (jumlah judul positif - jumlah judul negatif) / jumlah judul pada hari bursa t.
Judul yang terbit pada hari libur bursa dipetakan ke hari bursa berikutnya.

Sebagian besar judul aspek Keuangan & Saham melaporkan pergerakan harga yang sudah terjadi
(contoh: "Saham AMMN melonjak 5%"), sehingga korelasi pada hari yang sama berpotensi mencerminkan
kausalitas terbalik. Indeks dihitung untuk dua himpunan: seluruh judul dan judul non-pasar
(semua aspek selain Keuangan & Saham).

Uji robustness memakai return abnormal dari model pasar, AR_t = R_t - (alfa + beta * R_IHSG,t),
dengan alfa dan beta hasil regresi OLS return harian AMMN terhadap return IHSG selama periode pengamatan.

Uji statistik: korelasi Spearman indeks hari t dengan return t-1, t, t+1, dan rata-rata t+1..t+3;
uji kausalitas Granger mingguan dua arah; event study pada hari dengan berita non-pasar yang dominan
positif atau negatif (uji-t Welch).

Keluaran: hasil/hasil_saham.json, hasil/indeks_harian.csv

    python penelitian/analisis_saham.py
"""
import json
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats
from statsmodels.tsa.stattools import grangercausalitytests

warnings.filterwarnings('ignore')
ROOT = Path(__file__).resolve().parent.parent
HASIL = ROOT / 'hasil'
SKOR = {'positif': 1, 'netral': 0, 'negatif': -1}


TUTUP = 16  # bursa Jakarta tutup pukul 16.00 WIB


def ke_hari_bursa(berita, hari_bursa):
    """Hari bursa pertama yang dapat merespons berita.

    Dengan jam terbit: judul sebelum 16.00 WIB dipetakan ke hari itu (jika hari bursa), selebihnya ke hari bursa berikutnya.
    Tanpa jam terbit: dipetakan berdasarkan tanggal. Judul sebelum tanggal pencatatan saham (IPO) dikeluarkan.
    """
    tgl = pd.to_datetime(berita['tanggal'])
    if 'waktu_wib' in berita:
        w = pd.to_datetime(berita['waktu_wib'].str.slice(0, 19), errors='coerce')
        malam = w.dt.hour >= TUTUP
        tgl = w.dt.normalize().where(w.notna(), tgl) + pd.to_timedelta(malam.fillna(False).astype(int), unit='D')
    pos = np.searchsorted(hari_bursa.values, tgl.values)
    ok = (pos < len(hari_bursa)) & (tgl.values >= hari_bursa.values[0])
    out = pd.Series(pd.NaT, index=berita.index)
    out[ok] = hari_bursa.values[pos[ok]]
    return out


def indeks(berita, kolom, hari_bursa):
    b = berita.assign(hari=ke_hari_bursa(berita, hari_bursa), s=berita[kolom].map(SKOR)).dropna(subset=['hari'])
    g = b.groupby('hari').agg(n=('s', 'size'), skor=('s', 'mean'), pos=('s', lambda x: (x > 0).sum()), neg=('s', lambda x: (x < 0).sum()))
    return g


def korelasi(df, col, ret='return_pct'):
    out = {}
    for nama, geser in [('return_kemarin (t-1)', 1), ('return_hari_ini (t)', 0), ('return_besok (t+1)', -1)]:
        x = df[[col]].join(df[ret].shift(geser).rename('r')).dropna()
        rho, p = stats.spearmanr(x[col], x['r'])
        out[nama] = {'rho': round(float(rho), 3), 'p': round(float(p), 4), 'n': int(len(x))}
    fwd = df[ret].shift(-1).rolling(3).sum().shift(-2)
    x = df[[col]].join(fwd.rename('r')).dropna()
    rho, p = stats.spearmanr(x[col], x['r'])
    out['return_3_hari_berikutnya (t+1..t+3)'] = {'rho': round(float(rho), 3), 'p': round(float(p), 4), 'n': int(len(x))}
    return out


def granger(mingguan, a, b, lag=2):
    x = mingguan[[b, a]].dropna()
    res = grangercausalitytests(x, maxlag=lag, verbose=False)
    return {f'lag_{k}': round(float(v[0]['ssr_ftest'][1]), 4) for k, v in res.items()}


def main():
    saham = pd.read_csv(ROOT / 'data' / 'saham_ammn.csv', parse_dates=['tanggal']).set_index('tanggal')
    hari_bursa = pd.Series(saham.index)
    berita = pd.read_csv(HASIL / 'prediksi_cv.csv')
    label = pd.read_csv(ROOT / 'data' / 'berita_label.csv')
    if 'waktu_wib' in label:
        berita = berita.merge(label[['id', 'waktu_wib']], on='id', how='left')
    hasil = {'periode': [str(saham.index.min().date()), str(saham.index.max().date())], 'hari_bursa': len(saham),
             'judul_dipakai': int(ke_hari_bursa(berita, pd.Series(saham.index)).notna().sum()),
             'judul_ada_jam_terbit': int(berita['waktu_wib'].notna().sum()) if 'waktu_wib' in berita else 0}
    harian = saham[['close', 'return_pct']].copy()

    # Model pasar: return AMMN atas return IHSG
    ihsg = pd.read_csv(ROOT / 'data' / 'ihsg.csv', parse_dates=['tanggal']).set_index('tanggal')
    harian['ihsg_pct'] = ihsg['return_pct']
    x = harian[['ihsg_pct', 'return_pct']].dropna()
    reg = stats.linregress(x['ihsg_pct'], x['return_pct'])
    harian['ar_pct'] = harian['return_pct'] - (reg.intercept + reg.slope * harian['ihsg_pct'])
    hasil['model_pasar'] = {'alfa': round(float(reg.intercept), 4), 'beta': round(float(reg.slope), 3),
                            'r2': round(float(reg.rvalue ** 2), 3), 'p_beta': float(f'{reg.pvalue:.2e}'), 'hari': int(len(x))}

    for sumber, kolom in [('label', 'sentimen'), ('model', 'pred_sentimen')]:
        for cakupan, filt in [('semua', berita), ('non_pasar', berita[berita['aspek' if sumber == 'label' else 'pred_aspek'] != 'Keuangan & Saham'])]:
            g = indeks(filt, kolom, hari_bursa)
            key = f'{sumber}_{cakupan}'
            harian[f'skor_{key}'] = g['skor']
            harian[f'n_{key}'] = g['n'].reindex(harian.index).fillna(0).astype(int)
            hasil.setdefault('korelasi_harian', {})[key] = korelasi(harian, f'skor_{key}')
            hasil.setdefault('korelasi_harian_abnormal', {})[key] = korelasi(harian, f'skor_{key}', 'ar_pct')

    # Kesesuaian indeks dari prediksi model dengan indeks dari label
    for c in ['semua', 'non_pasar']:
        x = harian[[f'skor_label_{c}', f'skor_model_{c}']].dropna()
        hasil.setdefault('model_vs_label', {})[c] = {'pearson': round(float(x.corr().iloc[0, 1]), 3), 'hari': int(len(x))}

    # Agregasi mingguan: return mingguan terhadap skor rata-rata mingguan, uji Granger dua arah
    w = harian.resample('W-FRI').agg({'return_pct': lambda r: (np.prod(1 + r.dropna() / 100) - 1) * 100,
                                      'ar_pct': 'sum', 'skor_label_semua': 'mean', 'skor_label_non_pasar': 'mean'})
    w = w.fillna({'skor_label_semua': 0, 'skor_label_non_pasar': 0})
    hasil['granger_mingguan'] = {
        'sentimen_semua -> return': granger(w, 'skor_label_semua', 'return_pct'),
        'return -> sentimen_semua': granger(w, 'return_pct', 'skor_label_semua'),
        'sentimen_non_pasar -> return': granger(w, 'skor_label_non_pasar', 'return_pct'),
        'return -> sentimen_non_pasar': granger(w, 'return_pct', 'skor_label_non_pasar'),
        'minggu': int(len(w)),
    }
    hasil['granger_mingguan_abnormal'] = {
        'sentimen_semua -> return_abnormal': granger(w, 'skor_label_semua', 'ar_pct'),
        'return_abnormal -> sentimen_semua': granger(w, 'ar_pct', 'skor_label_semua'),
        'sentimen_non_pasar -> return_abnormal': granger(w, 'skor_label_non_pasar', 'ar_pct'),
        'return_abnormal -> sentimen_non_pasar': granger(w, 'ar_pct', 'skor_label_non_pasar'),
        'minggu': int(len(w)),
    }

    # Event study: hari bursa dengan berita non-pasar yang dominan positif atau negatif
    ev = harian.copy()
    ev['r_t'] = ev['return_pct']
    ev['r_t1'] = ev['return_pct'].shift(-1)
    ev['car_t1_t3'] = ev['return_pct'].shift(-1).rolling(3).sum().shift(-2)
    ev['ar_t'] = ev['ar_pct']
    ev['ar_t1'] = ev['ar_pct'].shift(-1)
    ev['car_ar_t1_t3'] = ev['ar_pct'].shift(-1).rolling(3).sum().shift(-2)
    KOL = ['r_t', 'r_t1', 'car_t1_t3', 'ar_t', 'ar_t1', 'car_ar_t1_t3']
    stud = {}
    for arah, cond in [('positif', ev['skor_label_non_pasar'] >= 0.5), ('negatif', ev['skor_label_non_pasar'] <= -0.5)]:
        sub = ev[cond]
        stud[arah] = {'hari': int(len(sub)), **{k: round(float(sub[k].mean()), 3) for k in KOL}}
    pos, neg = ev[ev['skor_label_non_pasar'] >= 0.5], ev[ev['skor_label_non_pasar'] <= -0.5]
    for k in KOL:
        t, p = stats.ttest_ind(pos[k].dropna(), neg[k].dropna(), equal_var=False)
        stud.setdefault('uji_beda (Welch)', {})[k] = {'t': round(float(t), 2), 'p': round(float(p), 4)}
    stud['rata2_return_semua_hari'] = round(float(ev['return_pct'].mean()), 3)
    hasil['studi_peristiwa_non_pasar'] = stud

    # Hari dengan berita negatif non-pasar terbesar, untuk pembahasan di laporan
    neg_days = berita.assign(hari=ke_hari_bursa(berita, hari_bursa))
    neg_days = neg_days[(neg_days['sentimen'] == 'negatif') & (neg_days['aspek'] != 'Keuangan & Saham')]
    top = neg_days.groupby('hari').agg(judul=('judul', 'first'), n=('judul', 'size')).sort_values('n', ascending=False).head(10)
    top = top.join(ev[['r_t', 'r_t1', 'car_t1_t3', 'ar_t', 'car_ar_t1_t3']])
    hasil['peristiwa_negatif_terbesar'] = [{'hari': str(i.date()), **{k: (round(float(v), 2) if isinstance(v, (float, np.floating)) else v) for k, v in r.items()}}
                                           for i, r in top.iterrows()]

    harian.reset_index().to_csv(HASIL / 'indeks_harian.csv', index=False, encoding='utf-8')
    (HASIL / 'hasil_saham.json').write_text(json.dumps(hasil, ensure_ascii=False, indent=1, default=str), encoding='utf-8')
    print(json.dumps(hasil, ensure_ascii=False, indent=1, default=str))


if __name__ == '__main__':
    main()
