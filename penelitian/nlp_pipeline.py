"""
MineBrief ID - Lapisan Model NLP
=================================
Membungkus 4 task NLP dari HuggingFace untuk domain tambang emas:

  1. Summarization      -> cahya/bert2bert-indonesian-summarization
  2. Translation ID->EN -> Helsinki-NLP/opus-mt-id-en
  3. Zero-shot Classif. -> MoritzLaurer/mDeBERTa-v3-base-mnli-xnli
  4. Question Answering -> Rifky/Indobert-QA

Semua model di-load secara lazy (hanya saat pertama dipakai) dan
di-cache, supaya aplikasi tidak lambat saat start.
"""

from functools import lru_cache

import torch
from transformers import (
    AutoModelForSeq2SeqLM,
    AutoTokenizer,
    EncoderDecoderModel,
    pipeline,
)

# ---------------------------------------------------------------------------
# Konfigurasi
# ---------------------------------------------------------------------------

DEVICE = 0 if torch.cuda.is_available() else -1

MODEL_SUM_BERT2BERT = "cahya/bert2bert-indonesian-summarization"
MODEL_SUM_T5 = "cahya/t5-base-indonesian-summarization-cased"
MODEL_MT_ID_EN = "Helsinki-NLP/opus-mt-id-en"
MODEL_MT_EN_ID = "Helsinki-NLP/opus-mt-en-id"
MODEL_ZEROSHOT = "MoritzLaurer/mDeBERTa-v3-base-mnli-xnli"
MODEL_QA = "Rifky/Indobert-QA"

# Taksonomi berita/laporan tambang emas.
# Label ini yang membuat project "nyambung" ke domain pertambangan.
KATEGORI_TAMBANG = [
    "produksi dan eksplorasi tambang",
    "harga emas dan kondisi pasar",
    "regulasi, izin usaha pertambangan, dan kebijakan pemerintah",
    "kecelakaan kerja dan keselamatan pertambangan",
    "dampak lingkungan dan konflik sosial masyarakat",
    "aksi korporasi, investasi, dan keuangan perusahaan",
]

# Kata kunci risiko -> dipakai untuk flag prioritas pada laporan K3.
KATA_KUNCI_RISIKO = [
    "longsor", "runtuh", "ambruk", "meninggal", "korban", "tewas",
    "terjebak", "ledakan", "banjir", "kebakaran", "merkuri", "sianida",
    "pencemaran", "limbah", "ilegal", "peti", "tanpa izin", "demo",
    "mogok", "sengketa", "kebocoran", "tailing",
]

MAX_TOKEN_SUMMARIZER = 480  # bert2bert = BERT encoder, batas 512 token


# ---------------------------------------------------------------------------
# Loader model (lazy + cache)
# ---------------------------------------------------------------------------

@lru_cache(maxsize=2)
def _load_summarizer(model_name: str = MODEL_SUM_BERT2BERT):
    """Muat model ringkasan. Dimuat langsung (bukan pipeline) karena
    pipeline 'summarization' tidak lagi didukung di transformers v5."""
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    if "t5" in model_name.lower():
        model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
    else:
        # bert2bert memakai arsitektur EncoderDecoder
        tokenizer.bos_token = tokenizer.cls_token
        tokenizer.eos_token = tokenizer.sep_token
        model = EncoderDecoderModel.from_pretrained(model_name)
    model.eval()
    if DEVICE == 0:
        model = model.to("cuda")
    return tokenizer, model


@lru_cache(maxsize=2)
def _load_translator(arah: str = "id-en"):
    nama = MODEL_MT_ID_EN if arah == "id-en" else MODEL_MT_EN_ID
    return pipeline("translation", model=nama, device=DEVICE)


@lru_cache(maxsize=1)
def _load_classifier():
    return pipeline("zero-shot-classification", model=MODEL_ZEROSHOT, device=DEVICE)


@lru_cache(maxsize=1)
def _load_qa():
    return pipeline("question-answering", model=MODEL_QA, tokenizer=MODEL_QA, device=DEVICE)


# ---------------------------------------------------------------------------
# Util
# ---------------------------------------------------------------------------

def _potong_jadi_chunk(teks: str, tokenizer, maks_token: int = MAX_TOKEN_SUMMARIZER):
    """Pecah artikel panjang jadi beberapa bagian agar muat di encoder."""
    ids = tokenizer.encode(teks, add_special_tokens=False)
    if len(ids) <= maks_token:
        return [teks]
    chunks = []
    for i in range(0, len(ids), maks_token):
        chunks.append(tokenizer.decode(ids[i:i + maks_token], skip_special_tokens=True))
    return chunks


def _pecah_kalimat(teks: str, maks_char: int = 400):
    """Pecah teks per kalimat lalu gabung sampai < maks_char.
    Model Marian (terjemahan) punya batas panjang input."""
    kalimat = [k.strip() for k in teks.replace("\n", " ").split(". ") if k.strip()]
    hasil, buf = [], ""
    for k in kalimat:
        if not k.endswith("."):
            k += "."
        if len(buf) + len(k) + 1 <= maks_char:
            buf = (buf + " " + k).strip()
        else:
            if buf:
                hasil.append(buf)
            buf = k
    if buf:
        hasil.append(buf)
    return hasil or [teks]


