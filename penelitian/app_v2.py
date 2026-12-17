import os
import json
import html
import base64
import tempfile
import datetime

import pandas as pd
import gradio as gr

import nlp_pipeline as nlp
import agent
import mb_core as core
from mb_data import BENCH, SINGKAT, KATEGORI, PDF_AMMAN

VERSI_GRADIO = int(gr.__version__.split(".")[0])
LOGO_URL = "https://www.amman.co.id/assets/logo-amman-1326d9e51ac0ffe53dc6956cc15ff5c877db72a9afa86af0336721b9f08b2046.png"
FOLDER_HASIL = "hasil"
WARNA_KATEGORI = {"Produksi": "#3b82f6", "K3": "#ef4444", "Harga & Pasar": "#d4a017", "Regulasi": "#8b5cf6",
                  "Lingkungan-Sosial": "#10b981", "Korporasi": "#06b6d4"}
WARNA_RISIKO = {"tinggi": "#ef4444", "sedang": "#f59e0b", "rendah": "#64748b", "TINGGI": "#ef4444", "SEDANG": "#f59e0b", "RENDAH": "#10b981"}


def _logo():
    try:
        import requests
        r = requests.get(LOGO_URL, timeout=15, headers={"User-Agent": "Mozilla/5.0"})
        r.raise_for_status()
        return "data:image/png;base64," + base64.b64encode(r.content).decode()
    except Exception:
        return LOGO_URL


def _gif():
    for path in ["arsitektur_minebrief.gif", "/content/arsitektur_minebrief.gif"]:
        if os.path.exists(path):
            with open(path, "rb") as f:
                return "data:image/gif;base64," + base64.b64encode(f.read()).decode()
    return ""


CSS = """
.gradio-container {max-width: 1320px !important; margin: auto;}
.mb-hero {display:flex; align-items:center; gap:22px; padding:18px 24px; border-radius:16px;
  background: linear-gradient(120deg,#0b1220 0%,#13213b 55%,#3a2c07 100%); border:1px solid #2a3a57;}
.mb-logo {background:#fff; border-radius:12px; padding:10px 14px; display:flex; align-items:center;}
.mb-logo img {height:52px; width:auto;}
.mb-title {font-size:28px; font-weight:800; color:#f8fafc; letter-spacing:.3px;}
.mb-title span {color:#e8b923;}
.mb-sub {font-size:14px; color:#cbd5e1; margin-top:2px;}
.mb-chips {margin-top:10px; display:flex; flex-wrap:wrap; gap:6px;}
.mb-chip {font-size:11.5px; padding:3px 10px; border-radius:999px; border:1px solid #e8b92366; color:#fde68a; background:#e8b92314;}
.mb-note {font-size:11px; color:#94a3b8; margin-top:6px;}
.mb-kpis {display:grid; grid-template-columns:repeat(5,1fr); gap:10px;}
.mb-kpi {border-radius:12px; padding:12px 14px; background:#0f172a; border:1px solid #1e293b;}
.mb-kpi .v {font-size:22px; font-weight:800; color:#f8fafc;}
.mb-kpi .l {font-size:11.5px; color:#94a3b8; text-transform:uppercase; letter-spacing:.5px;}
.mb-card {border-radius:12px; padding:14px 16px; background:#0f172a; border:1px solid #1e293b; color:#e2e8f0; line-height:1.55;}
.mb-card h4 {margin:0 0 6px 0; color:#e8b923; font-size:13px; text-transform:uppercase; letter-spacing:.6px;}
.mb-pg {display:inline-block; font-size:10.5px; padding:1px 7px; border-radius:6px; background:#1e293b; color:#93c5fd; margin-left:4px;}
.mb-strip {display:flex; gap:4px; flex-wrap:wrap;}
.mb-cell {min-width:58px; padding:6px 6px; border-radius:8px; color:#fff; font-size:11px; text-align:center;}
.mb-cell b {display:block; font-size:13px;}
.mb-legend {display:flex; flex-wrap:wrap; gap:10px; font-size:11.5px; color:#cbd5e1; margin-top:8px;}
.mb-dot {display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:4px; vertical-align:middle;}
.mb-bar {height:9px; border-radius:6px; background:#1e293b; overflow:hidden; margin:3px 0 8px 0;}
.mb-bar div {height:100%; background:linear-gradient(90deg,#e8b923,#f59e0b);}
.mb-answer {font-size:20px; font-weight:800; color:#fde68a;}
.mb-badge {display:inline-block; padding:3px 10px; border-radius:999px; font-weight:700; font-size:12px; color:#0b1220;}
.mb-pipe {display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:4px 0 14px 0;}
.mb-pipe span.n {padding:6px 10px; border-radius:8px; background:#13213b; border:1px solid #2a3a57; color:#e2e8f0; font-size:12px; animation:mbIn .5s ease both;}
.mb-pipe span.a {color:#e8b923; font-weight:800;}
.mb-flow {position:relative; margin-left:16px; padding-left:26px; border-left:2px dashed #e8b92355;}
.mb-step {position:relative; margin-bottom:12px; border-radius:12px; padding:12px 14px; background:#0f172a; border:1px solid #1e293b; animation:mbIn .55s ease both;}
.mb-step .no {position:absolute; left:-42px; top:10px; width:30px; height:30px; border-radius:50%; background:linear-gradient(135deg,#e8b923,#f59e0b);
  color:#0b1220; font-weight:800; display:flex; align-items:center; justify-content:center; box-shadow:0 0 0 4px #0b1220;}
.mb-step .jd {font-weight:800; color:#f8fafc; font-size:14.5px;}
.mb-step .wk {float:right; font-size:11.5px; color:#fde68a; background:#e8b92318; border:1px solid #e8b92355; border-radius:999px; padding:1px 9px;}
.mb-step .md {font-size:12px; color:#93c5fd; margin:2px 0 8px 0;}
.mb-io {display:grid; grid-template-columns:1fr 26px 1fr; gap:6px; align-items:center;}
.mb-io div.k {background:#111c31; border:1px solid #1e293b; border-radius:8px; padding:7px 9px; font-size:12.5px; color:#cbd5e1;}
.mb-io div.k b {display:block; font-size:10.5px; color:#94a3b8; text-transform:uppercase; letter-spacing:.5px;}
.mb-io div.p {text-align:center; color:#e8b923; font-weight:800;}
.mb-ex {margin-top:8px; font-size:12px; color:#94a3b8; border-left:3px solid #334155; padding-left:8px;}
.mb-cand {display:grid; grid-template-columns:repeat(3,1fr); gap:8px;}
.mb-cand > div {border-radius:10px; padding:9px 10px; background:#111c31; border:1px solid #1e293b; font-size:12px; color:#cbd5e1;}
.mb-cand > div.win {border:1px solid #e8b923; box-shadow:0 0 0 1px #e8b92355 inset;}
@keyframes mbIn {from {opacity:0; transform:translateY(8px);} to {opacity:1; transform:none;}}
"""


