import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { dayKey } from './date'
import { review, type Grade } from './srs'
import type { DayLog, SavedCard } from './types'

export type Theme = 'light' | 'dark'

export interface Settings {
  newPerDay: number
  autoplay: boolean
  voice: string
  rate: number
  /** Giao diện sáng/tối, mặc định sáng */
  theme: Theme
}

interface AppState {
  onboarded: boolean
  settings: Settings
  /** Thứ tự chủ đề đang học (slug) */
  path: string[]
  cards: Record<string, SavedCard>
  days: Record<string, DayLog>

  finishOnboarding: (path: string[], newPerDay: number) => void
  updateSettings: (s: Partial<Settings>) => void
  setPath: (path: string[]) => void
  /** Chấm điểm FSRS cho một từ. isNew = lần đầu học xong từ này. */
  grade: (id: string, g: Grade, isNew: boolean) => void
  logAnswer: (correct: boolean) => void
  logTime: (ms: number) => void
  importData: (json: string) => void
  reset: () => void
}

const emptyDay = (): DayLog => ({ learned: 0, reviewed: 0, correct: 0, answers: 0, ms: 0 })

const defaults = {
  onboarded: false,
  settings: { newPerDay: 5, autoplay: true, voice: '', rate: 0.9, theme: 'light' } as Settings,
  path: [] as string[],
  cards: {} as Record<string, SavedCard>,
  days: {} as Record<string, DayLog>,
}

function bumpDay(days: Record<string, DayLog>, fn: (d: DayLog) => void) {
  const k = dayKey()
  const d = { ...(days[k] ?? emptyDay()) }
  fn(d)
  return { ...days, [k]: d }
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...defaults,

      finishOnboarding: (path, newPerDay) =>
        set((s) => ({ onboarded: true, path, settings: { ...s.settings, newPerDay } })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      setPath: (path) => set({ path }),

      grade: (id, g, isNew) =>
        set((s) => ({
          cards: { ...s.cards, [id]: review(s.cards[id], g) },
          days: bumpDay(s.days, (d) => {
            if (isNew) d.learned++
            else d.reviewed++
          }),
        })),

      logAnswer: (correct) =>
        set((s) => ({
          days: bumpDay(s.days, (d) => {
            d.answers++
            if (correct) d.correct++
          }),
        })),

      logTime: (ms) =>
        set((s) => ({
          days: bumpDay(s.days, (d) => {
            d.ms += ms
          }),
        })),

      importData: (json) => {
        const data = JSON.parse(json)
        if (!data || typeof data !== 'object' || !data.cards || !data.days) {
          throw new Error('File không đúng định dạng sao lưu')
        }
        set({
          onboarded: true,
          settings: { ...defaults.settings, ...data.settings },
          path: Array.isArray(data.path) ? data.path : [],
          cards: data.cards,
          days: data.days,
        })
      },

      // Học lại từ đầu: xóa tiến độ nhưng giữ giao diện sáng/tối người dùng đã chọn
      reset: () => set((s) => ({ ...defaults, settings: { ...defaults.settings, theme: s.settings.theme } })),
    }),
    {
      name: 'tu-vung-moi-ngay',
      version: 1,
      // Gộp sâu phần settings: dữ liệu đã lưu từ bản trước chưa có `theme` thì lấy mặc định (sáng)
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>
        return { ...current, ...p, settings: { ...current.settings, ...p.settings } }
      },
      partialize: (s) => ({
        onboarded: s.onboarded,
        settings: s.settings,
        path: s.path,
        cards: s.cards,
        days: s.days,
      }),
    },
  ),
)

export function exportData(): string {
  const { onboarded, settings, path, cards, days } = useApp.getState()
  return JSON.stringify({ app: 'tu-vung-moi-ngay', exportedAt: new Date().toISOString(), onboarded, settings, path, cards, days })
}

export function todayLog(days: Record<string, DayLog>): DayLog {
  return days[dayKey()] ?? emptyDay()
}

/** Các ngày đã học (có ít nhất một từ học xong hoặc được ôn) */
export function activeDays(days: Record<string, DayLog>): Set<string> {
  return new Set(Object.entries(days).filter(([, d]) => d.learned + d.reviewed > 0).map(([k]) => k))
}
