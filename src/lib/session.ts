import { allTopics, topicWordIds } from './data'
import { endOfToday } from './date'
import { pick, shuffle } from './answer'
import { ttsSupported } from './tts'
import type { Exercise, SavedCard, VocabIndex } from './types'

export interface Item {
  key: number
  id: string
  ex: Exercise
  /** Từ mới: các bước học còn lại sau bước này */
  rest: Exercise[]
  isNew: boolean
  /** Câu hỏi lại sau khi trả lời sai: không chấm điểm FSRS */
  retry?: boolean
}

let keySeq = 0
export const nextKey = () => ++keySeq

export const MAX_REVIEWS = 80
/** Khoảng cách chèn lại câu hỏi trong buổi học, để xen kẽ các từ thay vì hỏi dồn một từ */
export const GAP = 3

/** Từ đến hạn ôn: thẻ đang học dùng mốc hiện tại; thẻ đã ôn dùng mốc cuối ngày. */
export function dueIds(cards: Record<string, SavedCard>, now = Date.now()): string[] {
  const eod = endOfToday(new Date(now))
  return Object.entries(cards)
    .filter(([, c]) => c.dueAt <= (c.state === 1 || c.state === 3 ? now : eod))
    .sort((a, b) => a[1].dueAt - b[1].dueAt)
    .map(([id]) => id)
}

/** Lấy từ mới theo lộ trình chủ đề; hết lộ trình thì lấy các chủ đề còn lại. */
export function newIds(index: VocabIndex, path: string[], cards: Record<string, SavedCard>, count: number): string[] {
  if (count <= 0) return []
  const topics = allTopics(index)
  const order = [...path, ...topics.map((t) => t.slug).filter((s) => !path.includes(s))]
  const out: string[] = []
  for (const slug of order) {
    const t = topics.find((x) => x.slug === slug)
    if (!t) continue
    for (const id of topicWordIds(t)) {
      if (!cards[id]) out.push(id)
      if (out.length >= count) return out
    }
  }
  return out
}

/** Dạng bài ôn theo độ vững trí nhớ: yếu -> nhận ra từ; vững -> tự nhớ ra và gõ lại. */
export function reviewExercise(index: VocabIndex, id: string, card: SavedCard): Exercise {
  const hasCloze = !!index.words[id]?.c?.length
  const s = card.stability
  let opts: Exercise[]
  if (card.state === 1 || card.state === 3 || s < 2) opts = ['mcq_en', 'mcq_vi', 'listen']
  else if (s < 10) opts = ['mcq_vi', 'listen', 'type', 'cloze']
  else opts = ['type', 'cloze', 'cloze']
  opts = opts.filter((e) => (e !== 'listen' || ttsSupported) && (e !== 'cloze' || hasCloze))
  return pick(opts.length ? opts : ['type'])
}

/** Các bước học từ mới: xem thẻ -> chọn nghĩa -> nghe -> gõ lại (dễ dần đến khó). */
export function newWordSteps(): Exercise[] {
  return ['learn', 'mcq_en', ttsSupported ? 'listen' : 'mcq_vi', 'type']
}

export function buildQueue(index: VocabIndex, cards: Record<string, SavedCard>, reviews: string[], fresh: string[]): Item[] {
  const r: Item[] = shuffle(reviews).map((id) => ({
    key: nextKey(),
    id,
    ex: reviewExercise(index, id, cards[id]),
    rest: [],
    isNew: false,
  }))
  const n: Item[] = fresh.map((id) => {
    const [first, ...rest] = newWordSteps()
    return { key: nextKey(), id, ex: first, rest, isNew: true }
  })
  return [...r, ...n]
}

/** Chọn 3 phương án nhiễu: ưu tiên cùng chủ đề, khác từ và khác nghĩa. */
export function distractors(index: VocabIndex, id: string, field: 'w' | 'm', n = 3): string[] {
  const target = index.words[id]
  const seen = new Set([target.w.toLowerCase(), target.m.toLowerCase()])
  const sameTopic = Object.entries(index.words).filter(([k, w]) => k !== id && w.t === target.t)
  const others = Object.entries(index.words).filter(([k, w]) => k !== id && w.t !== target.t)
  const out: string[] = []
  for (const [, w] of [...shuffle(sameTopic), ...shuffle(others)]) {
    if (seen.has(w.w.toLowerCase()) || seen.has(w.m.toLowerCase())) continue
    seen.add(w.w.toLowerCase())
    seen.add(w.m.toLowerCase())
    out.push(w[field])
    if (out.length >= n) break
  }
  return out
}