def header_html():
    chips = ["Upload PDF laporan", "Ringkasan eksekutif ID + EN", "Peta halaman", "Radar risiko", "Angka kunci",
             "Tanya-jawab + nomor halaman", "Glosarium istilah tambang", "Agen router dua tingkat"]
    return f"""
<div class="mb-hero">
  <div class="mb-logo"><img src="{_logo()}" alt="AMMAN"></div>
  <div>
    <div class="mb-title">MineBrief <span>ID</span></div>
    <div class="mb-sub">Sistem agentic berbasis model bahasa Indonesia untuk klasifikasi risiko, peringkasan, dan tanya-jawab laporan pertambangan</div>
    <div class="mb-sub" style="font-size:12.5px;color:#94a3b8">Studi kasus: PT Amman Mineral Internasional Tbk &middot; Batu Hijau &amp; Smelter Sumbawa Barat</div>
    <div class="mb-chips">{''.join(f'<span class="mb-chip">{c}</span>' for c in chips)}</div>
  </div>
</div>
<div class="mb-note">Logo milik PT Amman Mineral Internasional Tbk, dipakai untuk keperluan akademik (UAS S-2 NLP). Proyek ini tidak berafiliasi dengan perusahaan.</div>
"""


LATAR = """
**Latar belakang.** Sepanjang 2026 industri tambang emas-tembaga bergerak sangat cepat: harga emas menembus US$5.000/ons pada Januari lalu turun ke kisaran US$3.600-an setelah The Fed menaikkan suku bunga pada Desember; relaksasi ekspor konsentrat berakhir April 2026; dan smelter AMMAN berkapasitas 900 ribu ton konsentrat/tahun beroperasi penuh sejak Juni 2026. Analis harus membaca berita dan laporan perusahaan yang panjang, sebagian berbahasa Inggris, lalu melaporkannya dengan cepat.

**Rumusan masalah.** (1) Metode klasifikasi apa yang paling efektif untuk berita tambang berbahasa Indonesia ketika data berlabel sangat sedikit? (2) Seberapa baik model ringkasan bahasa Indonesia pada domain tambang? (3) Apakah retrieval meningkatkan ketepatan tanya-jawab pada laporan PDF panjang? (4) Apakah glosarium domain memperbaiki terjemahan istilah tambang?

**Tujuan.** Membangun asisten agentic yang menganalisis berita dan laporan PDF (klasifikasi, radar risiko, ringkasan ID-EN, angka kunci, tanya-jawab bernomor halaman) dan mengevaluasinya melalui empat eksperimen pada MineBrief-Bench dan rilis kinerja AMMAN 9M 2026.

**Manfaat.** Mempercepat pemantauan isu produksi, K3, harga, regulasi, lingkungan, dan keuangan bagi perusahaan, analis, investor, dan regulator; serta menjadi rujukan akademik penerapan NLP bahasa Indonesia di domain pertambangan.
"""


