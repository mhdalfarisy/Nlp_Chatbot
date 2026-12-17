// Halaman Chatbot: pilih dokumen, lalu mengobrol dengan agen.

import { computed, nextTick, reactive, ref, shallowRef, watch } from '../vendor/vue.js'
import { loadData, makeDocument, run } from './agent.js'
import { CATEGORY_COLORS, Icon, duration, percent } from './components.js'
import { batch, models } from './engine.js'
import { countWords } from './nlp.js'
import { MAX_PAGES, readPdf } from './pdf.js'

const STARTERS = {
  all: ['Berapa pekerja yang terjebak longsor?', 'Kenapa harga emas melemah?', 'Ringkas berita pencemaran sungai', 'Cari berita tentang royalti'],
  berita: ['Ringkas lalu terjemahkan', 'Seberapa besar risikonya?', 'Termasuk kategori apa?', 'Tampilkan angka kunci'],
  pdf: ['Buat brief lengkap', 'Tampilkan angka kunci', 'Radar risiko', 'Peta halaman'],
}

const Answer = {
  components: { Icon },
  props: { b: Object },
  emits: ['open'],
  setup: () => ({ percent }),
  template: `
    <div class="reply">
      <template v-if="b.sure"><p class="reply__answer">{{ b.hit }}</p><blockquote>{{ b.before }}<mark>{{ b.hit }}</mark>{{ b.after }}</blockquote></template>
      <template v-else><p>Saya tidak menemukan jawaban pasti. Bagian yang paling dekat dengan pertanyaan:</p><blockquote>{{ b.before }}</blockquote></template>
      <p class="reply__source"><icon name="file"/><button v-if="b.doc" type="button" class="link" @click="$emit('open', b.doc)">{{ b.source }}</button><span v-else>{{ b.source }}</span><span v-if="b.sure" class="chip">Keyakinan {{ percent(b.score) }}</span></p>
      <p v-if="b.sure && b.score < 0.2" class="muted">Keyakinannya rendah, jadi periksa dulu kalimat sumbernya.</p>
      <details><summary>Kandidat jawaban yang dibandingkan</summary>
        <ol class="candidates"><li v-for="(c, i) in b.candidates" :key="i"><b>{{ c.text || '(tidak ada)' }}</b><span>{{ c.source }}</span><small>Keyakinan {{ percent(c.score) }} · kemiripan {{ c.similarity.toFixed(2) }}</small></li></ol></details>
    </div>`,
}

