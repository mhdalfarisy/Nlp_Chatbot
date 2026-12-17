import re
import time
import functools

import numpy as np

import nlp_pipeline as nlp
from mb_data import KATEGORI, SINGKAT, BENCH, GLOSARIUM

MODEL_EMBED = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
MODEL_QA_MULTI = "deepset/xlm-roberta-base-squad2"
MODEL_EN_ID = "Helsinki-NLP/opus-mt-en-id"


def _device():
    import torch
    return 0 if torch.cuda.is_available() else -1


@functools.lru_cache(maxsize=1)
def embedder():
    from sentence_transformers import SentenceTransformer
    import torch
    return SentenceTransformer(MODEL_EMBED, device="cuda" if torch.cuda.is_available() else "cpu")


def embed(teks_list):
    return embedder().encode(list(teks_list), batch_size=16, normalize_embeddings=True, show_progress_bar=False)


@functools.lru_cache(maxsize=1)
def qa_multi():
    from transformers import pipeline
    return pipeline("question-answering", model=MODEL_QA_MULTI, device=_device())


@functools.lru_cache(maxsize=1)
def penerjemah_en_id():
    from transformers import pipeline
    return pipeline("translation", model=MODEL_EN_ID, device=_device())


@functools.lru_cache(maxsize=1)
def klasifier_halaman():
    from sklearn.linear_model import LogisticRegression
    X = embed([d["judul"] + ". " + d["teks"] for d in BENCH])
    y = [d["kategori"] for d in BENCH]
    clf = LogisticRegression(max_iter=2000, C=4.0)
    clf.fit(X, y)
    return clf


_ISTILAH = sorted(GLOSARIUM.items(), key=lambda kv: -len(kv[0]))
_KOREKSI = {
    r"\bavalanche(s)?\b": "landslide",
    r"\blandslides? of material\b": "landslide material",
}


def terapkan_glosarium(teks):
    hasil = teks
    dipakai = []
    for id_, en in _ISTILAH:
        pola = re.compile(r"\b" + re.escape(id_) + r"\b", re.IGNORECASE)
        if pola.search(hasil):
            hasil = pola.sub(en, hasil)
            dipakai.append((id_, en))
    return hasil, dipakai


def koreksi_pasca(teks):
    for pola, ganti in _KOREKSI.items():
        teks = re.sub(pola, ganti, teks, flags=re.IGNORECASE)
    return teks


def terjemah_id_en(teks, glosarium=True):
    if not glosarium:
        return nlp.terjemahkan(teks, "id-en"), []
    teks2, dipakai = terapkan_glosarium(teks)
    return koreksi_pasca(nlp.terjemahkan(teks2, "id-en")), dipakai


def terjemah_en_id(teks):
    kalimat = pecah_kalimat(teks)
    keluar = penerjemah_en_id()(kalimat, max_length=400) if kalimat else []
    return " ".join(k["translation_text"] for k in keluar)


_STOP_ID = set("yang dan di ke dari untuk dengan pada adalah ini itu dalam akan tidak juga sebagai oleh atau karena telah sudah serta bahwa tersebut".split())
_STOP_EN = set("the and of to in for with on is this that be will not also as by or because has have from which are was were its their".split())


def deteksi_bahasa(teks):
    kata = re.findall(r"[a-zA-Z]+", teks.lower())
    if not kata:
        return "id"
    sid = sum(k in _STOP_ID for k in kata)
    sen = sum(k in _STOP_EN for k in kata)
    return "en" if sen > sid else "id"


def pecah_kalimat(teks):
    teks = re.sub(r"\s+", " ", teks).strip()
    bagian = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"“(])", teks)
    return [b.strip() for b in bagian if len(b.strip()) > 25]


def baca_pdf(path, maks_halaman=None):
    from pypdf import PdfReader
    reader = PdfReader(path)
    halaman = []
    for i, page in enumerate(reader.pages):
        if maks_halaman and i >= maks_halaman:
            break
        try:
            t = page.extract_text() or ""
        except Exception:
            t = ""
        t = re.sub(r"[ \t]+", " ", t)
        t = re.sub(r"\n{2,}", "\n", t).strip()
        halaman.append({"halaman": i + 1, "teks": t})
    return halaman


def potong_passage(halaman, kata_per_passage=110, overlap=30):
    passage = []
    for h in halaman:
        kata = h["teks"].split()
        if not kata:
            continue
        langkah = max(1, kata_per_passage - overlap)
        for mulai in range(0, len(kata), langkah):
            potong = kata[mulai:mulai + kata_per_passage]
            if len(potong) < 15 and mulai > 0:
                break
            passage.append({"halaman": h["halaman"], "teks": " ".join(potong)})
    return passage


