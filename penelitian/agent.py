"""
MineBrief ID - Lapisan Agentic (Router Intent)
===============================================
Bagian "agentic" dari project: satu router kecil yang membaca perintah
user dalam bahasa alami, memutuskan task NLP mana yang harus dijalankan,
lalu memanggil fungsi yang sesuai di `nlp_pipeline.py`.

Router memakai dua tingkat keputusan:

  1. Rule-based (cepat, deterministik) - cocokkan kata kunci perintah.
  2. Zero-shot fallback - kalau tidak ada kata kunci yang cocok, intent
     ditentukan oleh model mDeBERTa zero-shot classification.

Desain ini sengaja dipilih supaya saat demo video alurnya bisa dijelaskan:
user cukup mengetik "tolong ringkas lalu terjemahkan", dan sistem sendiri
yang memilih urutan tool-nya - bukan user menekan tombol satu per satu.
"""

import nlp_pipeline as nlp

# ---------------------------------------------------------------------------
# Definisi intent
# ---------------------------------------------------------------------------

INTENT_RINGKAS = "ringkas"
INTENT_TERJEMAH = "terjemah"
INTENT_KLASIFIKASI = "klasifikasi"
INTENT_QA = "tanya_jawab"
INTENT_BRIEF = "brief_lengkap"

# Kata kunci rule-based per intent (lowercase).
KATA_KUNCI_INTENT = {
    INTENT_BRIEF: [
        "brief", "laporan lengkap", "semuanya", "full", "analisis lengkap",
        "proses semua", "olah semua",
    ],
    INTENT_RINGKAS: [
        "ringkas", "rangkum", "summary", "summarize", "intisari", "resume",
        "poin penting", "singkat",
    ],
    INTENT_TERJEMAH: [
        "terjemah", "translate", "inggris", "english", "bahasa inggris",
        "alih bahasa", "versi en",
    ],
    INTENT_KLASIFIKASI: [
        "kategori", "klasifikasi", "classify", "topik", "jenis berita",
        "prioritas", "risiko", "tag",
    ],
    INTENT_QA: [
        "siapa", "apa", "berapa", "kapan", "di mana", "dimana", "mengapa",
        "kenapa", "bagaimana", "jelaskan", "sebutkan", "?",
    ],
}

# Label bahasa alami untuk fallback zero-shot.
LABEL_ZEROSHOT = {
    "meringkas dokumen": INTENT_RINGKAS,
    "menerjemahkan teks ke bahasa inggris": INTENT_TERJEMAH,
    "menentukan kategori dan tingkat risiko dokumen": INTENT_KLASIFIKASI,
    "menjawab pertanyaan tentang isi dokumen": INTENT_QA,
}

AMBANG_ZEROSHOT = 0.45


# ---------------------------------------------------------------------------
# Deteksi intent
# ---------------------------------------------------------------------------

def deteksi_intent(perintah: str) -> dict:
    """Tentukan intent dari perintah user.

    Return: {"intent": str, "metode": "rule"|"zero-shot"|"default",
             "skor": float, "rantai": [intent, ...]}
    """
    teks = (perintah or "").strip().lower()
    if not teks:
        return {"intent": INTENT_BRIEF, "metode": "default", "skor": 1.0,
                "rantai": [INTENT_BRIEF]}

    # --- Tingkat 1: rule-based ---------------------------------------------
    cocok = []
    for intent, kata_list in KATA_KUNCI_INTENT.items():
        for kata in kata_list:
            if kata in teks:
                cocok.append(intent)
                break

    if INTENT_BRIEF in cocok:
        return {"intent": INTENT_BRIEF, "metode": "rule", "skor": 1.0,
                "rantai": [INTENT_BRIEF]}

    # Perintah gabungan, mis. "ringkas lalu terjemahkan"
    if INTENT_RINGKAS in cocok and INTENT_TERJEMAH in cocok:
        return {"intent": INTENT_BRIEF, "metode": "rule", "skor": 1.0,
                "rantai": [INTENT_RINGKAS, INTENT_TERJEMAH]}

    # Perintah task eksplisit menang atas kata tanya. Ini penting karena
    # kalimat seperti "ini masuk kategori apa?" mengandung kata tanya "apa"
    # sekaligus kata kunci task "kategori" - yang dimaksud user jelas
    # klasifikasi, bukan extractive QA.
    TASK_EKSPLISIT = (INTENT_RINGKAS, INTENT_TERJEMAH, INTENT_KLASIFIKASI)
    for prioritas in TASK_EKSPLISIT:
        if prioritas in cocok:
            return {"intent": prioritas, "metode": "rule", "skor": 1.0,
                    "rantai": [prioritas]}

    # Tidak ada task eksplisit: kalimat tanya diarahkan ke QA.
    if INTENT_QA in cocok:
        return {"intent": INTENT_QA, "metode": "rule", "skor": 1.0,
                "rantai": [INTENT_QA]}

    # --- Tingkat 2: zero-shot fallback -------------------------------------
    try:
        clf = nlp._load_classifier()
        hasil = clf(perintah, candidate_labels=list(LABEL_ZEROSHOT.keys()),
                    multi_label=False)
        label, skor = hasil["labels"][0], float(hasil["scores"][0])
        if skor >= AMBANG_ZEROSHOT:
            intent = LABEL_ZEROSHOT[label]
            return {"intent": intent, "metode": "zero-shot",
                    "skor": round(skor, 4), "rantai": [intent]}
    except Exception:
        pass

    return {"intent": INTENT_BRIEF, "metode": "default", "skor": 0.0,
            "rantai": [INTENT_BRIEF]}


