// Kerangka halaman: kepala, menu, dan footer. Tiap menu adalah satu hash, jadi bisa dibagikan sebagai tautan.

import { KeepAlive, createApp, nextTick, ref } from '../vendor/vue.js'
import { ArchitectureView } from './arsitektur.js'
import { ChatView } from './chat.js'
import { Icon } from './components.js'
import { ResultsView } from './hasiluji.js'
import { HomeView } from './home.js'
import { MethodView } from './metode.js'
import { TheoryView } from './teori.js'

const PAGES = [
  { hash: '#home', label: 'Home', view: HomeView },
  { hash: '#teori', label: 'Teori NLP', view: TheoryView },
  { hash: '#metode', label: 'Data & Metode', view: MethodView },
  { hash: '#chatbot', label: 'Chatbot', view: ChatView },
  { hash: '#hasil', label: 'Hasil Uji', view: ResultsView },
  { hash: '#arsitektur', label: 'Arsitektur', view: ArchitectureView },
]
const find = () => PAGES.find((p) => p.hash === location.hash) ?? PAGES[0]

const App = {
  components: { Icon, KeepAlive },
  setup() {
    const page = ref(find().hash)
    addEventListener('hashchange', async () => {
      page.value = find().hash
      await nextTick()
      scrollTo(0, 0)
    })
    return { PAGES, page, views: Object.fromEntries(PAGES.map((p) => [p.hash, p.view])) }
  },
  template: `
    <header class="top"><div class="wrap">
      <a class="brand" href="#home"><span><icon name="chat"/></span><b>Muhammad Al farisy - 251012000019 <em>(S-2 Magister Teknik Informatika Universitas Pamulang)</em><small>MineBrief ID · Chatbot Berita dan Laporan Tambang</small></b></a>
      <nav aria-label="Menu utama"><a v-for="p in PAGES" :key="p.hash" :href="p.hash" :aria-current="p.hash === page ? 'page' : null">{{ p.label }}</a></nav>
    </div></header>
    <main class="wrap">
      <keep-alive><component :is="views[page]" :key="page"/></keep-alive>
      <footer><span>© 2026 Muhammad Al farisy · S-2 Magister Teknik Informatika Universitas Pamulang</span><span>Model berjalan di browser Anda. Jawaban bisa keliru, jadi periksa kembali sumbernya.</span></footer>
    </main>`,
}

createApp(App).mount('#app')
