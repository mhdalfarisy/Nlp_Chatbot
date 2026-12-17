"""
MineBrief ID - Dataset Contoh (Domain Tambang Emas)
===================================================
Enam artikel/laporan berbahasa Indonesia seputar industri tambang emas,
masing-masing mewakili satu kategori pada taksonomi di `nlp_pipeline.py`.

Setiap entri memiliki:
  judul             - judul artikel
  teks              - isi artikel (input untuk ringkasan/klasifikasi/QA)
  kategori_acuan    - kategori sebenarnya (ground truth untuk evaluasi klasifikasi)
  ringkasan_acuan   - ringkasan referensi manusia (ground truth untuk ROUGE)
  terjemahan_acuan  - terjemahan referensi ringkasan (ground truth untuk BLEU)

Catatan akademis: artikel disusun sebagai data sintetis bergaya berita
pertambangan agar demo dapat berjalan offline dan reproducible. Untuk
evaluasi berskala lebih besar, gunakan dataset publik `fajrikoto/id_liputan6`
melalui `evaluasi.py --liputan6`.
"""

ARTIKEL = [
    {
        "judul": "Produksi emas triwulan III naik 12 persen",
        "kategori_acuan": "produksi dan eksplorasi tambang",
        "teks": (
            "Perusahaan tambang emas yang beroperasi di kawasan Jawa Timur mencatatkan produksi "
            "sebesar 112.400 ons setara emas sepanjang triwulan ketiga tahun ini, naik 12 persen "
            "dibandingkan periode yang sama tahun lalu. Kenaikan tersebut ditopang oleh peningkatan "
            "kadar bijih di pit utama yang mencapai 1,42 gram per ton, lebih tinggi dari rata-rata "
            "rencana tahunan sebesar 1,18 gram per ton. Manajemen menjelaskan bahwa pabrik pengolahan "
            "beroperasi dengan recovery rate 91,3 persen, membaik dari 88,7 persen pada triwulan "
            "sebelumnya setelah penggantian unit ball mill dan kalibrasi ulang sirkuit flotasi. "
            "Biaya produksi tunai atau cash cost tercatat 842 dolar AS per ons, turun dari 915 dolar "
            "AS per ons pada triwulan kedua, terutama karena efisiensi konsumsi solar dan penurunan "
            "rasio pengupasan menjadi 4,8 banding satu. Total material yang dipindahkan mencapai "
            "18,6 juta ton dengan tingkat ketersediaan alat berat 87 persen. Perusahaan menegaskan "
            "target produksi tahunan sebesar 430 ribu ons tetap dipertahankan dan belanja modal "
            "untuk program pengeboran eksplorasi lanjutan dialokasikan sebesar 46 juta dolar AS "
            "hingga akhir tahun."
        ),
        "ringkasan_acuan": (
            "Produksi emas triwulan ketiga mencapai 112.400 ons setara emas atau naik 12 persen "
            "secara tahunan, ditopang kadar bijih 1,42 gram per ton dan recovery rate pabrik 91,3 "
            "persen. Biaya produksi tunai turun menjadi 842 dolar AS per ons dari 915 dolar AS pada "
            "triwulan sebelumnya. Target produksi tahunan 430 ribu ons dipertahankan dengan belanja "
            "modal eksplorasi 46 juta dolar AS."
        ),
        "terjemahan_acuan": (
            "Third quarter gold production reached 112,400 gold equivalent ounces, up 12 percent "
            "year on year, supported by an ore grade of 1.42 grams per tonne and a plant recovery "
            "rate of 91.3 percent. Cash cost fell to 842 US dollars per ounce from 915 US dollars in "
            "the previous quarter. The annual production target of 430 thousand ounces is maintained "
            "with exploration capital expenditure of 46 million US dollars."
        ),
    },
    {
        "judul": "Longsor di area tambang, sejumlah pekerja terjebak",
        "kategori_acuan": "kecelakaan kerja dan keselamatan pertambangan",
        "teks": (
            "Material longsor menutup jalur akses tambang emas di wilayah Sulawesi pada Selasa dini "
            "hari sekitar pukul 02.40 waktu setempat, menyebabkan tujuh pekerja shift malam terjebak "
            "di area kerja bawah tanah. Tim penyelamat tambang mengerahkan dua unit ekskavator dan "
            "satu unit bor jacking untuk membuka jalur ventilasi darurat. Lima pekerja berhasil "
            "dievakuasi dalam kondisi sadar pada pukul 09.15 dan dibawa ke klinik site, sementara "
            "dua orang lainnya masih dalam proses pencarian hingga sore hari. Volume material yang "
            "longsor diperkirakan mencapai 4.300 meter kubik dengan panjang timbunan sekitar 65 "
            "meter. Dugaan sementara penyebab longsor adalah curah hujan ekstrem sebesar 148 "
            "milimeter dalam enam jam yang menjenuhkan lereng pada dinding utara. Inspektur tambang "
            "dari dinas energi dan sumber daya mineral provinsi telah menghentikan sementara seluruh "
            "kegiatan penambangan di blok tersebut dan meminta kajian ulang geoteknik serta "
            "pemasangan instrumen pemantau pergerakan lereng sebelum operasi dapat dilanjutkan. "
            "Perusahaan menyatakan akan menanggung seluruh biaya pengobatan dan memberikan "
            "pendampingan kepada keluarga pekerja."
        ),
        "ringkasan_acuan": (
            "Longsor menutup akses tambang emas di Sulawesi pada Selasa dini hari dan menyebabkan "
            "tujuh pekerja shift malam terjebak. Lima pekerja berhasil dievakuasi dalam kondisi "
            "sadar, sedangkan dua orang masih dicari. Volume longsoran diperkirakan 4.300 meter "
            "kubik dengan dugaan penyebab curah hujan ekstrem 148 milimeter dalam enam jam. "
            "Inspektur tambang menghentikan sementara kegiatan dan meminta kajian ulang geoteknik."
        ),
        "terjemahan_acuan": (
            "A landslide blocked access to a gold mine in Sulawesi early on Tuesday and trapped "
            "seven night shift workers. Five workers were evacuated conscious while two others are "
            "still being searched for. The slide volume is estimated at 4,300 cubic metres and is "
            "suspected to have been caused by extreme rainfall of 148 millimetres in six hours. The "
            "mine inspector suspended operations and ordered a geotechnical review."
        ),
    },
    {
        "judul": "Harga emas dunia cetak rekor, emas batangan ikut terkerek",
        "kategori_acuan": "harga emas dan kondisi pasar",
        "teks": (
            "Harga emas dunia menyentuh level tertinggi sepanjang sejarah pada perdagangan akhir "
            "pekan di angka 3.148 dolar AS per troy ounce, melanjutkan penguatan selama lima pekan "
            "beruntun. Penguatan dipicu ekspektasi pemangkasan suku bunga acuan bank sentral Amerika "
            "Serikat serta meningkatnya pembelian emas oleh bank sentral negara berkembang yang "
            "sepanjang tahun ini tercatat sebesar 1.037 ton. Indeks dolar AS melemah ke level 98,4 "
            "sehingga membuat emas menjadi lebih murah bagi pemegang mata uang selain dolar. Di "
            "dalam negeri, harga emas batangan bersertifikat naik menjadi 1.985.000 rupiah per gram, "
            "sementara harga buyback berada di level 1.832.000 rupiah per gram. Analis komoditas "
            "memperkirakan harga masih berpotensi menguat hingga kisaran 3.300 dolar AS per troy "
            "ounce pada kuartal mendatang, meski memperingatkan adanya risiko koreksi teknikal "
            "karena indikator relative strength index sudah memasuki area jenuh beli. Bagi "
            "produsen domestik, kenaikan harga ini berpotensi memperlebar margin karena biaya "
            "produksi rata-rata industri masih berada di bawah 1.200 dolar AS per ons."
        ),
        "ringkasan_acuan": (
            "Harga emas dunia mencetak rekor tertinggi di 3.148 dolar AS per troy ounce setelah "
            "menguat lima pekan beruntun, didorong ekspektasi pemangkasan suku bunga dan pembelian "
            "bank sentral sebesar 1.037 ton. Harga emas batangan dalam negeri naik menjadi 1.985.000 "
            "rupiah per gram dengan buyback 1.832.000 rupiah per gram. Analis memperkirakan harga "
            "dapat menuju 3.300 dolar AS meski ada risiko koreksi teknikal."
        ),
        "terjemahan_acuan": (
            "Global gold prices hit a record high of 3,148 US dollars per troy ounce after five "
            "straight weeks of gains, driven by rate cut expectations and central bank purchases of "
            "1,037 tonnes. Domestic gold bar prices rose to 1,985,000 rupiah per gram with a buyback "
            "price of 1,832,000 rupiah per gram. Analysts expect prices may reach 3,300 US dollars "
            "despite the risk of a technical correction."
        ),
    },
    {
        "judul": "Aturan baru kewajiban pengolahan dalam negeri terbit",
        "kategori_acuan": "regulasi, izin usaha pertambangan, dan kebijakan pemerintah",
        "teks": (
            "Pemerintah menerbitkan peraturan menteri yang mewajibkan seluruh pemegang izin usaha "
            "pertambangan komoditas emas untuk memurnikan hasil tambangnya di fasilitas pengolahan "
            "dalam negeri paling lambat tiga tahun sejak aturan diundangkan. Beleid tersebut juga "
            "menaikkan batas minimum kadar pemurnian menjadi 99,5 persen dan mewajibkan pelaporan "
            "neraca logam secara elektronik setiap bulan melalui sistem informasi mineral dan "
            "batubara. Pemegang izin yang belum memiliki fasilitas pemurnian diberi masa transisi "
            "selama dua puluh empat bulan untuk menunjukkan kemajuan pembangunan smelter minimal "
            "lima puluh persen, dan wajib menempatkan jaminan kesungguhan sebesar lima persen dari "
            "nilai investasi. Sanksi bagi perusahaan yang melanggar berupa penghentian sementara "
            "kegiatan ekspor, denda administratif, hingga pencabutan izin usaha pertambangan. "
            "Asosiasi pengusaha menilai aturan ini akan menambah nilai tambah di dalam negeri, "
            "namun meminta insentif fiskal berupa tax holiday dan kepastian pasokan listrik agar "
            "pembangunan smelter layak secara keekonomian. Kementerian menyatakan akan menerbitkan "
            "petunjuk teknis dalam waktu enam puluh hari."
        ),
        "ringkasan_acuan": (
            "Pemerintah mewajibkan pemegang izin usaha pertambangan emas memurnikan hasil tambang di "
            "dalam negeri paling lambat tiga tahun, dengan batas minimum kadar pemurnian 99,5 persen "
            "dan pelaporan neraca logam elektronik setiap bulan. Masa transisi dua puluh empat bulan "
            "diberikan dengan syarat kemajuan smelter minimal lima puluh persen dan jaminan "
            "kesungguhan lima persen dari nilai investasi. Pelanggaran dapat berujung penghentian "
            "ekspor, denda, hingga pencabutan izin."
        ),
        "terjemahan_acuan": (
            "The government requires gold mining licence holders to refine their output domestically "
            "within three years, with a minimum purity of 99.5 percent and monthly electronic metal "
            "balance reporting. A transition period of twenty four months is granted provided smelter "
            "progress reaches at least fifty percent and a performance bond of five percent of the "
            "investment value is placed. Violations may lead to export suspension, fines, or licence "
            "revocation."
        ),
    },
    {
        "judul": "Warga tujuh desa protes dugaan pencemaran sungai",
        "kategori_acuan": "dampak lingkungan dan konflik sosial masyarakat",
        "teks": (
            "Warga dari tujuh desa di sekitar wilayah operasi tambang emas menggelar unjuk rasa di "
            "depan kantor bupati menuntut audit lingkungan menyeluruh atas dugaan pencemaran aliran "
            "sungai yang menjadi sumber air bersih dan irigasi persawahan. Massa membawa sampel air "
            "berwarna keruh kecoklatan dan menyatakan hasil tangkapan ikan menurun drastis dalam "
            "enam bulan terakhir. Hasil uji laboratorium independen yang dibawa perwakilan warga "
            "menyebutkan kandungan merkuri pada tiga titik pengambilan sampel berada di angka 0,004 "
            "miligram per liter, melampaui baku mutu air kelas dua sebesar 0,002 miligram per liter. "
            "Dinas lingkungan hidup kabupaten menyatakan akan membentuk tim verifikasi gabungan dan "
            "mengambil sampel ulang pada sembilan titik di sepanjang aliran sungai. Perusahaan "
            "membantah limbah berasal dari fasilitas pengolahannya dan menyebut kolam tailing dalam "
            "kondisi aman dengan pemantauan harian, seraya menduga sumber pencemaran berasal dari "
            "aktivitas pertambangan emas tanpa izin di hulu sungai yang menggunakan merkuri secara "
            "bebas. Pemerintah daerah menjanjikan hasil verifikasi diumumkan dalam tiga puluh hari."
        ),
        "ringkasan_acuan": (
            "Warga tujuh desa berunjuk rasa menuntut audit lingkungan atas dugaan pencemaran sungai "
            "di sekitar tambang emas. Uji laboratorium independen menunjukkan kandungan merkuri "
            "0,004 miligram per liter pada tiga titik, melampaui baku mutu 0,002 miligram per liter. "
            "Dinas lingkungan hidup akan membentuk tim verifikasi gabungan, sementara perusahaan "
            "membantah dan menduga sumbernya adalah pertambangan tanpa izin di hulu sungai."
        ),
        "terjemahan_acuan": (
            "Residents of seven villages protested demanding an environmental audit over alleged "
            "river pollution near a gold mine. An independent laboratory test showed mercury levels "
            "of 0.004 milligrams per litre at three points, above the quality standard of 0.002 "
            "milligrams per litre. The environmental agency will form a joint verification team "
            "while the company denies responsibility and points to unlicensed mining upstream."
        ),
    },
    {
        "judul": "Akuisisi 75 persen saham blok emas senilai 340 juta dolar AS",
        "kategori_acuan": "aksi korporasi, investasi, dan keuangan perusahaan",
        "teks": (
            "Sebuah perusahaan tambang nasional mengumumkan penyelesaian akuisisi 75 persen saham "
            "pengelola blok emas di kawasan timur Indonesia dengan nilai transaksi 340 juta dolar "
            "AS. Pendanaan berasal dari kas internal sebesar 120 juta dolar AS dan sisanya melalui "
            "pinjaman sindikasi dari konsorsium empat bank dengan tenor tujuh tahun. Blok tersebut "
            "memiliki sumber daya terukur dan tertunjuk sebesar 3,2 juta ons setara emas dengan "
            "kadar rata-rata 1,9 gram per ton dan perkiraan umur tambang selama empat belas tahun. "
            "Studi kelayakan menunjukkan produksi komersial ditargetkan dimulai pada tahun 2029 "
            "dengan kapasitas pengolahan awal 2,5 juta ton bijih per tahun. Setelah transaksi ini, "
            "rasio utang terhadap ekuitas perusahaan naik menjadi 0,68 dari sebelumnya 0,41. "
            "Lembaga pemeringkat mempertahankan peringkat utang perusahaan dengan prospek stabil, "
            "menilai tambahan cadangan memperkuat profil produksi jangka panjang meski menambah "
            "beban bunga dalam tiga tahun ke depan."
        ),
        "ringkasan_acuan": (
            "Sebuah perusahaan tambang nasional mengakuisisi 75 persen saham pengelola blok emas di "
            "kawasan timur Indonesia senilai 340 juta dolar AS, didanai kas internal dan pinjaman "
            "sindikasi. Blok tersebut memiliki sumber daya 3,2 juta ons setara emas dengan umur "
            "tambang empat belas tahun dan produksi komersial ditargetkan pada 2029. Rasio utang "
            "terhadap ekuitas naik menjadi 0,68 namun peringkat utang dipertahankan stabil."
        ),
        "terjemahan_acuan": (
            "A national mining company acquired a 75 percent stake in the operator of a gold block "
            "in eastern Indonesia for 340 million US dollars, funded by internal cash and a "
            "syndicated loan. The block holds resources of 3.2 million gold equivalent ounces with a "
            "fourteen year mine life and commercial production targeted for 2029. The debt to equity "
            "ratio rose to 0.68 but the credit rating was maintained as stable."
        ),
    },
]