# ---------------------------------------------------------------------------
# TASK 1 - Ringkasan
# ---------------------------------------------------------------------------

def ringkas(teks: str, model_name: str = MODEL_SUM_BERT2BERT,
            min_length: int = 30, max_length: int = 110) -> str:
    """Ringkas artikel/laporan tambang berbahasa Indonesia.

    Artikel panjang dipecah jadi beberapa chunk, tiap chunk diringkas,
    lalu hasilnya digabung (strategi map-reduce sederhana).
    """
    teks = (teks or "").strip()
    if len(teks) < 50:
        return "[Teks terlalu pendek untuk diringkas - minimal ~50 karakter]"

    tokenizer, model = _load_summarizer(model_name)
    chunks = _potong_jadi_chunk(teks, tokenizer)

    ringkasan_chunk = []
    for ch in chunks:
        inputs = tokenizer.encode(
            ch, return_tensors="pt", truncation=True, max_length=512
        )
        if DEVICE == 0:
            inputs = inputs.to("cuda")
        with torch.no_grad():
            out = model.generate(
                inputs,
                min_length=min_length,
                max_length=max_length,
                num_beams=6,
                repetition_penalty=2.5,
                length_penalty=1.0,
                early_stopping=True,
                no_repeat_ngram_size=3,
                use_cache=True,
            )
        ringkasan_chunk.append(
            tokenizer.decode(out[0], skip_special_tokens=True).strip()
        )

    gabungan = " ".join(ringkasan_chunk)

    # Kalau artikel sangat panjang (>3 chunk), ringkas ulang hasil gabungan
    # supaya outputnya tetap padat -> ini tahap "reduce".
    if len(ringkasan_chunk) > 3:
        return ringkas(gabungan, model_name, min_length, max_length)
    return gabungan


# ---------------------------------------------------------------------------
# TASK 2 - Terjemahan
# ---------------------------------------------------------------------------

def terjemahkan(teks: str, arah: str = "id-en") -> str:
    """Terjemahkan teks. arah: 'id-en' atau 'en-id'."""
    teks = (teks or "").strip()
    if not teks:
        return ""
    translator = _load_translator(arah)
    bagian = _pecah_kalimat(teks)
    hasil = [translator(b, max_length=512)[0]["translation_text"] for b in bagian]
    return " ".join(hasil)


# ---------------------------------------------------------------------------
# TASK 3 - Klasifikasi kategori + flag risiko
# ---------------------------------------------------------------------------

def klasifikasi(teks: str, labels=None, top_k: int = 3) -> dict:
    """Tentukan kategori laporan tambang + deteksi kata kunci risiko."""
    teks = (teks or "").strip()
    if not teks:
        return {"kategori": [], "risiko": [], "prioritas": "-"}

    labels = labels or KATEGORI_TAMBANG
    clf = _load_classifier()
    hasil = clf(teks[:2000], candidate_labels=labels, multi_label=False)

    kategori = [
        {"label": l, "skor": round(float(s), 4)}
        for l, s in zip(hasil["labels"][:top_k], hasil["scores"][:top_k])
    ]

    teks_lower = teks.lower()
    risiko = sorted({kw for kw in KATA_KUNCI_RISIKO if kw in teks_lower})

    if len(risiko) >= 3:
        prioritas = "TINGGI"
    elif risiko:
        prioritas = "SEDANG"
    else:
        prioritas = "RENDAH"

    return {"kategori": kategori, "risiko": risiko, "prioritas": prioritas}


# ---------------------------------------------------------------------------
# TASK 4 - Question Answering
# ---------------------------------------------------------------------------

def tanya_jawab(pertanyaan: str, konteks: str) -> dict:
    """Jawab pertanyaan berdasarkan isi artikel (extractive QA)."""
    if not (pertanyaan or "").strip() or not (konteks or "").strip():
        return {"jawaban": "[Pertanyaan atau konteks kosong]", "skor": 0.0}
    qa = _load_qa()
    hasil = qa({"question": pertanyaan.strip(), "context": konteks.strip()})
    jawaban = hasil.get("answer", "").strip()
    skor = round(float(hasil.get("score", 0.0)), 4)
    if not jawaban or skor < 0.01:
        jawaban = "[Jawaban tidak ditemukan dalam dokumen]"
    return {"jawaban": jawaban, "skor": skor}


# ---------------------------------------------------------------------------
# Pipeline penuh
# ---------------------------------------------------------------------------

def brief_lengkap(teks: str) -> dict:
    """Jalankan semua tahap: klasifikasi -> ringkas -> terjemah."""
    info = klasifikasi(teks)
    rk = ringkas(teks)
    en = terjemahkan(rk, "id-en")
    return {
        "kategori": info["kategori"],
        "risiko": info["risiko"],
        "prioritas": info["prioritas"],
        "ringkasan_id": rk,
        "ringkasan_en": en,
        "rasio_kompresi": round(len(rk) / max(len(teks), 1), 3),
    }


if __name__ == "__main__":
    from sample_data import ARTIKEL

    contoh = ARTIKEL[0]["teks"]
    print("=== KLASIFIKASI ===")
    print(klasifikasi(contoh))
    print("\n=== RINGKASAN ===")
    print(ringkas(contoh))