def kpi_html(items):
    return '<div class="mb-kpis">' + "".join(f'<div class="mb-kpi"><div class="v">{v}</div><div class="l">{l}</div></div>' for l, v in items) + "</div>"


def peta_html(peta):
    if not peta:
        return '<div class="mb-card">Tidak ada halaman berteks yang cukup panjang.</div>'
    sel = "".join(
        f'<div class="mb-cell" style="background:{WARNA_KATEGORI.get(p["kategori"], "#334155")};opacity:{0.55 + 0.45 * p["keyakinan"]:.2f}" '
        f'title="{html.escape(p["cuplikan"])}"><b>{p["halaman"]}</b>{p["kategori"]}</div>' for p in peta)
    legenda = "".join(f'<span><span class="mb-dot" style="background:{w}"></span>{k}</span>' for k, w in WARNA_KATEGORI.items())
    return f'<div class="mb-card"><h4>Peta isi per halaman</h4><div class="mb-strip">{sel}</div><div class="mb-legend">{legenda}</div></div>'


def flow_html(langkah):
    if not langkah:
        return ""
    alur = ["PDF", "Teks per halaman", "Deteksi bahasa", "Passage + embedding", "Klasifikasi halaman", "Radar risiko",
            "Angka kunci", "Ringkasan", "Terjemahan", "Brief + indeks QA"]
    pipa = '<span class="a">&rarr;</span>'.join(f'<span class="n" style="animation-delay:{i * 0.08:.2f}s">{a}</span>' for i, a in enumerate(alur))
    total = sum(l["detik"] for l in langkah)
    kartu = []
    for i, l in enumerate(langkah, 1):
        contoh = f'<div class="mb-ex">{html.escape(l["contoh"])}</div>' if l.get("contoh") else ""
        kartu.append(f"""<div class="mb-step" style="animation-delay:{i * 0.12:.2f}s"><div class="no">{i}</div>
<span class="wk">{l['detik']:.1f} dtk</span><div class="jd">{html.escape(l['judul'])}</div>
<div class="md">Model / metode: {html.escape(l['model'])}</div>
<div class="mb-io"><div class="k"><b>Masukan</b>{html.escape(l['masukan'])}</div><div class="p">&rarr;</div>
<div class="k"><b>Keluaran</b>{html.escape(l['keluaran'])}</div></div>{contoh}</div>""")
    return f"""<div class="mb-card"><h4>Alur kerja mesin untuk dokumen ini</h4>
<div style="font-size:12.5px;color:#94a3b8;margin-bottom:8px">Setiap tahap di bawah benar-benar dijalankan pada file yang Anda upload. Total waktu: {total:.1f} detik.</div>
<div class="mb-pipe">{pipa}</div><div class="mb-flow">{''.join(kartu)}</div></div>"""