# Contoh pertanyaan untuk demo fitur tanya-jawab (extractive QA)
CONTOH_PERTANYAAN = {
    0: ["Berapa produksi emas triwulan III?", "Berapa biaya produksi per ons?",
        "Berapa recovery rate pabrik?"],
    1: ["Berapa pekerja yang terjebak?", "Apa dugaan penyebab longsor?",
        "Berapa volume material longsor?"],
    2: ["Berapa harga emas dunia tertinggi?", "Berapa harga emas batangan per gram?"],
    3: ["Berapa lama masa transisi aturan?", "Apa sanksi bagi perusahaan yang melanggar?"],
    4: ["Berapa desa yang ikut berunjuk rasa?", "Apa yang diduga menjadi sumber pencemaran?"],
    5: ["Berapa nilai akuisisi?", "Kapan produksi komersial ditargetkan?"],
}


def judul_artikel():
    """Label dropdown: '1. Judul', '2. Judul', ..."""
    return [f"{i+1}. {a['judul']}" for i, a in enumerate(ARTIKEL)]


def ambil_artikel(pilihan: str) -> str:
    """Ambil teks artikel dari label dropdown."""
    try:
        idx = int(str(pilihan).split(".")[0]) - 1
        return ARTIKEL[idx]["teks"]
    except (ValueError, IndexError):
        return ""


def ambil_pertanyaan(pilihan: str):
    """Ambil daftar contoh pertanyaan dari label dropdown."""
    try:
        idx = int(str(pilihan).split(".")[0]) - 1
        return CONTOH_PERTANYAAN.get(idx, [])
    except (ValueError, IndexError):
        return []
