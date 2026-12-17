// Tải ảnh từ vựng gốc (PNG nặng, trung bình ~780 KB) MỘT LẦN, rồi nén thành WebP nhỏ để app tự phục vụ:
//   .image-cache/originals/<tên>.png   : ảnh gốc (bỏ qua khi chạy lại; không đưa vào git)
//   public/img/<tên>.webp              : ảnh cho app, tối đa 512px, ~15–30 KB
// Chạy: npm run images   (chạy lại an toàn: ảnh đã có thì bỏ qua)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { collectImageUrls, imageNames } from './image-name.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const src = process.argv[2] ?? join(root, '..', 'output', 'vocab.json')
const cacheDir = join(root, '.image-cache', 'originals')
const outDir = join(root, 'public', 'img')
mkdirSync(cacheDir, { recursive: true })
mkdirSync(outDir, { recursive: true })

const MAX = 512 // cạnh dài nhất (px): đủ nét cho khung ảnh ~190px cao trên màn hình 2x
const QUALITY = 75
const CONCURRENCY = 8

const names = imageNames(collectImageUrls(JSON.parse(readFileSync(src, 'utf8'))))
const jobs = [...names.entries()]
console.log(`${jobs.length} ảnh cần xử lý`)

async function download(url, file) {
  if (existsSync(file) && statSync(file).size > 0) return readFileSync(file)
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const type = r.headers.get('content-type') ?? ''
      if (!type.startsWith('image/')) throw new Error(`không phải ảnh (${type})`)
      const buf = Buffer.from(await r.arrayBuffer())
      writeFileSync(file, buf)
      return buf
    } catch (e) {
      if (attempt >= 3) throw e
      await new Promise((ok) => setTimeout(ok, 1500 * attempt))
    }
  }
}

let done = 0
let skipped = 0
const failed = []
/** URL trả về 404: ảnh không tồn tại ngay trên server gốc -> build-data sẽ coi là "không có ảnh" */
const missing = []
async function worker() {
  for (;;) {
    const job = jobs.shift()
    if (!job) return
    const [url, name] = job
    const out = join(outDir, `${name}.webp`)
    try {
      if (existsSync(out) && statSync(out).size > 0) {
        skipped++
      } else {
        const buf = await download(url, join(cacheDir, `${name}.png`))
        await sharp(buf)
          .rotate()
          .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: QUALITY, effort: 5 })
          .toFile(out)
      }
    } catch (e) {
      failed.push(`${name}: ${e.message}`)
      if (/HTTP 404/.test(e.message)) missing.push(url)
    }
    if (++done % 50 === 0) console.log(`  ${done}/${names.size}`)
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker))

writeFileSync(join(root, '.image-cache', 'missing.json'), JSON.stringify(missing.sort(), null, 2))

const sizes = readdirSync(outDir).map((f) => statSync(join(outDir, f)).size)
const total = sizes.reduce((a, b) => a + b, 0)
console.log(
  `Xong: ${sizes.length} ảnh WebP (${skipped} đã có sẵn), tổng ${(total / 1024 / 1024).toFixed(1)} MB, trung bình ${(total / sizes.length / 1024).toFixed(1)} KB`,
)
if (failed.length) {
  console.log(`${failed.length} ảnh lỗi (404 = không có ở nguồn, app hiện ô "chưa có ảnh"; lỗi khác = app dùng URL gốc, chạy lại để thử tiếp):`)
  for (const f of failed) console.log('  - ' + f)
  process.exitCode = 1
}