class IndeksDokumen:
    def __init__(self, halaman):
        self.halaman = halaman
        self.passage = potong_passage(halaman)
        self.vektor = embed([p["teks"] for p in self.passage]) if self.passage else np.zeros((0, 384))
        self.teks_penuh = "\n".join(h["teks"] for h in halaman)

    def cari(self, pertanyaan, k=3):
        if not self.passage:
            return []
        q = embed([pertanyaan])[0]
        skor = self.vektor @ q
        kata_q = set(re.findall(r"[a-z0-9]{3,}", pertanyaan.lower()))
        bonus = np.array([len(kata_q & set(re.findall(r"[a-z0-9]{3,}", p["teks"].lower()))) for p in self.passage], dtype=float)
        skor = skor + 0.03 * bonus
        urut = np.argsort(-skor)[:k]
        return [dict(self.passage[i], skor=float(skor[i])) for i in urut]

    def tanya(self, pertanyaan, k=3):
        mulai = time.time()
        kandidat = self.cari(pertanyaan, k=k)
        t_cari = time.time() - mulai
        terbaik = None
        jejak = []
        for p in kandidat:
            try:
                r = qa_multi()(question=pertanyaan, context=p["teks"])
            except Exception:
                continue
            jejak.append({"halaman": p["halaman"], "skor_retrieval": p["skor"], "jawaban": r["answer"].strip(), "skor_qa": float(r["score"]),
                          "cuplikan": p["teks"][:150]})
            if terbaik is None or r["score"] > terbaik["skor"]:
                awal, akhir = r["start"], r["end"]
                cuplikan = p["teks"][max(0, awal - 120):min(len(p["teks"]), akhir + 120)]
                terbaik = {"jawaban": r["answer"].strip(), "skor": float(r["score"]), "halaman": p["halaman"], "cuplikan": cuplikan}
        if terbaik is None:
            terbaik = {"jawaban": "", "skor": 0.0, "halaman": None, "cuplikan": ""}
        terbaik["detik"] = time.time() - mulai
        terbaik["detik_retrieval"] = t_cari
        terbaik["jejak"] = jejak
        terbaik["jumlah_passage"] = len(self.passage)
        return terbaik

    def tanya_tanpa_retrieval(self, pertanyaan):
        mulai = time.time()
        r = qa_multi()(question=pertanyaan, context=self.teks_penuh, max_seq_len=384, doc_stride=128)
        jawaban = r["answer"].strip()
        halaman = None
        for h in self.halaman:
            if jawaban and jawaban in h["teks"]:
                halaman = h["halaman"]
                break
        return {"jawaban": jawaban, "skor": float(r["score"]), "halaman": halaman, "detik": time.time() - mulai}


RISIKO = {
    "tinggi": ["tewas", "meninggal", "korban jiwa", "fatal", "fatality", "fatalities", "longsor", "landslide", "runtuh", "collapse",
               "ledakan", "explosion", "kebocoran", "leak", "spill", "pencemaran", "pollution", "force majeure", "kahar"],
    "sedang": ["kecelakaan", "accident", "incident", "insiden", "luka", "injury", "injuries", "kebakaran", "fire", "protes", "protest",
               "blokade", "sanksi", "sanction", "penalty", "denda", "gugatan", "lawsuit", "penghentian", "suspension", "suspended",
               "evakuasi", "evacuat"],
    "rendah": ["penundaan", "delay", "delayed", "kerugian", "loss", "impairment", "penurunan", "decline", "risiko", "risk",
               "ketidakpastian", "uncertainty", "volatil", "volatility"],
}
BOBOT = {"tinggi": 3, "sedang": 2, "rendah": 1}


def radar_risiko(halaman, maks_temuan=12):
    temuan = []
    skor_hal = {}
    for h in halaman:
        for kal in pecah_kalimat(h["teks"]):
            kal_l = kal.lower()
            for tingkat, daftar in RISIKO.items():
                kena = [w for w in daftar if w in kal_l]
                if kena:
                    temuan.append({"halaman": h["halaman"], "tingkat": tingkat, "kata": ", ".join(sorted(set(kena))), "kalimat": kal[:260]})
                    skor_hal[h["halaman"]] = skor_hal.get(h["halaman"], 0) + BOBOT[tingkat]
                    break
    urut = {"tinggi": 0, "sedang": 1, "rendah": 2}
    temuan.sort(key=lambda t: (urut[t["tingkat"]], t["halaman"]))
    return temuan[:maks_temuan], skor_hal


