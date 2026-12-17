import { useMemo } from 'react'
import { GlassCard } from '@/components/liquid-glass'
import { activeDays, useApp } from '@/lib/store'
import { useIndex } from '@/lib/useIndex'
import { mastery, MASTERY_LABEL, type Mastery } from '@/lib/srs'
import { addDays, currentStreak, dayKey, endOfToday, formatDuration, longestStreak, WEEKDAYS } from '@/lib/date'
import { MASTERY_DOT, PageTitle, Panel } from '@/components/ui'

const WEEKS = 15

export default function Stats() {
  const index = useIndex()
  const { cards, days } = useApp()
  const total = Object.keys(index.words).length

  const dist = useMemo(() => {
    const d: Record<Mastery, number> = { new: total, learning: 0, young: 0, mature: 0 }
    for (const c of Object.values(cards)) {
      d[mastery(c)]++
      d.new--
    }
    return d
  }, [cards, total])

  const active = useMemo(() => activeDays(days), [days])

  const totals = useMemo(() => {
    let correct = 0
    let answers = 0
    let ms = 0
    const cutoff = dayKey(addDays(new Date(), -29))
    for (const [k, d] of Object.entries(days)) {
      ms += d.ms
      if (k >= cutoff) {
        correct += d.correct
        answers += d.answers
      }
    }
    return { acc: answers ? Math.round((correct / answers) * 100) : null, ms }
  }, [days])

  // Số từ đến hạn ôn trong 7 ngày tới
  const forecast = useMemo(() => {
    const arr = Array.from({ length: 7 }, (_, i) => ({ day: addDays(new Date(), i), n: 0 }))
    const ends = arr.map((x) => endOfToday(x.day))
    for (const c of Object.values(cards)) {
      const i = ends.findIndex((e) => c.dueAt <= e)
      if (i >= 0) arr[i].n++
    }
    return arr
  }, [cards])
  const maxF = Math.max(1, ...forecast.map((f) => f.n))

  // Lịch hoạt động: mỗi cột là một tuần, tính lùi từ tuần hiện tại
  const heat = useMemo(() => {
    const today = new Date()
    const start = addDays(today, -today.getDay() - (WEEKS - 1) * 7)
    return Array.from({ length: WEEKS }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = addDays(start, w * 7 + d)
        const log = days[dayKey(date)]
        return { date, n: log ? log.learned + log.reviewed : 0, future: date > today }
      }),
    )
  }, [days])
  const heatColor = (n: number) =>
    n === 0 ? 'bg-slate-900/10 dark:bg-white/10' : n < 10 ? 'bg-emerald-200 dark:bg-emerald-900' : n < 25 ? 'bg-emerald-400 dark:bg-emerald-700' : 'bg-emerald-600 dark:bg-emerald-500'

  return (
    <div className="space-y-4">
      <PageTitle>Thống kê</PageTitle>

      <div className="grid grid-cols-2 gap-3">
        {[
          { v: currentStreak(active), l: 'ngày liên tiếp' },
          { v: longestStreak(active), l: 'chuỗi dài nhất' },
          { v: totals.acc == null ? '—' : `${totals.acc}%`, l: 'chính xác (30 ngày)' },
          { v: formatDuration(totals.ms), l: 'tổng thời gian học' },
        ].map((x) => (
          <GlassCard key={x.l} className="rounded-3xl p-4">
            <p className="text-2xl font-extrabold">{x.v}</p>
            <p className="text-sm opacity-70">{x.l}</p>
          </GlassCard>
        ))}
      </div>

      <Panel>
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">Mức độ ghi nhớ</h2>
          <span className="text-sm text-slate-500">
            {total - dist.new}/{total} từ
          </span>
        </div>
        <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          {(['mature', 'young', 'learning'] as Mastery[]).map((m) => (
            <div key={m} className={MASTERY_DOT[m]} style={{ width: `${(dist[m] / total) * 100}%` }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {(['new', 'learning', 'young', 'mature'] as Mastery[]).map((m) => (
            <div key={m} className="flex items-center gap-2">
              <span className={`size-3 rounded-full ${MASTERY_DOT[m]}`} />
              <span className="text-slate-600 dark:text-slate-300">{MASTERY_LABEL[m]}</span>
              <span className="ml-auto font-bold">{dist[m]}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Thuộc lòng: nhớ vững trên 3 tuần. Đã nhớ: từ 3 ngày đến 3 tuần.</p>
      </Panel>

      <Panel>
        <h2 className="font-bold">Lịch ôn 7 ngày tới</h2>
        <div className="relative mt-4 flex h-32 items-end gap-2">
          {forecast.map((f, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs font-semibold">{f.n || ''}</span>
              <div className="w-full rounded-t-lg bg-gradient-to-t from-sky-500 to-indigo-400" style={{ height: `${(f.n / maxF) * 88}px`, minHeight: f.n ? 4 : 0 }} />
              <span className="text-xs text-slate-500">{i === 0 ? 'Nay' : WEEKDAYS[f.day.getDay()]}</span>
            </div>
          ))}
          {forecast.every((f) => f.n === 0) && (
            <p className="absolute inset-x-0 top-8 text-center text-sm text-slate-500">Không có từ nào cần ôn trong 7 ngày tới</p>
          )}
        </div>
      </Panel>

      <Panel>
        <h2 className="font-bold">Hoạt động {WEEKS} tuần gần đây</h2>
        <div className="mt-4 flex justify-between gap-1">
          {heat.map((week, w) => (
            <div key={w} className="flex flex-1 flex-col gap-1">
              {week.map((d) => (
                <div
                  key={d.date.toISOString()}
                  title={`${d.date.toLocaleDateString('vi-VN')}: ${d.n} từ`}
                  className={`aspect-square w-full rounded-[3px] ${d.future ? 'opacity-0' : heatColor(d.n)}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-xs text-slate-500">
          Ít
          {[0, 5, 15, 30].map((n) => (
            <span key={n} className={`size-3 rounded-[3px] ${heatColor(n)}`} />
          ))}
          Nhiều
        </div>
      </Panel>
    </div>
  )
}