def alur_qa_html(pertanyaan, r):
    kandidat = []
    for j in r.get("jejak", []):
        menang = j["halaman"] == r["halaman"] and j["jawaban"] == r["jawaban"]
        kandidat.append(f"""<div class="{'win' if menang else ''}"><b style="color:#fde68a">Halaman {j['halaman']}</b>
<div>Kemiripan makna: {j['skor_retrieval']:.2f}</div><div>Jawaban kandidat: <b>{html.escape(j['jawaban'][:60])}</b></div>
<div>Keyakinan QA: {j['skor_qa']:.0%}{' &#10004; dipilih' if menang else ''}</div>
<div style="margin-top:4px;color:#94a3b8">{html.escape(j['cuplikan'])}&hellip;</div></div>""")
    langkah = [
        ("Pertanyaan diubah menjadi vektor", "paraphrase-multilingual-MiniLM-L12-v2", html.escape(pertanyaan), "vektor 384 dimensi"),
        ("Pencarian passage paling relevan", "Kemiripan kosinus + bonus kata yang sama",
         f"{r.get('jumlah_passage', 0)} passage dokumen", f"3 passage teratas ({r.get('detik_retrieval', 0):.2f} dtk)"),
        ("Ekstraksi jawaban dari tiap passage", "deepset/xlm-roberta-base-squad2 (QA ekstraktif multibahasa)", "3 passage", "3 jawaban kandidat + skor keyakinan"),
        ("Pemilihan jawaban akhir", "Skor keyakinan tertinggi", "3 kandidat", f"{html.escape(r['jawaban'])} (halaman {r['halaman']})"),
    ]
    kartu = "".join(f"""<div class="mb-step" style="animation-delay:{i * 0.12:.2f}s"><div class="no">{i}</div><div class="jd">{a}</div>
<div class="md">Model / metode: {b}</div><div class="mb-io"><div class="k"><b>Masukan</b>{c}</div><div class="p">&rarr;</div><div class="k"><b>Keluaran</b>{d}</div></div>
{('<div class="mb-cand" style="margin-top:8px">' + ''.join(kandidat) + '</div>') if i == 3 else ''}</div>""" for i, (a, b, c, d) in enumerate(langkah, 1))
    return f'<div class="mb-card" style="margin-top:10px"><h4>Alur kerja mesin untuk pertanyaan ini</h4><div class="mb-flow">{kartu}</div></div>'


def ringkasan_html(hasil):
    poin = "".join(f'<li>{html.escape(r["kalimat"])} <span class="mb-pg">hal. {r["halaman"]}</span></li>' for r in hasil["ringkasan"])
    return f"""
<div class="mb-card"><h4>Ringkasan eksekutif (ekstraktif, dokumen {hasil['bahasa']})</h4><ul style="margin:0 0 0 18px">{poin}</ul></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
  <div class="mb-card"><h4>Versi Bahasa Indonesia</h4>{html.escape(hasil['ringkasan_id'])}</div>
  <div class="mb-card"><h4>English version</h4>{html.escape(hasil['ringkasan_en'])}</div>
</div>"""


def laporan_html(nama, hasil):
    baris_r = "".join(f"<tr><td>{t['halaman']}</td><td>{t['tingkat']}</td><td>{html.escape(t['kata'])}</td><td>{html.escape(t['kalimat'])}</td></tr>" for t in hasil["risiko"])
    baris_a = "".join(f"<tr><td>{html.escape(a['indikator'])}</td><td>{html.escape(a['nilai'])}</td><td>{a['halaman']}</td></tr>" for a in hasil["angka"])
    baris_p = "".join(f"<tr><td>{p['halaman']}</td><td>{p['kategori']}</td><td>{p['keyakinan']:.0%}</td></tr>" for p in hasil["peta"])
    isi = f"""<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>MineBrief ID - {html.escape(nama)}</title>
<style>body{{font-family:Arial,sans-serif;max-width:900px;margin:30px auto;color:#0f172a;line-height:1.5}}h1{{color:#a16207}}
table{{border-collapse:collapse;width:100%;font-size:13px;margin-bottom:18px}}td,th{{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}}th{{background:#f1f5f9}}</style></head><body>
<h1>MineBrief ID &mdash; Brief Laporan</h1><p><b>Dokumen:</b> {html.escape(nama)}<br><b>Dibuat:</b> {datetime.datetime.now():%d %B %Y %H:%M}<br>
<b>Halaman dianalisis:</b> {hasil['jumlah_halaman']} &middot; <b>Bahasa:</b> {hasil['bahasa']} &middot; <b>Tingkat risiko:</b> {core.tingkat_risiko(hasil['skor_risiko_halaman'])}</p>
<h2>Ringkasan eksekutif</h2><p>{html.escape(hasil['ringkasan_id'])}</p><h2>Executive summary</h2><p>{html.escape(hasil['ringkasan_en'])}</p>
<h2>Angka kunci</h2><table><tr><th>Indikator</th><th>Nilai</th><th>Hal.</th></tr>{baris_a}</table>
<h2>Radar risiko</h2><table><tr><th>Hal.</th><th>Tingkat</th><th>Kata kunci</th><th>Kalimat</th></tr>{baris_r}</table>
<h2>Peta isi halaman</h2><table><tr><th>Hal.</th><th>Kategori</th><th>Keyakinan</th></tr>{baris_p}</table>
<p style="font-size:11px;color:#64748b">Dihasilkan otomatis oleh MineBrief ID (UAS S-2 NLP). Verifikasi angka dengan dokumen sumber.</p></body></html>"""
    path = os.path.join(tempfile.gettempdir(), "MineBrief_Brief_Laporan.html")
    with open(path, "w", encoding="utf-8") as f:
        f.write(isi)
    return path


