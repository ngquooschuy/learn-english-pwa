const pad = (n: number) => String(n).padStart(2, '0')

/** Khóa ngày theo giờ địa phương: YYYY-MM-DD */
export function dayKey(d: Date | number = new Date()): string {
  const x = new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}

export function endOfToday(now = new Date()): number {
  const d = new Date(now)
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Chuỗi ngày học liên tiếp, tính đến hôm nay (hoặc hôm qua nếu hôm nay chưa học). */
export function currentStreak(activeDays: Set<string>, now = new Date()): number {
  let d = new Date(now)
  if (!activeDays.has(dayKey(d))) d = addDays(d, -1)
  let n = 0
  while (activeDays.has(dayKey(d))) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function longestStreak(activeDays: Set<string>): number {
  const sorted = [...activeDays].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const k of sorted) {
    if (prev && dayKey(addDays(new Date(prev + 'T12:00:00'), 1)) === k) run++
    else run = 1
    best = Math.max(best, run)
    prev = k
  }
  return best
}

export function formatDuration(ms: number): string {
  const m = Math.round(ms / 60000)
  if (m < 1) return '< 1 phút'
  if (m < 60) return `${m} phút`
  return `${Math.floor(m / 60)} giờ ${m % 60} phút`
}

export const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
