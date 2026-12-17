// Chuyển output/vocab.json (từ crawler) thành dữ liệu gọn cho app:
//   public/data/index.json          : nhóm, chủ đề, bài học và thông tin cốt lõi của mọi từ
//   public/data/topics/<slug>.json  : phần ví dụ / hội thoại đầy đủ của từng chủ đề (tải khi cần)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectImageUrls, imageNames } from './image-name.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const src = process.argv[2] ?? join(root, '..', 'output', 'vocab.json')
const outDir = join(root, 'public', 'data')

const groups = JSON.parse(readFileSync(src, 'utf8'))

// Ảnh: dùng bản WebP nội bộ (public/img, tạo bằng `npm run images`) nếu có; chưa có thì giữ URL gốc.
// Ảnh đã biết là 404 ngay trên server gốc (.image-cache/missing.json) -> để trống, app hiện ô "chưa có ảnh".
const imgNames = imageNames(collectImageUrls(groups))
const missingFile = join(root, '.image-cache', 'missing.json')
const missing = new Set(existsSync(missingFile) ? JSON.parse(readFileSync(missingFile, 'utf8')) : [])
let localImages = 0
let noImage = 0
function imagePath(url) {
  if (!url || missing.has(url)) {
    noImage++
    return ''
  }
  const name = imgNames.get(url)
  if (name && existsSync(join(root, 'public', 'img', `${name}.webp`))) {
    localImages++
    return `img/${name}.webp`
  }
  return url
}
rmSync(outDir, { recursive: true, force: true })
mkdirSync(join(outDir, 'topics'), { recursive: true })

const norm = (s) =>
  s.toLowerCase().replace(/[‐-―]/g, '-').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const tidy = (s) => s.replace(/\s+/g, ' ').trim()

const VI_CHARS = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Regex tìm từ trong câu, cho phép biến thể: -s/-ed/-ing, "one's/someone's" -> my/his/... */
function wordRegex(word) {
  const base = norm(word)
    .replace(/\s*\(.*?\)\s*/g, ' ') // "Artificial Intelligence (AI)" -> bỏ phần ngoặc
    .replace(/^to /, '')
    .trim()
  if (!base || /\bvs\.?\b/.test(base)) return null
  const tokens = base.split(/[\s-]+/).filter(Boolean)
  const parts = tokens.map((tok) => {
    if (/^(one's|someone's|sb's)$/.test(tok)) return "[a-z]+(?:'s)?"
    if (/^(someone|sb|something|sth)$/.test(tok)) return '[a-z]+(?: [a-z]+)?'
    if (tok.length <= 3) return esc(tok)
    const stem = /[ey]$/.test(tok) ? tok.slice(0, -1) : tok
    return esc(stem) + '[a-z]{0,4}'
  })
  return new RegExp(`\\b${parts.join('[\\s\\-‐-―]+')}\\b`, 'i')
}

/** Các câu tiếng Anh (có bản dịch ngay sau) chứa từ cần học -> dùng cho bài điền từ vào câu. */
function findCloze(word, sections) {
  const re = wordRegex(word)
  if (!re) return []
  const out = []
  const seen = new Set()
  for (const sec of sections ?? []) {
    if (/đến lượt bạn/i.test(sec.title ?? '')) continue
    const lines = sec.lines ?? []
    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i]
      const next = lines[i + 1]
      if (line.kind === 'translation' || next.kind !== 'translation') continue
      let en = (line.segments ?? []).map((s) => s.text).join('')
      en = tidy(en.replace(/^[A-Z]:\s*/, '').replace(/^["“]|["”]$/g, ''))
      if (VI_CHARS.test(en) || en.length < 8) continue
      const m = re.exec(en)
      if (!m) continue
      const before = en.slice(0, m.index)
      const after = en.slice(m.index + m[0].length)
      if (!before.trim() && !after.trim()) continue
      const key = en.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const vi = tidy((next.segments ?? []).map((s) => s.text).join('').replace(/^[A-Z]:\s*/, ''))
      out.push({ b: before, a: m[0], f: after, vi })
      if (out.length >= 4) return out
    }
  }
  return out
}

const index = { groups: [], words: {} }
let total = 0
for (const g of groups) {
  const group = { name: g.group, topics: [] }
  for (const t of g.topics) {
    const details = {}
    const topic = { slug: t.slug, vi: t.title_vi, en: t.title_en, lessons: [] }
    t.lessons.forEach((lesson, li) => {
      const ids = []
      ;(lesson.cards ?? []).forEach((c, ci) => {
        const id = `${t.slug}~${li}~${ci}`
        ids.push(id)
        total++
        const cloze = findCloze(c.word, c.sections)
        index.words[id] = {
          w: tidy(c.word),
          p: c.partOfSpeech ?? '',
          i: c.ipa ?? '',
          m: cap(tidy(c.meaning ?? '')),
          img: imagePath(c.imageUrl),
          t: t.slug,
          ...(cloze.length ? { c: cloze } : {}),
        }
        // Định dạng gọn: [tiêu đề, [[kind, [[text, bold?], ...]], ...]]
        details[id] = (c.sections ?? []).map((s) => [
          s.title ?? '',
          (s.lines ?? []).map((l) => [l.kind, (l.segments ?? []).map((seg) => (seg.bold ? [seg.text, 1] : [seg.text]))]),
        ])
      })
      topic.lessons.push({ name: lesson.name ?? `Bài ${li + 1}`, desc: lesson.description ?? '', words: ids })
    })
    group.topics.push(topic)
    writeFileSync(join(outDir, 'topics', `${t.slug}.json`), JSON.stringify(details))
  }
  index.groups.push(group)
}
writeFileSync(join(outDir, 'index.json'), JSON.stringify(index))
const withCloze = Object.values(index.words).filter((w) => w.c?.length).length
console.log(`Đã tạo dữ liệu: ${index.groups.length} nhóm, ${total} từ (${withCloze} từ có câu điền từ) -> ${outDir}`)
const remote = total - localImages - noImage
console.log(
  `Ảnh: ${localImages}/${total} từ dùng WebP nội bộ, ${noImage} từ không có ảnh (404 ở nguồn)` +
    (remote ? `, ${remote} từ còn dùng URL gốc (chạy \`npm run images\` để tạo thêm)` : ''),
)