INDIKATOR = [
    ("Penjualan / pendapatan", r"net sales|penjualan bersih|revenue|pendapatan"),
    ("Laba bersih", r"net income|net profit|laba bersih|profit for the period"),
    ("EBITDA", r"ebitda"),
    ("Produksi emas", r"\bgold\b.*\boz\b|ounces of gold|emas.*ons"),
    ("Produksi tembaga", r"copper|tembaga"),
    ("Katoda tembaga", r"cathode|katoda"),
    ("Utang", r"net debt|total debt|utang|liabilit"),
    ("Belanja modal", r"capex|capital expenditure|belanja modal"),
    ("Biaya per unit", r"unit .*cost|cash cost|biaya tunai|per tonne|per ton"),
    ("Panduan / target", r"guidance|target|panduan"),
]
_ANGKA = re.compile(r"(US\$\s?[\d.,]+\s?(?:million|billion|juta|miliar|M|B)?|Rp\s?[\d.,]+\s?(?:juta|miliar|triliun)?|[\d][\d.,]*\s?(?:%|persen|koz|oz|ounces|ons|Mlbs|lbs|dmt|tonnes|ton|tons|MW|x)\b)", re.IGNORECASE)


def angka_kunci(halaman, maks=14):
    hasil, terlihat = [], set()
    for label, pola in INDIKATOR:
        rx = re.compile(pola, re.IGNORECASE)
        for h in halaman:
            ketemu = False
            for kal in pecah_kalimat(h["teks"]):
                if rx.search(kal) and _ANGKA.search(kal):
                    nilai = ", ".join(dict.fromkeys(m.group(0).strip() for m in _ANGKA.finditer(kal)))
                    kunci = (label, nilai[:40])
                    if kunci in terlihat:
                        continue
                    terlihat.add(kunci)
                    hasil.append({"indikator": label, "nilai": nilai[:90], "halaman": h["halaman"], "kalimat": kal[:220]})
                    ketemu = True
                    break
            if ketemu:
                break
    return hasil[:maks]


def peta_halaman(halaman):
    isi = [h for h in halaman if len(h["teks"].split()) >= 20]
    if not isi:
        return []
    clf = klasifier_halaman()
    X = embed([h["teks"][:2000] for h in isi])
    prob = clf.predict_proba(X)
    kelas = list(clf.classes_)
    hasil = []
    for h, p in zip(isi, prob):
        j = int(np.argmax(p))
        hasil.append({"halaman": h["halaman"], "kategori": SINGKAT[kelas[j]], "keyakinan": float(p[j]),
                      "cuplikan": re.sub(r"\s+", " ", h["teks"])[:140]})
    return hasil


def ringkasan_eksekutif(halaman, n=5):
    kalimat = []
    for h in halaman:
        for k in pecah_kalimat(h["teks"]):
            if 8 <= len(k.split()) <= 60 and not re.search(r"\.{4,}|^\W*$", k):
                kalimat.append((h["halaman"], k))
    if not kalimat:
        return []
    X = embed([k for _, k in kalimat])
    pusat = X.mean(axis=0)
    pusat /= np.linalg.norm(pusat) + 1e-9
    skor = X @ pusat
    posisi = np.array([1.0 / (1 + 0.15 * (hal - 1)) for hal, _ in kalimat])
    skor = skor + 0.25 * posisi
    dipilih = []
    for i in np.argsort(-skor):
        if all(float(X[i] @ X[j]) < 0.8 for j in dipilih):
            dipilih.append(i)
        if len(dipilih) >= n:
            break
    dipilih.sort()
    return [{"halaman": kalimat[i][0], "kalimat": kalimat[i][1]} for i in dipilih]