def proses_pdf(file, maks_halaman, progress=gr.Progress()):
    if file is None:
        raise gr.Error("Upload file PDF terlebih dahulu, atau klik 'Pakai contoh: rilis kinerja AMMAN 9M 2026'.")
    path = file if isinstance(file, str) else file.name
    progress(0.1, desc="Membaca PDF dan menyusun indeks")
    hasil = core.analisis_pdf(path, maks_halaman=int(maks_halaman))
    progress(0.9, desc="Menyusun tampilan")
    tingkat = core.tingkat_risiko(hasil["skor_risiko_halaman"])
    kpi = kpi_html([("Halaman", hasil["jumlah_halaman"]), ("Kata", f"{hasil['jumlah_kata']:,}".replace(",", ".")),
                    ("Bahasa", hasil["bahasa"]),
                    ("Tingkat risiko", f'<span class="mb-badge" style="background:{WARNA_RISIKO[tingkat]}">{tingkat}</span>'),
                    ("Waktu proses", f"{hasil['detik']:.0f} dtk")])
    risiko = pd.DataFrame([{"Hal.": t["halaman"], "Tingkat": t["tingkat"].upper(), "Kata kunci": t["kata"], "Kalimat": t["kalimat"]} for t in hasil["risiko"]]) \
        if hasil["risiko"] else pd.DataFrame([{"Info": "Tidak ada kata risiko yang terdeteksi."}])
    angka = pd.DataFrame([{"Indikator": a["indikator"], "Nilai": a["nilai"], "Hal.": a["halaman"], "Kalimat sumber": a["kalimat"]} for a in hasil["angka"]]) \
        if hasil["angka"] else pd.DataFrame([{"Info": "Tidak ada angka kunci yang terdeteksi."}])
    nama = os.path.basename(path)
    return kpi, flow_html(hasil.get("langkah")), ringkasan_html(hasil), peta_html(hasil["peta"]), risiko, angka, laporan_html(nama, hasil), hasil["indeks"], \
        f'<div class="mb-card">Dokumen <b>{html.escape(nama)}</b> siap ditanya. Pertanyaan boleh dalam bahasa Indonesia walaupun dokumennya berbahasa Inggris.</div>'


def contoh_pdf():
    import mb_eksperimen as eks
    try:
        return eks.unduh_pdf_amman()
    except Exception as e:
        raise gr.Error(f"Gagal mengunduh PDF contoh: {e}. Silakan upload PDF secara manual.")


def tanya_pdf(pertanyaan, indeks):
    if indeks is None:
        return '<div class="mb-card">Analisis PDF dulu sebelum bertanya.</div>'
    if not pertanyaan or not pertanyaan.strip():
        return '<div class="mb-card">Tulis pertanyaan terlebih dahulu.</div>'
    r = indeks.tanya(pertanyaan.strip())
    if not r["jawaban"]:
        return '<div class="mb-card">Jawaban tidak ditemukan di dokumen.</div>'
    cup = html.escape(r["cuplikan"]).replace(html.escape(r["jawaban"]), f"<mark>{html.escape(r['jawaban'])}</mark>", 1)
    return f"""<div class="mb-card"><h4>Jawaban</h4><div class="mb-answer">{html.escape(r['jawaban'])}</div>
<div style="margin-top:6px">Sumber: <span class="mb-pg">halaman {r['halaman']}</span> &middot; keyakinan {r['skor']:.0%} &middot; {r['detik']:.1f} detik</div>
<div style="margin-top:10px;font-size:13px;color:#cbd5e1">&hellip;{cup}&hellip;</div></div>""" + alur_qa_html(pertanyaan.strip(), r)


def daftar_artikel():
    return [f"{SINGKAT[d['kategori']]} | {d['judul']}" for d in BENCH]


def pilih_artikel(label):
    for d in BENCH:
        if label and label.endswith(d["judul"]):
            return d["judul"] + ". " + d["teks"]
    return ""


