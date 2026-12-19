"""Buat notebook Colab penelitian (penelitian/AMMAN_Sentimen_Colab.ipynb) dari daftar sel di bawah.

    python penelitian/buat_notebook.py
"""
import json
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'AMMAN_Sentimen_Colab.ipynb'

CELLS = [
    ('md', """# Sentimen Berita PT Amman Mineral Internasional Tbk (AMMN)

**UAS Natural Language Processing** · S-2 Magister Teknik Informatika, Universitas Pamulang · Muhammad Al farisy

Notebook ini menjalankan seluruh penelitian:

1. **Eksperimen 1. Sentimen** judul berita (positif / netral / negatif): lexicon InSet, TF-IDF + Logistic Regression, embedding multilingual + Logistic Regression, dua model sentimen Indonesia siap pakai, dan IndoBERT yang dilatih ulang (3 seed).
2. **Eksperimen 2. Aspek** berita (7 kelas): TF-IDF, embedding, IndoBERT.
3. **Eksperimen 3. Sentimen dan saham**: korelasi indeks sentimen dengan return AMMN, uji Granger, studi peristiwa.

Data dan label sudah ada di folder proyek (`data/berita_label.csv`). Skrip pengumpul data ada di `penelitian/kumpul_berita.py` dan `penelitian/kumpul_saham.py`.

**Cara pakai di Colab:** Runtime → Change runtime type → **T4 GPU**, lalu jalankan sel dari atas."""),
    ('md', '## 1. Siapkan folder proyek\nUnggah `AMMAN_Sentimen.zip` (folder proyek yang di-zip), atau ganti dengan `git clone` kalau proyek sudah ada di GitHub.'),
    ('code', """import os, zipfile
if not os.path.exists('AMMAN_Sentimen'):
    try:
        from google.colab import files
        up = files.upload()  # pilih AMMAN_Sentimen.zip
        zipfile.ZipFile(next(iter(up))).extractall('.')
    except ImportError:
        pass  # dijalankan di komputer sendiri
os.chdir('AMMAN_Sentimen') if os.path.exists('AMMAN_Sentimen') else None
print(os.getcwd())
!pip -q install sentence-transformers statsmodels openpyxl"""),
    ('md', '## 2. Data\n1.265 judul berlabel, dibagi data latih dan data uji per peristiwa (judul kembar dari beberapa media tidak boleh ada di dua sisi).'),
    ('code', """import pandas as pd, json
d = pd.read_csv('data/berita_label.csv')
print(d.shape)
display(pd.crosstab(d['sentimen'], d['bagian'], margins=True))
display(pd.crosstab(d['aspek'], d['sentimen'], margins=True))
d.sample(8, random_state=3)[['tanggal', 'media', 'judul', 'sentimen', 'aspek']]"""),
    ('md', '## 3. Eksperimen 1 dan 2\nDi GPU T4 seluruh sel ini sekitar 10 menit (model siap pakai dan IndoBERT diunduh sekali). Hasil disimpan di `hasil/hasil_eksperimen.json`.'),
    ('code', '!python penelitian/eksperimen.py'),
    ('code', """h = json.load(open('hasil/hasil_eksperimen.json', encoding='utf-8'))
def tabel(task):
    rows = []
    for name in h[task]['urutan']:
        m = h[task]['metode'][name]
        rows.append({'Metode': name, 'Akurasi': m['akurasi'], 'Macro-F1': m['macro_f1'],
                     'CI 95%': f"{m['ci95_macro_f1'][0]:.3f}-{m['ci95_macro_f1'][1]:.3f}",
                     **{f'F1 {k}': v for k, v in m['f1_per_kelas'].items()}})
    return pd.DataFrame(rows)
print('SENTIMEN'); display(tabel('sentimen')); print(h['sentimen']['mcnemar_terbaik_vs_kedua'])
print('ASPEK'); display(tabel('aspek')); print(h['aspek']['mcnemar_terbaik_vs_kedua'])"""),
    ('code', """import matplotlib.pyplot as plt, numpy as np
fig, axes = plt.subplots(1, 2, figsize=(13, 4.2))
for ax, task in zip(axes, ['sentimen', 'aspek']):
    t = tabel(task).iloc[::-1]
    lo = [float(x.split('-')[0]) for x in t['CI 95%']]; hi = [float(x.split('-')[1]) for x in t['CI 95%']]
    ax.hlines(range(len(t)), lo, hi, color='#666666', lw=2)
    ax.scatter(t['Macro-F1'], range(len(t)), color=['#257de0' if i == len(t) - 1 else '#666666' for i in range(len(t))], zorder=3, s=40)
    ax.set_yticks(range(len(t)), t['Metode']); ax.set_xlim(0, 1); ax.set_xlabel('Macro-F1 (garis = rentang kepercayaan 95%)')
    ax.set_title(f'Eksperimen {1 if task == "sentimen" else 2}: {task}', loc='left'); ax.grid(axis='x', color='#e7e7e7')
    for s in ['top', 'right']: ax.spines[s].set_visible(False)
plt.tight_layout(); plt.savefig('hasil/eksperimen_1_2.png', dpi=150); plt.show()"""),
    ('code', """best = h['sentimen']['urutan'][0]
print('Matriks kebingungan', best, '(baris = label sebenarnya: negatif, netral, positif)')
print(np.array(h['sentimen']['metode'][best]['confusion']))
pd.DataFrame(h['sentimen']['contoh_salah']).head(20)"""),
    ('md', '## 4. Eksperimen 3: sentimen dan saham AMMN\nIndeks sentimen harian = (positif − negatif) ÷ jumlah judul. Berita setelah 16.00 WIB dihitung ke hari bursa berikutnya. "Non-pasar" = semua aspek selain Keuangan & Saham, karena judul pasar sering hanya melaporkan gerak harga.'),
    ('code', '!python penelitian/analisis_saham.py > /dev/null\ns = json.load(open(\'hasil/hasil_saham.json\', encoding=\'utf-8\'))\ndisplay(pd.DataFrame({k: {l: f"{v[\'rho\']:+.3f} (p {v[\'p\']:.3f})" for l, v in x.items()} for k, x in s[\'korelasi_harian\'].items()}).T)\ndisplay(pd.DataFrame(s[\'granger_mingguan\']).drop(columns=\'minggu\', errors=\'ignore\'))\ns[\'studi_peristiwa_non_pasar\']'),
    ('code', """x = pd.read_csv('hasil/indeks_harian.csv', parse_dates=['tanggal']).set_index('tanggal')
w = pd.DataFrame({'close': x['close'].resample('W-FRI').last(), 'skor': x['skor_label_semua'].resample('W-FRI').mean()})
fig, (a1, a2) = plt.subplots(2, 1, figsize=(13, 6), sharex=True, gridspec_kw={'height_ratios': [2, 1]})
a1.plot(w.index, w['close'], color='#191919', lw=1.6); a1.set_title('Harga penutupan AMMN (Rp)', loc='left')
a2.bar(w.index, w['skor'].fillna(0), width=5, color=np.where(w['skor'].fillna(0) >= 0, '#257de0', '#ec4647'))
a2.axhline(0, color='#c2c2c2', lw=1); a2.set_title('Skor sentimen mingguan (−1 sampai +1)', loc='left')
for a in (a1, a2):
    a.grid(axis='y', color='#e7e7e7')
    for sp in ['top', 'right']: a.spines[sp].set_visible(False)
plt.tight_layout(); plt.savefig('hasil/eksperimen_3.png', dpi=150); plt.show()"""),
    ('md', """## 5. Kesimpulan

Isi bagian ini dengan angka dari sel di atas:

1. **Sentimen:** metode terbaik dan macro-F1-nya, apakah bedanya dengan metode kedua nyata (McNemar), dan mengapa lexicon umum gagal pada bahasa berita pasar modal.
2. **Aspek:** macro-F1 aspek, aspek yang paling sering salah, dan keterbatasan kelas K3 & Insiden yang sangat sedikit.
3. **Saham:** korelasi hanya muncul di hari yang sama dan hanya bila judul pasar ikut dihitung (gerak harga yang menghasilkan berita). Sentimen berita non-pasar tidak meramal return berikutnya.

## 6. Simpan hasil
Unduh folder `hasil/` lalu salin ke proyek, kemudian jalankan `python penelitian/ekspor_web.py` supaya website memakai angka terbaru."""),
    ('code', """import shutil
shutil.make_archive('hasil_penelitian', 'zip', 'hasil')
try:
    from google.colab import files; files.download('hasil_penelitian.zip')
except ImportError:
    print('hasil_penelitian.zip dibuat')"""),
]


def main():
    cells = []
    for kind, src in CELLS:
        lines = [l + '\n' for l in src.split('\n')]
        lines[-1] = lines[-1].rstrip('\n')
        cell = {'cell_type': 'markdown' if kind == 'md' else 'code', 'metadata': {}, 'source': lines}
        if kind == 'code':
            cell.update(execution_count=None, outputs=[])
        cells.append(cell)
    nb = {'cells': cells, 'metadata': {'accelerator': 'GPU', 'colab': {'provenance': []},
                                       'kernelspec': {'display_name': 'Python 3', 'name': 'python3'}, 'language_info': {'name': 'python'}},
          'nbformat': 4, 'nbformat_minor': 0}
    OUT.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding='utf-8')
    print(OUT)


if __name__ == '__main__':
    main()
