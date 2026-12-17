import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronRight, Flame, PartyPopper, Play, Plus, Trophy } from 'lucide-react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { useIndex } from '@/lib/useIndex'
import { activeDays, todayLog, useApp } from '@/lib/store'
import { dueIds, MAX_REVIEWS, newIds } from '@/lib/session'
import { addDays, currentStreak, dayKey, WEEKDAYS } from '@/lib/date'
import { topicBySlug, topicWordIds } from '@/lib/data'
import { mastery } from '@/lib/srs'
import { Panel, ProgressBar, Ring } from '@/components/ui'

export default function Home() {
  const index = useIndex()
  const navigate = useNavigate()
  const { cards, days, path, settings } = useApp()
  const today = todayLog(days)

  const due = useMemo(() => dueIds(cards).length, [cards])
  const newLeft = useMemo(
    () => newIds(index, path, cards, Math.max(0, settings.newPerDay - today.learned)).length,
    [index, path, cards, settings.newPerDay, today.learned],
  )
  const active = useMemo(() => activeDays(days), [days])
  const streak = currentStreak(active)
  const doneToday = today.learned + today.reviewed
  const reviewsLeft = Math.min(due, MAX_REVIEWS)
  const remaining = reviewsLeft + newLeft
  const goal = doneToday + remaining
  const finished = remaining === 0 && doneToday > 0

  const learnedTotal = Object.keys(cards).length
  const matureTotal = Object.values(cards).filter((c) => mastery(c) === 'mature').length

  const current = useMemo(() => {
    for (const slug of path) {
      const t = topicBySlug(index, slug)
      if (t && topicWordIds(t).some((id) => !cards[id])) return t
    }
    return topicBySlug(index, path[0] ?? '')
  }, [index, path, cards])
  const currentIds = current ? topicWordIds(current) : []
  const currentDone = currentIds.filter((id) => cards[id]).length

  const hour = new Date().getHours()
  const greet = hour < 11 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  /** Vào buổi học: trang được "lật" sau một làn sóng màu (sweepPage); không có WebGL / giảm chuyển động thì chuyển thẳng. */
  const start = (el: Element, url: string) => {
    const change = () => navigate(url)
    if (!sweepPage({ ...sweepFrom(el, 'bottom'), work: Promise.resolve(), change })) change()
  }

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{greet} 👋</p>
          <h1 className="text-[28px] font-extrabold tracking-tight">Từ vựng mỗi ngày</h1>
        </div>
        <div
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 font-extrabold ${
            active.has(dayKey()) ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'bg-white/70 text-slate-400 dark:bg-slate-800/70'
          }`}
          title="Chuỗi ngày học liên tiếp"
          aria-label={`Chuỗi ${streak} ngày học liên tiếp`}
        >
          <Flame className="size-5" fill="currentColor" />
          <span className="text-lg">{streak}</span>
        </div>
      </header>

      {/* Ring và số liệu nằm ngang hàng để trang chủ vừa một màn hình điện thoại */}
      <Panel className="!p-4">
        <div className="flex items-center gap-5">
          <Ring value={goal ? doneToday / goal : finished ? 1 : 0} size={116} stroke={12}>
            {finished ? (
              <PartyPopper className="size-10 text-emerald-500" />
            ) : (
              <>
                <span className="text-3xl font-extrabold">{remaining}</span>
                <span className="text-[11px] text-slate-500">từ hôm nay</span>
              </>
            )}
          </Ring>
          {finished ? (
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">Xong mục tiêu hôm nay!</p>
              <p className="text-sm text-slate-500">
                Đã học {today.learned} từ mới và ôn {today.reviewed} từ. Mai quay lại nhé!
              </p>
            </div>
          ) : (
            <div className="flex flex-1 justify-around text-center text-sm">
              <div>
                <p className="text-2xl font-extrabold text-sky-600 dark:text-sky-400">{reviewsLeft}</p>
                <p className="text-slate-500">cần ôn</p>
              </div>
              <div className="w-px bg-slate-900/10 dark:bg-white/10" />
              <div>
                <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-300">{newLeft}</p>
                <p className="text-slate-500">từ mới</p>
              </div>
            </div>
          )}
        </div>
        {finished ? (
          <GlassButton tint={0}
            size="lg"
            className="mt-4 w-full"
            icon={<Plus />}
            iconPosition="start"
            onClick={(e) => start(e.currentTarget, '/session?extra=5')}
          >
            Học thêm 5 từ mới
          </GlassButton>
        ) : (
          <>
            <GlassButton tint={0}
              size="lg"
              className="mt-4 w-full"
              icon={<Play />}
              iconPosition="start"
              disabled={remaining === 0}
              onClick={(e) => start(e.currentTarget, '/session')}
            >
              {doneToday > 0 ? 'Học tiếp' : 'Bắt đầu học'}
            </GlassButton>
            {remaining === 0 && <p className="mt-3 text-center text-sm text-slate-500">Bạn đã học hết từ vựng. Hãy quay lại khi có từ cần ôn.</p>}
          </>
        )}
      </Panel>

      <Panel className="!py-3">
        <div className="flex justify-between">
          {Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6)).map((d) => {
            const k = dayKey(d)
            const on = active.has(k)
            const isToday = k === dayKey()
            return (
              <div key={k} className="flex flex-col items-center gap-1.5">
                <span className={`text-xs ${isToday ? 'font-bold' : 'text-slate-500'}`}>{WEEKDAYS[d.getDay()]}</span>
                <div
                  className={`flex size-8 items-center justify-center rounded-full ${
                    on
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                      : isToday
                        ? 'border-2 border-dashed border-orange-300'
                        : 'bg-slate-900/5 dark:bg-white/10'
                  }`}
                >
                  {on && <Flame className="size-5" fill="currentColor" />}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      {current && (
        <Link to={`/topics/${current.slug}`} className="block">
          <Panel className="transition hover:border-indigo-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-300">Chủ đề đang học</p>
                <p className="mt-0.5 text-lg font-bold">{current.vi}</p>
                <p className="text-sm text-slate-500">{current.en}</p>
              </div>
              <ChevronRight className="size-5 text-slate-400" />
            </div>
            <ProgressBar value={currentIds.length ? currentDone / currentIds.length : 0} className="mt-2" />
            <p className="mt-1.5 text-xs text-slate-500">
              {currentDone}/{currentIds.length} từ
            </p>
          </Panel>
        </Link>
      )}

      {/* GlassCard: thẻ nhỏ đặt thẳng trên nền gradient, viền kính khúc xạ màu phía sau */}
      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="rounded-3xl px-4 py-3">
          <p className="text-2xl font-extrabold">{learnedTotal}</p>
          <p className="text-sm opacity-70">từ đã học</p>
        </GlassCard>
        <GlassCard className="rounded-3xl px-4 py-3">
          <p className="flex items-center gap-1.5 text-2xl font-extrabold">
            {matureTotal} <Trophy className="size-5 text-amber-500" />
          </p>
          <p className="text-sm opacity-70">từ thuộc lòng</p>
        </GlassCard>
      </div>
    </div>
  )
}
