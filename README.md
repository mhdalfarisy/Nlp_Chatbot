# Sentimen Berita PT Amman Mineral Internasional Tbk (AMMN)

UAS Natural Language Processing · Muhammad Al farisy · S-2 Magister Teknik Informatika, Universitas Pamulang

Analisis sentimen dan aspek 1.265 judul berita tentang AMMAN (Januari 2023 sampai Desember 2026), lalu hubungannya dengan return saham AMMN di Bursa Efek Indonesia.

## Rumusan masalah

1. Metode NLP mana yang paling tepat mengklasifikasi sentimen judul berita AMMAN?
2. Seberapa tepat aspek berita dikenali otomatis, dan bagaimana sentimen tiap aspek?
3. Apakah sentimen berita berhubungan dengan, atau dapat meramal, return saham AMMN?

## Menjalankan

Website (tanpa proses build):

```
python -m http.server 8000
```

Buka http://localhost:8000.

Penelitian, berurutan:

| Langkah | Perintah | Hasil |
|---|---|---|
| Kumpulkan judul berita | `python penelitian/kumpul_berita.py` | `data/berita_mentah.csv` |
| Ambil harga saham AMMN dan IHSG | `python penelitian/kumpul_saham.py` | `data/saham_ammn.csv`, `data/ihsg.csv` |
| Bersihkan dan kelompokkan judul kembar | `python penelitian/bersihkan.py` | `data/berita.csv` |
| Gabungkan label, bagi latih dan uji | `python penelitian/gabung_label.py` | `data/berita_label.csv`, `data/periksa_data_uji.xlsx` |
| Tambahkan jam terbit (WIB) | `python penelitian/tambah_waktu.py` | kolom `waktu_wib` |
| Eksperimen 1 dan 2 | `python penelitian/eksperimen.py` | `hasil/hasil_eksperimen.json`, `hasil/prediksi_cv.csv` |
| Eksperimen 3 | `python penelitian/analisis_saham.py` | `hasil/hasil_saham.json`, `hasil/indeks_harian.csv` |
| Data dan model website | `python penelitian/ekspor_web.py` | `aset/situs.json`, `aset/model.json` |

Notebook Colab (`penelitian/AMMAN_Sentimen_Colab.ipynb`) menjalankan eksperimen lengkap, termasuk IndoBERT di GPU. Notebook ini dibuat oleh `penelitian/buat_notebook.py`.

Di jaringan lambat, jalankan `python penelitian/eksperimen.py --lokal` supaya hanya model yang sudah ada di komputer yang dipakai. Model besar bisa diunduh lebih dulu dengan `sh model_lokal/unduh.sh`.

## Pelabelan

Pedoman: `penelitian/pedoman_label.md`. Label awal tiap judul ada di `penelitian/label_awal/` (format `id sentimen aspek`) dan dibuat dengan bantuan model bahasa besar. Label data uji diperiksa manusia lewat `data/periksa_data_uji.xlsx`. Setelah diperiksa, jalankan ulang `gabung_label.py` dengan koreksinya, lalu eksperimen dan ekspor web.

## Isi folder

| Folder | Isi |
|---|---|
| `index.html`, `css/`, `js/`, `aset/` | Website |
| `data/` | Judul berita, label, harga saham, lexicon InSet |
| `penelitian/` | Skrip, pedoman label, notebook |
| `hasil/` | Hasil eksperimen |

## Catatan

Judul berita milik masing-masing media dan dikumpulkan dari Google News. Harga saham dari Yahoo Finance. Proyek ini tidak berafiliasi dengan PT Amman Mineral Internasional Tbk dan bukan rekomendasi investasi.