const Block = {
  components: { Answer, Icon },
  props: { b: Object },
  emits: ['open', 'ask'],
  setup: () => ({ percent, CATEGORY_COLORS, RISK: { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' } }),
  template: `
    <p v-if="b.type === 'text'">{{ b.text }}</p>
    <p v-else-if="b.type === 'about'" class="reply__source"><icon name="file"/><span>{{ b.title }}</span></p>
    <answer v-else-if="b.type === 'answer'" :b="b" @open="$emit('open', $event)"/>
    <div v-else-if="b.type === 'help'" class="reply">
      <p>Saya bisa mengerjakan ini. Tulis dengan kalimat biasa, boleh digabung:</p>
      <ul class="help"><li v-for="[q, t] in [['Berapa pekerja yang terjebak longsor?', 'Tanya isi berita atau laporan'], ['Ringkas berita smelter lalu terjemahkan', 'Ringkasan dua bahasa'], ['Berita merkuri termasuk kategori apa?', 'Klasifikasi enam kategori'], ['Seberapa besar risiko di berita tailing?', 'Radar risiko'], ['Cari berita tentang royalti', 'Pencarian berita']]" :key="q"><button type="button" class="link" @click="$emit('ask', q)">{{ q }}</button><span>{{ t }}</span></li></ul>
      <p>Untuk dokumen sendiri, unggah PDF atau tempel teksnya di bagian Dokumen.</p></div>
    <ul v-else-if="b.type === 'news'" class="news"><li v-for="d in b.items" :key="d.id"><button type="button" @click="$emit('open', d)"><i :style="{ background: CATEGORY_COLORS[d.category] }"></i><span>{{ d.title }}<small>{{ d.category }}</small></span></button></li></ul>
    <div v-else-if="b.type === 'summary'" class="reply"><h3>{{ b.title }}</h3><ul class="points"><li v-for="s in b.items" :key="s.text">{{ s.text }}<small v-if="b.pdf"> hal. {{ s.page }}</small></li></ul></div>
    <div v-else-if="b.type === 'bilingual'" class="reply"><h3>{{ b.title }}</h3>
      <p v-if="b.fromSummary" class="muted">Dokumennya panjang, jadi yang diterjemahkan adalah ringkasannya.</p>
      <dl class="bilingual"><template v-for="s in b.items" :key="s.text"><dt>{{ s.text }}<small v-if="b.pdf"> hal. {{ s.page }}</small></dt><dd :lang="b.direction === 'id-en' ? 'en' : 'id'">{{ s.other }}</dd></template></dl>
      <p v-if="b.used.length" class="muted">Istilah dari glosarium: <template v-for="([a, c], i) in b.used" :key="a">{{ i ? ', ' : '' }}{{ a }} = <b>{{ c }}</b></template></p></div>
    <div v-else-if="b.type === 'category'" class="reply"><h3>Kategori: {{ b.items[0].label }}</h3>
      <ul class="bars"><li v-for="c in b.items" :key="c.label"><span>{{ c.label }}</span><i><b :style="{ width: c.p * 100 + '%' }"></b></i><em>{{ percent(c.p) }}</em></li></ul></div>
    <div v-else-if="b.type === 'map'" class="reply"><h3>Peta halaman</h3>
      <ol class="map"><li v-for="p in b.pages" :key="p.page" :style="{ '--c': CATEGORY_COLORS[p.label] }"><b>{{ p.page }}</b>{{ p.label }}</li></ol></div>
    <div v-else-if="b.type === 'risk'" class="reply"><h3>Tingkat risiko: <span :class="'risk risk--' + b.level.toLowerCase()">{{ b.level.toLowerCase() }}</span></h3>
      <p v-if="!b.found.length">Tidak ada kata risiko di dokumen ini.</p>
      <ul v-else class="risks"><li v-for="f in b.found.slice(0, 6)" :key="f.text"><span :class="'risk risk--' + f.level">{{ RISK[f.level] }}</span><div>{{ f.text }}<small>{{ b.pdf ? 'hal. ' + f.page + ' · ' : '' }}{{ f.words.join(', ') }}</small></div></li></ul>
      <p v-if="b.found.length > 6" class="muted">Dan {{ b.found.length - 6 }} kalimat lain.</p></div>
    <div v-else-if="b.type === 'numbers'" class="reply"><h3>Angka kunci</h3>
      <ul class="numbers"><li v-for="n in b.items" :key="n.text"><span>{{ n.label }}<small v-if="b.pdf">hal. {{ n.page }}</small></span><div><b>{{ n.values.slice(0, 4).join(' · ') }}</b><small>{{ n.text }}</small></div></li></ul></div>
    <p v-else-if="b.type === 'error'" class="alert"><icon name="warn"/><span>{{ b.text }}</span></p>`,
}

export const ChatView = {
  components: { Block, Icon },
  setup() {
    const news = shallowRef([])
    const scope = shallowRef(null)
    const memory = { last: null }
    const messages = reactive([{ id: 0, from: 'bot', steps: [], blocks: [{ type: 'text', text: 'Halo! Saya MineBrief. Tanyakan apa saja tentang 54 berita tambang contoh (isinya fiktif), atau unggah laporan PDF Anda sendiri.' }] }])
    const draft = ref(''), busy = ref(false), pasting = ref(false), pasted = ref(''), notice = ref('')
    const log = ref(), input = ref(), file = ref()

    loadData().then((d) => { news.value = d.news }, () => { notice.value = 'Berita contoh gagal dimuat. Muat ulang halaman ini.' })
    const groups = computed(() => Object.entries(Object.groupBy?.(news.value, (d) => d.category) ?? news.value.reduce((g, d) => ((g[d.category] ??= []).push(d), g), {})))
    const starters = computed(() => STARTERS[!scope.value ? 'all' : scope.value.kind === 'pdf' ? 'pdf' : 'berita'])
    const loading = computed(() => Object.values(models).find((m) => m.state === 'loading'))
    const progress = computed(() => {
      const m = loading.value
      if (m) return { label: `Mengunduh ${m.name}`, value: Math.min(1, m.bytes / 1e6 / m.mb), text: `${Math.round(Math.min(m.bytes / 1e6, m.mb))} / ${m.mb} MB` }
      return batch.total ? { label: 'Memproses', value: batch.done / batch.total, text: `${batch.done} / ${batch.total}` } : null
    })

    const toEnd = async () => { await nextTick(); log.value?.scrollTo({ top: log.value.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
    watch(() => [messages.length, messages.at(-1).blocks.length], toEnd)

    async function send(text = draft.value) {
      text = text.trim()
      if (!text || busy.value) return
      draft.value = ''
      if (input.value) input.value.style.height = ''
      messages.push({ id: messages.length, from: 'user', text: text.length > 400 ? text.slice(0, 400) + '…' : text })
      // Teks yang sangat panjang dianggap dokumen baru, bukan pertanyaan.
      if (countWords(text) > 80) return openDocument(makeDocument('teks', 'Teks tempelan', [{ page: 1, text }]), true)
      messages.push({ id: messages.length, from: 'bot', steps: [], blocks: [], busy: true })
      const reply = messages.at(-1)
      busy.value = true
      try {
        await run(text, scope.value, memory, reply)
      } catch (error) {
        console.error(error)
        const network = /fetch|load|network|Could not locate/i.test(error.message)
        reply.blocks.push({ type: 'error', text: network ? 'Model gagal diunduh. Periksa koneksi internet, lalu kirim ulang.' : error.message })
      }
      reply.busy = busy.value = false
      toEnd()
      if (matchMedia('(pointer: fine)').matches) nextTick(() => input.value?.focus())
    }

    function openDocument(doc, quiet) {
      scope.value = doc
      memory.last = null
      notice.value = ''
      if (!doc) return messages.push({ id: messages.length, from: 'bot', steps: [], blocks: [{ type: 'text', text: 'Sekarang saya mencari di semua berita contoh.' }] })
      const size = doc.kind === 'pdf' ? `${doc.pages.length} halaman${doc.total > doc.pages.length ? ` pertama dari ${doc.total}` : ''}, ` : ''
      messages.push({ id: messages.length, from: 'bot', steps: [], blocks: [{ type: 'text', text: `"${doc.title}" siap: ${size}${doc.words.toLocaleString('id-ID')} kata, bahasa ${doc.lang === 'en' ? 'Inggris' : 'Indonesia'}. Mau diapakan?` }] })
    }
    const choose = (e) => openDocument(news.value.find((d) => d.id === e.target.value) ?? null)

    async function upload(f) {
      if (!f || busy.value) return
      notice.value = ''
      busy.value = true
      try {
        const name = f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ')
        if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
          const { pages, total } = await readPdf(f, (n, count) => { notice.value = `Membaca halaman ${n} dari ${count}` })
          if (pages.reduce((n, p) => n + countWords(p.text), 0) < 30) throw new Error('PDF ini tidak memuat teks. Kemungkinan hasil pindai (gambar), jadi belum bisa dibaca.')
          openDocument(makeDocument('pdf', name, pages, total))
        } else if (/\.(txt|md)$/i.test(f.name) || f.type.startsWith('text/')) {
          const text = (await f.text()).trim()
          if (countWords(text) < 10) throw new Error('Isi filenya terlalu pendek.')
          openDocument(makeDocument('teks', name, [{ page: 1, text }]))
        } else throw new Error('Format belum didukung. Gunakan PDF atau TXT.')
      } catch (error) {
        console.error(error)
        notice.value = /PDF|Isi|Format/.test(error.message) && !/Invalid/.test(error.message) ? error.message : 'File ini tidak bisa dibaca. Pastikan PDF-nya tidak rusak atau terkunci.'
      }
      busy.value = false
      if (file.value) file.value.value = ''
    }
    function usePasted() {
      openDocument(makeDocument('teks', 'Teks tempelan', [{ page: 1, text: pasted.value.trim() }]))
      pasting.value = false
      pasted.value = ''
    }
    function clear() {
      messages.splice(1)
      memory.last = null
    }
    const grow = (e) => { e.target.style.height = ''; e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px' }
    const enter = (e) => { if (!e.shiftKey && !e.isComposing) { e.preventDefault(); send() } }
    const total = (m) => m.steps.reduce((n, s) => n + s.ms, 0)

    return { news, groups, scope, messages, draft, busy, pasting, pasted, notice, log, input, file, starters, progress, models, MAX_PAGES, send, openDocument, choose, upload, usePasted, clear, grow, enter, total, duration, countWords }
  },
  template: `
    <div class="split chat-page">
      <aside class="split__side">
        <section class="card card--stack" @dragover.prevent @drop.prevent="upload($event.dataTransfer.files[0])">
          <header class="card__head"><h2>Dokumen</h2><button v-if="scope" type="button" class="link" @click="openDocument(null)">Semua berita</button></header>
          <div class="source"><icon :name="scope ? 'file' : 'news'"/><div><b>{{ scope ? scope.title : 'Semua berita contoh' }}</b><small>{{ scope ? (scope.kind === 'pdf' ? scope.pages.length + ' halaman, ' : '') + scope.words.toLocaleString('id-ID') + ' kata' : news.length + ' berita, 6 kategori' }}</small></div></div>
          <label class="field">Pilih satu berita
            <select :value="scope?.kind === 'berita' ? scope.id : ''" :disabled="busy" @change="choose"><option value="">Semua berita</option><optgroup v-for="[name, list] in groups" :key="name" :label="name"><option v-for="d in list" :key="d.id" :value="d.id">{{ d.title }}</option></optgroup></select></label>
          <div class="pair"><button type="button" class="btn btn--line" :disabled="busy" @click="file.click()"><icon name="upload"/>Unggah PDF</button><button type="button" class="btn btn--line" :aria-expanded="pasting" @click="pasting = !pasting"><icon name="copy"/>Tempel teks</button></div>
          <input ref="file" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" hidden @change="upload($event.target.files[0])">
          <div v-if="pasting" class="field"><textarea v-model="pasted" rows="6" aria-label="Teks dokumen" placeholder="Tempel isi berita atau laporan di sini"></textarea><button type="button" class="btn btn--line" :disabled="countWords(pasted) < 10" @click="usePasted">Pakai teks ini</button></div>
          <p v-if="!scope" class="muted">Belum punya PDF? Ambil contoh dari <a href="https://www.amman.co.id/earnings-release" target="_blank" rel="noopener">laporan kinerja AMMAN</a>.</p>
          <p v-if="notice" class="muted" role="status">{{ notice }}</p>
          <details v-if="scope && scope.kind !== 'pdf'" class="preview"><summary>Lihat isi</summary><p>{{ scope.pages[0].text }}</p></details>
        </section>
        <section class="card card--stack side-models">
          <h2>Model di browser</h2>
          <ul class="models-list"><li v-for="(m, key) in models" :key="key"><div><b>{{ m.name }}</b><small>{{ m.label }}</small></div><span :class="'state state--' + m.state">{{ { idle: m.mb + ' MB', loading: 'mengunduh', ready: 'siap', error: 'gagal' }[m.state] }}</span></li></ul>
          <p class="muted">Tiap model diunduh sekali saat pertama dipakai.</p>
        </section>
        <p class="pill pill--private"><icon name="lock"/>Dokumen tidak dikirim ke server</p>
      </aside>

      <section class="card chat" aria-label="Percakapan">
        <header class="card__head"><div class="card__title"><h1>Chatbot MineBrief</h1></div><button type="button" class="btn btn--line btn--small" :disabled="busy || messages.length < 2" @click="clear"><icon name="reset"/>Mulai baru</button></header>
        <div ref="log" class="chat__log" role="log" aria-live="polite" tabindex="0" aria-label="Isi percakapan">
          <article v-for="m in messages" :key="m.id" :class="'msg msg--' + m.from">
            <p v-if="m.from === 'user'">{{ m.text }}</p>
            <template v-else>
              <details v-if="m.steps.length" class="trace" :open="m.busy"><summary>{{ m.busy ? 'Sedang dikerjakan' : m.steps.length + ' langkah, ' + duration(total(m)) }}</summary>
                <ol><li v-for="(s, i) in m.steps" :key="i" :class="'is-' + s.state"><i></i><div><b>{{ s.label }}</b><small>{{ s.model }}</small><span v-if="s.detail">{{ s.detail }}</span></div><em v-if="s.state !== 'run'">{{ duration(s.ms) }}</em></li></ol></details>
              <div v-if="m.busy && progress" class="load"><span>{{ progress.label }}</span><em>{{ progress.text }}</em><i><b :style="{ width: progress.value * 100 + '%' }"></b></i></div>
              <block v-for="(b, i) in m.blocks" :key="i" :b="b" @open="openDocument" @ask="send"/>
            </template>
          </article>
        </div>
        <div class="chat__starters" aria-label="Contoh pertanyaan"><button v-for="s in starters" :key="s" type="button" class="option" :disabled="busy" @click="send(s)">{{ s }}</button></div>
        <form class="chat__form" @submit.prevent="send()"><textarea ref="input" v-model="draft" rows="1" aria-label="Pesan" :placeholder="scope ? 'Tanya tentang dokumen ini' : 'Tanya tentang berita tambang'" @input="grow" @keydown.enter="enter"></textarea><button type="submit" class="btn" :disabled="busy || !draft.trim()" aria-label="Kirim"><icon name="send"/></button></form>
      </section>
    </div>`,
}