def analisis_berita(teks):
    if not teks or len(teks.split()) < 15:
        raise gr.Error("Tempel teks berita minimal 15 kata.")
    k = nlp.klasifikasi(teks)
    ringkas = nlp.ringkas(teks)
    en_dasar = nlp.terjemahkan(ringkas, "id-en")
    en_glos, dipakai = core.terjemah_id_en(ringkas, glosarium=True)
    batang = "".join(f'<div style="display:flex;justify-content:space-between;font-size:13px"><span>{html.escape(x["label"])}</span><b>{x["skor"]:.0%}</b></div>'
                     f'<div class="mb-bar"><div style="width:{x["skor"] * 100:.0f}%"></div></div>' for x in k["kategori"])
    pr = k["prioritas"]
    risiko = ", ".join(k["risiko"]) if k["risiko"] else "tidak ada"
    istilah = ", ".join(f"{a} &rarr; {b}" for a, b in dipakai) if dipakai else "tidak ada istilah glosarium di ringkasan"
    return f"""
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
<div class="mb-card"><h4>Kategori (zero-shot mDeBERTa)</h4>{batang}</div>
<div class="mb-card"><h4>Prioritas risiko</h4><span class="mb-badge" style="background:{WARNA_RISIKO.get(pr, '#64748b')}">{pr}</span>
<div style="margin-top:8px">Kata risiko: <b>{html.escape(risiko)}</b></div>
<div style="margin-top:8px;font-size:12.5px;color:#94a3b8">Rasio kompresi ringkasan: {len(ringkas) / max(1, len(teks)):.0%}</div></div>
</div>
<div class="mb-card" style="margin-top:10px"><h4>Ringkasan (bert2bert)</h4>{html.escape(ringkas)}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
<div class="mb-card"><h4>Terjemahan tanpa glosarium</h4>{html.escape(en_dasar)}</div>
<div class="mb-card"><h4>Terjemahan + glosarium tambang</h4>{html.escape(en_glos)}<div style="margin-top:6px;font-size:12px;color:#94a3b8">Istilah: {istilah}</div></div>
</div>"""


def tanya_berita(pertanyaan, teks):
    if not teks or not pertanyaan:
        return '<div class="mb-card">Isi teks berita dan pertanyaan.</div>'
    r = nlp.tanya_jawab(pertanyaan, teks)
    return f'<div class="mb-card"><h4>Jawaban (IndoBERT-QA)</h4><div class="mb-answer">{html.escape(r["jawaban"])}</div><div>keyakinan {r["skor"]:.0%}</div></div>'


def _pesan(peran, isi):
    return {"role": peran, "content": isi}


def chat_agen(pesan, riwayat, teks):
    riwayat = riwayat or []
    if not pesan:
        return riwayat, ""
    if not teks or len(teks.split()) < 15:
        riwayat = riwayat + [_pesan("user", pesan), _pesan("assistant", "Pilih atau tempel teks berita di panel kiri terlebih dahulu.")]
        return riwayat, ""
    keluaran = agent.jalankan(pesan, teks)
    riwayat = riwayat + [_pesan("user", pesan), _pesan("assistant", agent.format_hasil(keluaran))]
    return riwayat, ""


def _baca_hasil():
    path = os.path.join(FOLDER_HASIL, "hasil_eksperimen.json")
    if not os.path.exists(path):
        return {}
    with open(path) as f:
        return json.load(f)


