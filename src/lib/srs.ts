import { DefaultScheduler, Rating } from 'ts-fsrs'
import type { SavedCard } from './types'

export { Rating }
export type Grade = typeof Rating.Again | typeof Rating.Hard | typeof Rating.Good

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>
type FsrsCard = Parameters<Scheduler['review']>[0]['card']

let scheduler: Scheduler | null = null

/** Gọi một lần khi khởi động app (DefaultScheduler là hàm async). */
export async function initScheduler(): Promise<void> {
  scheduler ??= await DefaultScheduler({ desiredRetention: 0.9, enableFuzz: true })
}

function sched(): Scheduler {
  if (!scheduler) throw new Error('Scheduler chưa được khởi tạo')
  return scheduler
}

// ts-fsrs dùng Date; localStorage chỉ lưu được số, nên đổi qua lại khi đọc/ghi.
function toSaved(c: FsrsCard): SavedCard {
  const raw = c as unknown as Record<string, unknown> & { dueAt: Date; lastReviewAt: Date | null }
  return {
    ...(raw as unknown as SavedCard),
    dueAt: raw.dueAt.getTime(),
    lastReviewAt: raw.lastReviewAt ? raw.lastReviewAt.getTime() : null,
  }
}

function fromSaved(c: SavedCard): FsrsCard {
  return {
    ...c,
    dueAt: new Date(c.dueAt),
    lastReviewAt: c.lastReviewAt == null ? null : new Date(c.lastReviewAt),
  } as unknown as FsrsCard
}

/** Chấm điểm một từ; trả về trạng thái mới để lưu. */
export function review(saved: SavedCard | undefined, grade: Grade, now = new Date()): SavedCard {
  const s = sched()
  const card = saved ? fromSaved(saved) : (s.newCard({ now }) as unknown as FsrsCard)
  // Scheduler là union của các phiên bản FSRS nên phải ép kiểu tham số
  const result = s.review({ card: card as never, grade, now })
  return toSaved(result.card as unknown as FsrsCard)
}

/** Mức độ nhớ để hiển thị */
export type Mastery = 'new' | 'learning' | 'young' | 'mature'
export function mastery(c: SavedCard | undefined): Mastery {
  if (!c) return 'new'
  if (c.state === 1 || c.state === 3 || c.stability < 3) return 'learning'
  if (c.stability < 21) return 'young'
  return 'mature'
}

export const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'Chưa học',
  learning: 'Đang học',
  young: 'Đã nhớ',
  mature: 'Thuộc lòng',
}
