// Tên file ảnh nội bộ từ URL ảnh gốc, dùng chung cho build-images.mjs và build-data.mjs.
// "…/vocab_images/To_hand_in_one’s_notice.png" -> "to-hand-in-one-s-notice"
export function imageSlug(url) {
  const base = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '')
    .replace(/\.[a-z0-9]+$/i, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
  return base.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'img'
}

/** Gán tên duy nhất cho mỗi URL (thêm -2, -3… nếu hai URL ra cùng một tên). */
export function imageNames(urls) {
  const used = new Map()
  const out = new Map()
  for (const u of [...new Set(urls)].sort()) {
    const s = imageSlug(u)
    const n = (used.get(s) ?? 0) + 1
    used.set(s, n)
    out.set(u, n === 1 ? s : `${s}-${n}`)
  }
  return out
}

export function collectImageUrls(groups) {
  const urls = []
  for (const g of groups) for (const t of g.topics) for (const l of t.lessons) for (const c of l.cards ?? []) if (c.imageUrl) urls.push(c.imageUrl)
  return urls
}
