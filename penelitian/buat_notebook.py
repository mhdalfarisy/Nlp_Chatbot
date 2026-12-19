"""Buat notebook Colab penelitian (penelitian/AMMAN_Sentimen_Colab.ipynb) dari daftar sel di bawah.

    python penelitian/buat_notebook.py
"""
import json
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'AMMAN_Sentimen_Colab.ipynb'

CELLS = [
    ('md', """# Analisis Sentimen Berita PT Amman Mineral Internasional Tbk (AMMN)

**UAS Natural Language Processing** · S-2 Magister Teknik Informatika, Universitas Pamulang · MUHAMMAD AL FARISY (251012000019)

Notebook ini menjalankan pipeline eksperimen:

1. **Eksperimen 1. Klasifikasi sentimen** (positif / netral / negatif): lexicon InSet, TF-IDF + Logistic Regression, sentence embedding multilingual + Logistic Regression, model sentimen pra-latih tanpa fine-tuning, dan fine-tuning IndoBERT (3 seed).
2. **Eksperimen 2. Klasifikasi aspek** (7 kelas): TF-IDF, sentence embedding, dan fine-tuning IndoBERT.
3. **Eksperimen 3. Sentimen dan saham**: korelasi Spearman indeks sentimen dengan return AMMN, uji kausalitas Granger, dan event study.

Data berlabel tersedia di `data/berita_label.csv`. Skrip pengumpulan data: `penelitian/kumpul_berita.py` dan `penelitian/kumpul_saham.py`.

**Eksekusi di Colab:** Runtime → Change runtime type → **T4 GPU**, lalu jalankan sel secara berurutan."""),
    ('md', '## 1. Siapkan folder proyek\nUnggah `AMMAN_Sentimen.zip` (arsip folder proyek) atau ganti dengan `git clone` dari repositori GitHub.'),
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
    ('md', '## 2. Data\n1.265 judul berlabel; pembagian data latih dan uji dilakukan per peristiwa (group split) sehingga judul near-duplicate tidak muncul di kedua sisi.'),
    ('code', """import pandas as pd, json
d = pd.read_csv('data/berita_label.csv')
print(d.shape)
display(pd.crosstab(d['sentimen'], d['bagian'], margins=True))
display(pd.crosstab(d['aspek'], d['sentimen'], margins=True))
d.sample(8, random_state=3)[['tanggal', 'media', 'judul', 'sentimen', 'aspek']]"""),
    ('md', '## 3. Eksperimen 1 dan 2\nPada GPU T4 sel ini memerlukan sekitar 10 menit (model pra-latih dan IndoBERT diunduh satu kali). Hasil disimpan di `hasil/hasil_eksperimen.json`.'),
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
    ax.set_yticks(range(len(t)), t['Metode']); ax.set_xlim(0, 1); ax.set_xlabel('Macro-F1 (garis = interval kepercayaan 95%)')
    ax.set_title(f'Eksperimen {1 if task == "sentimen" else 2}: {task}', loc='left'); ax.grid(axis='x', color='#e7e7e7')
    for s in ['top', 'right']: ax.spines[s].set_visible(False)
plt.tight_layout(); plt.savefig('hasil/eksperimen_1_2.png', dpi=150); plt.show()"""),
    ('code', """best = h['sentimen']['urutan'][0]
print('Confusion matrix', best, '(baris = label aktual: negatif, netral, positif)')
print(np.array(h['sentimen']['metode'][best]['confusion']))
pd.DataFrame(h['sentimen']['contoh_salah']).head(20)"""),
    ('md', '## 4. Eksperimen 3: sentimen dan saham AMMN\nIndeks sentimen harian = (positif − negatif) ÷ jumlah judul. Judul yang terbit setelah 16.00 WIB dipetakan ke hari bursa berikutnya. Judul non-pasar = semua aspek selain Keuangan & Saham, karena judul aspek pasar umumnya melaporkan pergerakan harga yang sudah terjadi.'),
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

Angka berikut berasal dari eksekusi pipeline pada data uji hold-out (n = 318):

1. **Sentimen:** fine-tuning IndoBERT mencapai macro-F1 0,834, lebih tinggi dari TF-IDF + Logistic Regression (0,743); selisihnya signifikan menurut uji McNemar (40 vs 20 judul, p = 0,014). Lexicon InSet hanya 0,460 dan RoBERTa pra-latih tanpa fine-tuning 0,228 akibat pergeseran domain (domain shift) ke bahasa pasar modal.
2. **Aspek:** IndoBERT (0,820) dan TF-IDF + Logistic Regression (0,817) tidak berbeda signifikan (McNemar p = 1,000). Kelas K3 & Insiden hanya memiliki 4 judul uji sehingga F1 kelas tersebut tidak stabil.
3. **Saham:** korelasi Spearman indeks sentimen dengan return hari yang sama signifikan untuk seluruh judul (ρ = 0,162; p = 0,001) tetapi hilang pada judul non-pasar (ρ = 0,014; p = 0,815), konsisten dengan kausalitas terbalik. Indeks sentimen tidak memiliki daya prediksi terhadap return t+1 (ρ = 0,010; p = 0,848), dan uji kausalitas Granger mingguan tidak signifikan (p minimum 0,102).

## 6. Simpan hasil
Unduh folder `hasil/`, salin ke folder proyek, lalu jalankan `python penelitian/ekspor_web.py` agar website memakai hasil terbaru."""),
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
