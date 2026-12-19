"""Gabungkan label awal (penelitian/label_awal/*.txt) dengan data berita, lalu lakukan pembagian data latih dan uji.

Format label: "<id> <sentimen> <aspek>"; sentimen + / 0 / - / x (buang), aspek berupa satu huruf.
Group split per `kelompok` (peristiwa): sekitar 25% judul menjadi data uji, dengan stratifikasi
berdasarkan sentimen mayoritas kelompok.

Keluaran:
  data/berita_label.csv           seluruh judul berlabel, kolom `bagian` = latih / uji
  data/periksa_data_uji.xlsx      lembar validasi manual label data uji

    python penelitian/gabung_label.py                   # label awal
    python penelitian/gabung_label.py --uji-diperiksa   # setelah validasi manual data uji selesai
"""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
SENTIMEN = {'+': 'positif', '0': 'netral', '-': 'negatif', 'x': 'buang'}
ASPEK = {'K': 'Keuangan & Saham', 'P': 'Produksi & Operasi', 'S': 'Smelter & Hilirisasi', 'R': 'Regulasi & Ekspor',
         'L': 'Lingkungan & Sosial', 'I': 'K3 & Insiden', 'X': 'Lainnya'}
PORSI_UJI = 0.25
SEED = 42


PEMBAGIAN = ROOT / 'data' / 'pembagian.csv'          # kelompok -> latih/uji, dikunci sejak pertama dibuat
KOREKSI = ROOT / 'penelitian' / 'label_koreksi.csv'   # koreksi hasil validasi manual, disimpan agar dapat direproduksi
EXCEL = ROOT / 'data' / 'periksa_data_uji.xlsx'


def bagi(d):
    """Pilih kelompok data uji secara acak (seed tetap) hingga sekitar 25% judul, per strata sentimen mayoritas kelompok."""
    rng = np.random.default_rng(SEED)
    groups = d.groupby('kelompok').agg(n=('id', 'size'), s=('sentimen', lambda x: x.mode()[0])).reset_index()
    uji = set()
    for s, g in groups.groupby('s'):
        target = PORSI_UJI * g['n'].sum()
        total = 0
        for _, row in g.iloc[rng.permutation(len(g))].iterrows():
            if total >= target:
                break
            uji.add(row['kelompok'])
            total += row['n']
    return pd.DataFrame({'kelompok': sorted(d['kelompok'].unique())}).assign(bagian=lambda x: np.where(x['kelompok'].isin(uji), 'uji', 'latih'))


