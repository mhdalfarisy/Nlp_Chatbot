// Membaca teks PDF per halaman langsung di browser.

let library
async function pdfjs() {
  library ??= import('../vendor/pdf/pdf.min.mjs').then((m) => {
    m.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf/pdf.worker.min.mjs', import.meta.url).href
    return m
  })
  return library
}

export const MAX_PAGES = 60

export async function readPdf(file, onPage) {
  const { getDocument } = await pdfjs()
  const doc = await getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise
  const count = Math.min(doc.numPages, MAX_PAGES)
  const pages = []
  for (let n = 1; n <= count; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent()
    const text = items.map((i) => (i.str ?? '') + (i.hasEOL ? '\n' : '')).join('').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim()
    pages.push({ page: n, text })
    onPage?.(n, count)
  }
  const total = doc.numPages
  await doc.loadingTask.destroy()
  return { pages, total }
}
