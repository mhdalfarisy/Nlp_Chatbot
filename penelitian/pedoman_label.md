# Pedoman pelabelan sentimen berita AMMAN

Unit yang dilabeli: **satu judul berita**. Sentimen dinilai **dari sudut pandang PT Amman Mineral Internasional Tbk (AMMN)**: apakah berita itu kabar baik, kabar buruk, atau sekadar informasi bagi perusahaan dan pemegang sahamnya. Yang dinilai adalah isi kabarnya, bukan gaya bahasa wartawannya.

## Sentimen

| Label | Kapan dipakai | Contoh |
|---|---|---|
| positif | Kinerja naik, target tercapai, izin didapat, proyek berjalan, saham naik, masuk indeks, penghargaan | "Laba AMMN melonjak 3 kali lipat", "Smelter Amman mulai produksi katoda" |
| negatif | Kinerja turun, rugi, izin ditolak atau dibatasi, insiden, gugatan, saham turun tajam, keluar dari indeks | "Saham AMMN anjlok 10%", "Ekspor konsentrat Amman tertahan" |
| netral | Informasi tanpa arah baik atau buruk: jadwal, rencana, pernyataan umum, daftar saham, berita yang hanya menyebut AMMN sambil lalu | "AMMN gelar RUPS pada 20 Mei", "Saham-saham yang diperhatikan hari ini" |

Aturan tambahan:
1. Kalau judul memuat kabar baik dan buruk, pilih yang menjadi **pokok berita** (biasanya bagian awal judul).
2. Pertanyaan atau spekulasi ("Saham AMMN bakal naik?") diberi label sesuai arah yang ditanyakan hanya kalau jelas; kalau tidak, **netral**.
3. Rekomendasi analis "beli" atau target harga naik = **positif**; "jual" atau target turun = **negatif**.
4. Kabar baik bagi negara tetapi membatasi perusahaan (misalnya larangan ekspor) = **negatif** untuk AMMN.
5. Judul yang tidak membahas Amman Mineral sama sekali (salah tangkap kata kunci) diberi label **buang** dan dikeluarkan dari data.

## Aspek

Satu judul diberi **satu aspek utama**.

| Aspek | Cakupan |
|---|---|
| Keuangan & Saham | Laba, pendapatan, harga saham, indeks (LQ45, MSCI, FTSE), dividen, obligasi, valuasi, rekomendasi analis |
| Produksi & Operasi | Produksi tembaga dan emas, konsentrat, tambang Batu Hijau dan Elang, penjualan volume, biaya operasi |
| Smelter & Hilirisasi | Smelter, pemurnian, katoda tembaga, logam mulia, hilirisasi |
| Regulasi & Ekspor | Izin dan kuota ekspor, relaksasi, bea keluar, royalti, kebijakan pemerintah, kementerian, pajak |
| Lingkungan & Sosial | Lingkungan, tailing, reklamasi, masyarakat sekitar, CSR, tenaga kerja lokal |
| K3 & Insiden | Kecelakaan, kebakaran, kerusakan fasilitas, keadaan kahar, gangguan operasi mendadak |
| Lainnya | Manajemen, aksi korporasi umum, pemilik, acara, penghargaan yang tidak masuk aspek di atas |

## Pembagian data

- **Data uji (gold)**: label diperiksa manusia satu per satu. Hanya data ini yang dipakai untuk menghitung skor model.
- **Data latih**: label boleh dibantu mesin, lalu diperiksa sekilas. Cara pelabelan dicatat jujur di laporan.