def hasil_penelitian():
    h = _baca_hasil()
    if not h:
        return "Hasil eksperimen belum tersedia. Jalankan bagian eksperimen di notebook terlebih dahulu.", None, None, None, None, None, None
    def df(k, kol=None):
        if k not in h:
            return None
        t = pd.DataFrame(h[k]["tabel"])
        return t[kol] if kol else t
    teks = []
    if "klasifikasi" in h:
        b = pd.DataFrame(h["klasifikasi"]["tabel"]).sort_values("Macro-F1", ascending=False).iloc[0]
        teks.append(f"**Eksperimen 1 - Klasifikasi** ({h['klasifikasi']['n_latih']} data latih, {h['klasifikasi']['n_uji']} data uji): metode terbaik **{b['Metode']}** dengan macro-F1 **{b['Macro-F1']:.3f}**.")
    if "ringkasan" in h:
        b = pd.DataFrame(h["ringkasan"]["tabel"]).sort_values("ROUGE-L", ascending=False).iloc[0]
        teks.append(f"**Eksperimen 2 - Ringkasan** ({h['ringkasan']['n']} dokumen beracuan): ROUGE-L tertinggi **{b['Model']}** ({b['ROUGE-L']:.3f}).")
    if "qa_pdf" in h:
        t = pd.DataFrame(h["qa_pdf"]["tabel"])
        teks.append(f"**Eksperimen 3 - QA laporan PDF** ({h['qa_pdf']['n']} pertanyaan, {h['qa_pdf']['halaman']} halaman): akurasi jawaban {t.iloc[0]['Akurasi jawaban']:.0%} tanpa retrieval vs **{t.iloc[1]['Akurasi jawaban']:.0%} dengan retrieval**.")
    if "glosarium" in h:
        t = pd.DataFrame(h["glosarium"]["tabel"])
        teks.append(f"**Eksperimen 4 - Glosarium** ({h['glosarium']['n_kalimat']} kalimat): akurasi istilah naik dari {t.iloc[0]['Akurasi istilah']:.0%} menjadi **{t.iloc[1]['Akurasi istilah']:.0%}**.")
    g1 = os.path.join(FOLDER_HASIL, "eksperimen1_klasifikasi.png")
    g2 = os.path.join(FOLDER_HASIL, "eksperimen_2_3_4.png")
    return "\n\n".join(teks), df("klasifikasi", ["Metode", "Data latih", "Akurasi", "Macro-F1", "Waktu (detik)"]), df("ringkasan"), df("qa_pdf"), df("glosarium"), \
        g1 if os.path.exists(g1) else None, g2 if os.path.exists(g2) else None


def arsitektur_html():
    gif = _gif()
    gambar = f'<img src="{gif}" style="width:100%;border-radius:12px">' if gif else ""
    return f"""<div class="mb-card">{gambar}
<h4 style="margin-top:12px">Alur sistem</h4>
<ol><li><b>Input</b>: berita (teks) atau laporan PDF.</li>
<li><b>Router intent dua tingkat</b>: kata kunci dulu, lalu zero-shot sebagai cadangan, untuk memilih tool.</li>
<li><b>Tool NLP</b>: klasifikasi zero-shot / embedding, ringkasan bert2bert, terjemahan opus-mt + glosarium, QA IndoBERT &amp; XLM-R dengan retrieval.</li>
<li><b>Output</b>: brief dua bahasa, radar risiko, angka kunci, jawaban bernomor halaman, dan laporan yang bisa diunduh.</li></ol></div>"""