# ---------------------------------------------------------------------------
# Eksekusi
# ---------------------------------------------------------------------------

def jalankan(perintah: str, dokumen: str) -> dict:
    """Router utama: deteksi intent -> panggil tool -> kembalikan hasil.

    Return: {"intent", "metode", "skor", "jejak": [...], "hasil": {...}}
    """
    info = deteksi_intent(perintah)
    intent = info["intent"]
    jejak = [f"router: intent='{intent}' via {info['metode']} (skor {info['skor']})"]
    hasil = {}

    if intent == INTENT_BRIEF:
        jejak.append("tool: klasifikasi() -> mDeBERTa zero-shot")
        jejak.append("tool: ringkas() -> bert2bert-indonesian-summarization")
        jejak.append("tool: terjemahkan() -> opus-mt-id-en")
        hasil = nlp.brief_lengkap(dokumen)

    elif intent == INTENT_RINGKAS:
        jejak.append("tool: ringkas() -> bert2bert-indonesian-summarization")
        hasil = {"ringkasan_id": nlp.ringkas(dokumen)}

    elif intent == INTENT_TERJEMAH:
        jejak.append("tool: terjemahkan() -> opus-mt-id-en")
        hasil = {"terjemahan": nlp.terjemahkan(dokumen, "id-en")}

    elif intent == INTENT_KLASIFIKASI:
        jejak.append("tool: klasifikasi() -> mDeBERTa zero-shot")
        hasil = nlp.klasifikasi(dokumen)

    elif intent == INTENT_QA:
        jejak.append("tool: tanya_jawab() -> Indobert-QA")
        hasil = nlp.tanya_jawab(perintah, dokumen)

    return {"intent": intent, "metode": info["metode"], "skor": info["skor"],
            "jejak": jejak, "hasil": hasil}


def format_hasil(keluaran: dict) -> str:
    """Rapikan output router jadi teks markdown untuk ditampilkan di UI."""
    h = keluaran.get("hasil", {})
    baris = [f"**Intent terdeteksi:** `{keluaran['intent']}` "
             f"({keluaran['metode']}, skor {keluaran['skor']})", ""]

    if "kategori" in h and h["kategori"]:
        baris.append("**Kategori:**")
        for k in h["kategori"]:
            baris.append(f"- {k['label']} — {k['skor']:.1%}")
        baris.append("")
    if "prioritas" in h:
        baris.append(f"**Prioritas risiko:** {h['prioritas']}")
        if h.get("risiko"):
            baris.append(f"**Kata kunci risiko:** {', '.join(h['risiko'])}")
        baris.append("")
    if "ringkasan_id" in h:
        baris.append("**Ringkasan (ID):**")
        baris.append(h["ringkasan_id"])
        baris.append("")
    if "ringkasan_en" in h:
        baris.append("**Summary (EN):**")
        baris.append(h["ringkasan_en"])
        baris.append("")
    if "terjemahan" in h:
        baris.append("**Terjemahan (EN):**")
        baris.append(h["terjemahan"])
        baris.append("")
    if "jawaban" in h:
        baris.append(f"**Jawaban:** {h['jawaban']}")
        baris.append(f"**Confidence:** {h.get('skor', 0):.1%}")
        baris.append("")
    if "rasio_kompresi" in h:
        baris.append(f"_Rasio kompresi: {h['rasio_kompresi']:.1%} dari panjang asli_")

    baris.append("")
    baris.append("**Jejak eksekusi:**")
    for j in keluaran.get("jejak", []):
        baris.append(f"- `{j}`")

    return "\n".join(baris)


if __name__ == "__main__":
    from sample_data import ARTIKEL

    dok = ARTIKEL[1]["teks"]
    for perintah in ["tolong ringkas lalu terjemahkan",
                     "ini kategorinya apa?",
                     "Berapa pekerja yang terjebak?"]:
        print("=" * 70)
        print("PERINTAH:", perintah)
        print(deteksi_intent(perintah))