def analisis_pdf(path, maks_halaman=20, terjemahkan=True):
    import os
    langkah = []

    def catat(judul, model, masukan, keluaran, t, contoh=""):
        langkah.append({"judul": judul, "model": model, "masukan": masukan, "keluaran": keluaran,
                        "detik": time.time() - t, "contoh": contoh})

    t0 = t = time.time()
    halaman = baca_pdf(path, maks_halaman)
    teks_semua = " ".join(h["teks"] for h in halaman)
    ukuran = os.path.getsize(path) / 1024
    contoh = re.sub(r"\s+", " ", halaman[0]["teks"])[:180] if halaman else ""
    catat("Ekstraksi teks PDF", "pypdf (PdfReader.extract_text)", f"{os.path.basename(path)} ({ukuran:,.0f} KB)",
          f"{len(halaman)} halaman, {len(teks_semua.split()):,} kata", t, contoh)

    t = time.time()
    bahasa = deteksi_bahasa(teks_semua)
    kata = re.findall(r"[a-zA-Z]+", teks_semua.lower())
    sid = sum(k in _STOP_ID for k in kata)
    sen = sum(k in _STOP_EN for k in kata)
    catat("Deteksi bahasa", "Aturan rasio stopword Indonesia vs Inggris", f"{len(kata):,} token kata",
          "Inggris" if bahasa == "en" else "Indonesia", t, f"stopword Inggris = {sen}, stopword Indonesia = {sid}")

    t = time.time()
    indeks = IndeksDokumen(halaman)
    dim = indeks.vektor.shape[1] if len(indeks.passage) else 384
    catat("Segmentasi passage + embedding", "paraphrase-multilingual-MiniLM-L12-v2", f"{len(halaman)} halaman",
          f"{len(indeks.passage)} passage, masing-masing vektor {dim} dimensi", t,
          "Setiap halaman dipotong menjadi passage ±110 kata (overlap 30 kata) yang tetap menyimpan nomor halaman, lalu diubah menjadi vektor makna agar bisa dicari lintas bahasa.")

    t = time.time()
    peta = peta_halaman(halaman)
    sebaran = {}
    for p in peta:
        sebaran[p["kategori"]] = sebaran.get(p["kategori"], 0) + 1
    catat("Klasifikasi tiap halaman", "Logistic Regression di atas embedding (dilatih 48 artikel MineBrief-Bench)", f"{len(peta)} halaman berteks",
          ", ".join(f"{k}: {v} hal." for k, v in sorted(sebaran.items(), key=lambda x: -x[1])), t,
          "Metode terbaik dari Eksperimen 1 (macro-F1 0,958); embedding multilingual membuatnya tetap bekerja pada halaman berbahasa Inggris.")

    t = time.time()
    n_kalimat = sum(len(pecah_kalimat(h["teks"])) for h in halaman)
    temuan, skor_hal = radar_risiko(halaman)
    tingkat = tingkat_risiko(skor_hal)
    catat("Radar risiko", "Kamus kata risiko dua bahasa dengan bobot tinggi=3, sedang=2, rendah=1", f"{n_kalimat:,} kalimat",
          f"{len(temuan)} kalimat ditandai, skor total {sum(skor_hal.values())} sehingga tingkat {tingkat}", t,
          (f"hal. {temuan[0]['halaman']}: " + temuan[0]["kalimat"][:150]) if temuan else "Tidak ada kata risiko.")

    t = time.time()
    angka = angka_kunci(halaman)
    catat("Ekstraksi angka kunci", "Regex indikator keuangan/operasional + satuan (US$, ton, oz, %, MW)", f"{len(INDIKATOR)} pola indikator",
          f"{len(angka)} indikator ditemukan", t, "; ".join(f"{a['indikator']} (hal. {a['halaman']})" for a in angka[:4]))

    t = time.time()
    ringkas = ringkasan_eksekutif(halaman)
    teks_ringkas = " ".join(r["kalimat"] for r in ringkas)
    catat("Ringkasan eksekutif ekstraktif", "Skor kedekatan ke pusat makna dokumen (embedding) + bobot posisi + penyaring redundansi",
          f"{n_kalimat:,} kandidat kalimat", f"{len(ringkas)} kalimat terpilih dari halaman " + ", ".join(str(x) for x in sorted({r["halaman"] for r in ringkas})), t,
          ringkas[0]["kalimat"][:160] if ringkas else "")

    t = time.time()
    if terjemahkan and teks_ringkas:
        if bahasa == "en":
            versi_id, versi_en = terjemah_en_id(teks_ringkas), teks_ringkas
            model_t, arah, hasil_t = MODEL_EN_ID, "Inggris -> Indonesia", versi_id
        else:
            versi_id, versi_en = teks_ringkas, terjemah_id_en(teks_ringkas)[0]
            model_t, arah, hasil_t = "Helsinki-NLP/opus-mt-id-en + glosarium 29 istilah", "Indonesia -> Inggris", versi_en
        catat("Terjemahan dua bahasa", model_t, f"ringkasan {len(teks_ringkas.split())} kata ({arah})", f"{len(hasil_t.split())} kata", t, hasil_t[:160])
    else:
        versi_id = versi_en = teks_ringkas

    langkah.append({"judul": "Indeks tanya-jawab siap", "model": "Retrieval embedding top-3 + deepset/xlm-roberta-base-squad2",
                    "masukan": "pertanyaan pengguna (boleh bahasa Indonesia)", "keluaran": "jawaban + nomor halaman + cuplikan sumber",
                    "detik": 0.0, "contoh": "Ajukan pertanyaan di bagian bawah untuk melihat alur tanya-jawab."})
    return {
        "jumlah_halaman": len(halaman),
        "jumlah_kata": len(teks_semua.split()),
        "bahasa": "Inggris" if bahasa == "en" else "Indonesia",
        "ringkasan": ringkas,
        "ringkasan_id": versi_id,
        "ringkasan_en": versi_en,
        "peta": peta,
        "risiko": temuan,
        "skor_risiko_halaman": skor_hal,
        "angka": angka,
        "indeks": indeks,
        "langkah": langkah,
        "detik": time.time() - t0,
    }


def tingkat_risiko(skor_hal):
    total = sum(skor_hal.values())
    if total >= 12:
        return "TINGGI"
    if total >= 5:
        return "SEDANG"
    return "RENDAH"