def bangun():
    kw = {} if VERSI_GRADIO >= 6 else {"css": CSS, "theme": gr.themes.Soft(primary_hue="amber", neutral_hue="slate")}
    with gr.Blocks(title="MineBrief ID - AMMAN", **kw) as demo:
        gr.HTML(header_html())
        with gr.Accordion("Latar Belakang, Rumusan Masalah, Tujuan & Manfaat", open=False):
            gr.Markdown(LATAR)
        st_indeks = gr.State(None)
        with gr.Tabs():
            with gr.Tab("Analisis Laporan PDF"):
                with gr.Row():
                    with gr.Column(scale=1, min_width=300):
                        f_pdf = gr.File(label="Upload laporan PDF", file_types=[".pdf"], type="filepath")
                        b_contoh = gr.Button("Pakai contoh: rilis kinerja AMMAN 9M 2026")
                        s_hal = gr.Slider(3, 60, value=20, step=1, label="Maksimal halaman dianalisis")
                        b_analisis = gr.Button("Analisis dokumen", variant="primary")
                        f_unduh = gr.File(label="Unduh brief laporan (HTML)")
                    with gr.Column(scale=3):
                        o_kpi = gr.HTML()
                        with gr.Accordion("Alur kerja mesin (proses arsitektur untuk file yang di-upload)", open=True):
                            o_flow = gr.HTML('<div class="mb-card">Upload PDF lalu klik <b>Analisis dokumen</b>. Di sini akan tampil setiap tahap pemrosesan: model yang dipakai, masukan, keluaran, contoh data, dan waktunya.</div>')
                        o_ringkas = gr.HTML()
                        o_peta = gr.HTML()
                with gr.Row():
                    with gr.Column():
                        gr.Markdown("#### Radar risiko")
                        o_risiko = gr.Dataframe(wrap=True)
                    with gr.Column():
                        gr.Markdown("#### Angka kunci")
                        o_angka = gr.Dataframe(wrap=True)
                gr.Markdown("#### Tanya dokumen (jawaban disertai nomor halaman)")
                o_status = gr.HTML()
                with gr.Row():
                    t_q = gr.Textbox(label="Pertanyaan", placeholder="Contoh: Berapa laba bersih AMMAN pada 9M 2026?", scale=4)
                    b_q = gr.Button("Tanya", variant="primary", scale=1)
                gr.Examples([["Berapa laba bersih AMMAN pada 9M 2026?"], ["Berapa ton katoda tembaga yang diproduksi?"],
                             ["Kapan target keputusan investasi final proyek Elang?"], ["Berapa rasio net debt terhadap EBITDA?"]], inputs=[t_q])
                o_jawab = gr.HTML()
                b_contoh.click(contoh_pdf, outputs=f_pdf)
                b_analisis.click(proses_pdf, [f_pdf, s_hal], [o_kpi, o_flow, o_ringkas, o_peta, o_risiko, o_angka, f_unduh, st_indeks, o_status])
                b_q.click(tanya_pdf, [t_q, st_indeks], o_jawab)
                t_q.submit(tanya_pdf, [t_q, st_indeks], o_jawab)

            with gr.Tab("Analisis Berita"):
                with gr.Row():
                    with gr.Column(scale=2):
                        d_art = gr.Dropdown(daftar_artikel(), label="Artikel contoh (MineBrief-Bench, sintetis)")
                        t_art = gr.Textbox(label="Teks berita (boleh ditempel berita asli)", lines=12)
                        b_art = gr.Button("Buat brief", variant="primary")
                        with gr.Row():
                            t_qa = gr.Textbox(label="Tanya isi berita", scale=3)
                            b_qa = gr.Button("Tanya", scale=1)
                        o_qa = gr.HTML()
                    with gr.Column(scale=3):
                        o_art = gr.HTML()
                d_art.change(pilih_artikel, d_art, t_art)
                b_art.click(analisis_berita, t_art, o_art)
                b_qa.click(tanya_berita, [t_qa, t_art], o_qa)

            with gr.Tab("Agen"):
                with gr.Row():
                    with gr.Column(scale=2):
                        d_ag = gr.Dropdown(daftar_artikel(), label="Dokumen untuk agen")
                        t_ag = gr.Textbox(label="Teks dokumen", lines=12)
                    with gr.Column(scale=3):
                        kw_chat = {} if VERSI_GRADIO >= 6 else {"type": "messages"}
                        chat = gr.Chatbot(label="Percakapan dengan agen", height=430, **kw_chat)
                        with gr.Row():
                            t_cmd = gr.Textbox(label="Perintah bebas", placeholder="ringkas lalu terjemahkan / ini masuk kategori apa? / berapa korbannya?", scale=4)
                            b_cmd = gr.Button("Jalankan", variant="primary", scale=1)
                        gr.Examples([["ringkas lalu terjemahkan"], ["ini masuk kategori apa?"], ["buatkan versi bahasa inggrisnya"]], inputs=[t_cmd])
                d_ag.change(pilih_artikel, d_ag, t_ag)
                b_cmd.click(chat_agen, [t_cmd, chat, t_ag], [chat, t_cmd])
                t_cmd.submit(chat_agen, [t_cmd, chat, t_ag], [chat, t_cmd])

            with gr.Tab("Hasil Penelitian"):
                b_muat = gr.Button("Muat hasil eksperimen terbaru")
                o_teks = gr.Markdown()
                o_g1 = gr.Image(label="Eksperimen 1: klasifikasi", show_label=True)
                gr.Markdown("#### Eksperimen 1 - Klasifikasi berita (MineBrief-Bench)")
                o_t1 = gr.Dataframe()
                gr.Markdown("#### Eksperimen 2 - Ringkasan")
                o_t2 = gr.Dataframe()
                gr.Markdown("#### Eksperimen 3 - Tanya-jawab laporan PDF AMMAN")
                o_t3 = gr.Dataframe()
                gr.Markdown("#### Eksperimen 4 - Glosarium terjemahan")
                o_t4 = gr.Dataframe()
                o_g2 = gr.Image(label="Eksperimen 2-4")
                keluaran = [o_teks, o_t1, o_t2, o_t3, o_t4, o_g1, o_g2]
                b_muat.click(hasil_penelitian, outputs=keluaran)
                demo.load(hasil_penelitian, outputs=keluaran)

            with gr.Tab("Arsitektur"):
                gr.HTML(arsitektur_html())
    return demo


def jalankan(share=True):
    demo = bangun()
    kw = {"share": share}
    if VERSI_GRADIO >= 6:
        kw.update(css=CSS, theme=gr.themes.Soft(primary_hue="amber", neutral_hue="slate"))
    demo.queue().launch(**kw)
    return demo


if __name__ == "__main__":
    jalankan()