def baca_koreksi():
    """Ambil koreksi dari lembar validasi: hanya baris dengan kolom sentimen_benar atau aspek_benar yang terisi."""
    x = pd.read_excel(EXCEL, sheet_name='Periksa')
    x = x[x['sentimen_benar'].notna() | x['aspek_benar'].notna()]
    k = pd.DataFrame({'id': x['id'].astype(int), 'sentimen': x['sentimen_benar'].fillna(x['sentimen']).astype(str).str.strip(),
                      'aspek': x['aspek_benar'].fillna(x['aspek']).astype(str).str.strip(), 'catatan': x['catatan'].fillna('').astype(str)})
    bad = k[~k['sentimen'].isin(SENTIMEN.values()) | ~k['aspek'].isin(ASPEK.values())]
    assert bad.empty, f'label tidak dikenal di Excel:\n{bad}'
    return k


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--uji-diperiksa', action='store_true',
                    help='Excel data uji sudah selesai diperiksa: terapkan koreksinya dan tandai data uji sebagai diperiksa manusia')
    args = ap.parse_args()
    rows = []
    for f in sorted((ROOT / 'penelitian' / 'label_awal').glob('bagian*.txt')):
        for line in f.read_text(encoding='utf-8').split('\n'):
            if line.strip():
                i, s, a = line.split()
                rows.append({'id': int(i), 'sentimen': SENTIMEN[s], 'aspek': ASPEK[a]})
    label = pd.DataFrame(rows)
    assert label['id'].is_unique
    d = pd.read_csv(ROOT / 'data' / 'berita.csv').merge(label, on='id', how='left', validate='1:1')
    assert d['sentimen'].notna().all(), 'ada judul tanpa label'
    d['label_awal'] = d['sentimen']

    if not PEMBAGIAN.exists():
        bagi(d[d['sentimen'] != 'buang']).to_csv(PEMBAGIAN, index=False)
    d = d.merge(pd.read_csv(PEMBAGIAN), on='kelompok', how='left', validate='m:1')

    if args.uji_diperiksa:
        baca_koreksi().to_csv(KOREKSI, index=False, encoding='utf-8')
    d['sumber_label'] = 'mesin (belum diperiksa)'
    if KOREKSI.exists():
        k = pd.read_csv(KOREKSI).set_index('id')
        d = d.set_index('id')
        d.loc[k.index, ['sentimen', 'aspek']] = k[['sentimen', 'aspek']]
        d = d.reset_index()
        d.loc[d['bagian'] == 'uji', 'sumber_label'] = 'diperiksa manusia'
        print(f'{len(k)} koreksi dari pemeriksaan manusia diterapkan')
    d = d[d['sentimen'] != 'buang'].reset_index(drop=True)
    d.to_csv(ROOT / 'data' / 'berita_label.csv', index=False, encoding='utf-8')
    print(pd.crosstab(d['sentimen'], d['bagian'], margins=True))
    print(pd.crosstab(d['aspek'], d['bagian'], margins=True))
    if EXCEL.exists():
        print(f'{EXCEL.name} sudah ada, tidak ditimpa')
    else:
        excel(d[d['bagian'] == 'uji'])


def excel(u):
    out = EXCEL
    cols = ['id', 'tanggal', 'media', 'judul', 'sentimen', 'aspek']
    u = u[cols].assign(sentimen_benar='', aspek_benar='', catatan='').sort_values('tanggal')
    with pd.ExcelWriter(out, engine='openpyxl') as w:
        u.to_excel(w, sheet_name='Periksa', index=False)
        pd.DataFrame({'Petunjuk': [
            'Baca judul, lalu lihat kolom sentimen dan aspek (label usulan mesin).',
            'Kalau sudah benar, biarkan kolom sentimen_benar dan aspek_benar kosong.',
            'Kalau salah, pilih label yang benar dari daftar pilihan di kolom sentimen_benar / aspek_benar.',
            'Kalau judul tidak membahas AMMAN, pilih "buang" di sentimen_benar.',
            'Sentimen dinilai dari sudut pandang AMMN: kabar baik, buruk, atau sekadar informasi bagi perusahaan.',
            'Pedoman lengkap: penelitian/pedoman_label.md',
        ]}).to_excel(w, sheet_name='Petunjuk', index=False)
        ws = w.sheets['Periksa']
        for col, width in zip('ABCDEFGHI', [6, 11, 18, 80, 10, 22, 14, 22, 30]):
            ws.column_dimensions[col].width = width
        head = PatternFill('solid', fgColor='1F3A5F')
        for c in ws[1]:
            c.font = Font(bold=True, color='FFFFFF')
            c.fill = head
        fill = PatternFill('solid', fgColor='FFF4CC')
        for row in ws.iter_rows(min_row=2):
            row[3].alignment = Alignment(wrap_text=True, vertical='top')
            for c in row[6:9]:
                c.fill = fill
        ws.freeze_panes = 'E2'
        ws.auto_filter.ref = ws.dimensions
        n = ws.max_row
        dv1 = DataValidation(type='list', formula1='"positif,netral,negatif,buang"', allow_blank=True)
        dv2 = DataValidation(type='list', formula1='"' + ','.join(ASPEK.values()) + '"', allow_blank=True)
        ws.add_data_validation(dv1)
        ws.add_data_validation(dv2)
        dv1.add(f'G2:G{n}')
        dv2.add(f'H2:H{n}')
        w.sheets['Petunjuk'].column_dimensions['A'].width = 110
    print(f'{len(u)} judul uji -> {out}')


if __name__ == '__main__':
    main()
