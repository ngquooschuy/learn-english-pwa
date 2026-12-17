/** Câu điền từ: b + [a] + f, kèm bản dịch */
export interface Cloze {
  b: string
  a: string
  f: string
  vi: string
}

export interface Word {
  w: string // từ
  p: string // từ loại
  i: string // IPA
  m: string // nghĩa
  img: string
  t: string // slug chủ đề
  c?: Cloze[]
}

export interface Lesson {
  name: string
  desc: string
  words: string[]
}

export interface Topic {
  slug: string
  vi: string
  en: string
  lessons: Lesson[]
}

export interface Group {
  name: string
  topics: Topic[]
}

export interface VocabIndex {
  groups: Group[]
  words: Record<string, Word>
}

/** Chi tiết một từ: [tiêu đề, [[kind, [[text, bold?]]]]] */
export type Segment = [string] | [string, 1]
export type Line = [string, Segment[]]
export type Section = [string, Line[]]
export type TopicDetails = Record<string, Section[]>

/** Trạng thái FSRS lưu trong localStorage (ngày lưu dạng số ms) */
export interface SavedCard {
  stability: number
  stabilityFast: number
  difficulty: number
  state: number
  scheduleStatus: string
  dueAt: number
  lastReviewAt: number | null
  cardId: string
  reps: number
  lapses: number
  scheduledDays: number
  learningStep: number
}

export interface DayLog {
  learned: number // từ mới đã học xong
  reviewed: number // lượt ôn tập
  correct: number // số câu trả lời đúng
  answers: number // tổng số câu trả lời
  ms: number // thời gian học
}

export type Exercise = 'learn' | 'mcq_en' | 'mcq_vi' | 'listen' | 'type' | 'cloze'
