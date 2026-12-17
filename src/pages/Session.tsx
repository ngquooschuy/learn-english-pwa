import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AlertCircle, CheckCircle2, Clock, Flame, Plus, Sparkles, Target, X, XCircle } from 'lucide-react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { useIndex } from '@/lib/useIndex'
import { activeDays, todayLog, useApp } from '@/lib/store'
import { buildQueue, dueIds, GAP, MAX_REVIEWS, newIds, newWordSteps, nextKey, type Item } from '@/lib/session'
import { Rating, type Grade } from '@/lib/srs'
import { currentStreak, formatDuration } from '@/lib/date'
import { speak } from '@/lib/tts'
import type { VocabIndex } from '@/lib/types'
import { ProgressBar, SpeakButton } from '@/components/ui'
import { ChoiceStep, LearnStep, TypeStep, type AnswerResult } from '@/components/exercises'

interface Plan {
  queue: Item[]
  totalUnits: number
}

interface Summary {
  learned: number
  reviewed: number
  correct: number
  answers: number
  ms: number
}
const emptySummary = (): Summary => ({ learned: 0, reviewed: 0, correct: 0, answers: 0, ms: 0 })

function makePlan(index: VocabIndex, extra: number): Plan {
  const { cards, days, path, settings } = useApp.getState()
  const reviews = extra ? [] : dueIds(cards).slice(0, MAX_REVIEWS)
  const count = extra || Math.max(0, settings.newPerDay - todayLog(days).learned)
  const fresh = newIds(index, path, cards, count)
  return { queue: buildQueue(index, cards, reviews, fresh), totalUnits: reviews.length + fresh.length * newWordSteps().length }
}

/** Giới hạn thời gian tính cho mỗi câu, để lúc bỏ máy không bị cộng vào thời gian học */
const MAX_ITEM_MS = 60_000

export default function Session() {
  const index = useIndex()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { grade, logAnswer, logTime } = useApp()
  const settings = useApp((s) => s.settings)

  const [plan, setPlan] = useState<Plan>(() => makePlan(index, Number(params.get('extra') || 0)))
  const [pos, setPos] = useState(0)
  const [doneUnits, setDoneUnits] = useState(0)
  const [feedback, setFeedback] = useState<AnswerResult | null>(null)
  const [summary, setSummary] = useState<Summary>(emptySummary)
  const errors = useRef(new Map<string, number>())
  const itemStart = useRef(Date.now())

  const item = plan.queue[pos] as Item | undefined
  const word = item ? index.words[item.id] : undefined

  useEffect(() => {
    itemStart.current = Date.now()
  }, [pos])

  /** Xử lý sau khi người học đã xem phản hồi (hoặc xong bước xem thẻ). */
  const advance = useCallback(
    (res: AnswerResult | null) => {
      if (!item) return
      const elapsed = Math.min(Date.now() - itemStart.current, MAX_ITEM_MS)
      logTime(elapsed)
      const q = [...plan.queue]
      const later = (it: Item) => q.splice(Math.min(pos + 1 + GAP, q.length), 0, it)
      const s = { ...summary, ms: summary.ms + elapsed }
      let units = doneUnits

      if (item.ex === 'learn') {
        units++
        const [next, ...rest] = item.rest
        later({ key: nextKey(), id: item.id, ex: next, rest, isNew: true })
      } else if (res) {
        const ok = res.check !== 'wrong'
        logAnswer(ok)
        s.answers++
        if (ok) s.correct++

        if (item.retry) {
          // Câu hỏi lại sau khi sai: chỉ để củng cố, không chấm FSRS
          if (!ok) later({ ...item, key: nextKey() })
        } else if (!item.isNew) {
          // Ôn tập: chấm FSRS ngay ở lần trả lời đầu tiên. Không dùng "Easy": trả lời nhanh chưa chắc đã nhớ vững.
          const slow = elapsed > (item.ex === 'type' || item.ex === 'cloze' ? 20_000 : 12_000)
          let g: Grade = Rating.Good
          if (!ok) g = Rating.Again
          else if (res.check === 'almost' || res.hinted || slow) g = Rating.Hard
          grade(item.id, g, false)
          s.reviewed++
          units++
          if (!ok) later({ key: nextKey(), id: item.id, ex: 'mcq_vi', rest: [], isNew: false, retry: true })
        } else if (!ok) {
          // Từ mới trả lời sai: hỏi lại bước này sau vài câu
          errors.current.set(item.id, (errors.current.get(item.id) ?? 0) + 1)
          later({ ...item, key: nextKey() })
        } else {
          units++
          if (res.check === 'almost' || res.hinted) errors.current.set(item.id, (errors.current.get(item.id) ?? 0) + 0.5)
          if (item.rest.length) {
            const [next, ...rest] = item.rest
            later({ key: nextKey(), id: item.id, ex: next, rest, isNew: true })
          } else {
            // Hoàn thành mọi bước -> đưa vào lịch ôn tập
            const e = errors.current.get(item.id) ?? 0
            grade(item.id, e === 0 ? Rating.Good : e < 2 ? Rating.Hard : Rating.Again, true)
            s.learned++
          }
        }
      }
      setPlan({ ...plan, queue: q })
      setSummary(s)
      setDoneUnits(units)
      setFeedback(null)
      setPos((p) => p + 1)
    },
    [item, plan, pos, summary, doneUnits, grade, logAnswer, logTime],
  )

  const onAnswer = (r: AnswerResult) => {
    setFeedback(r)
    if (word && settings.autoplay && item?.ex !== 'listen') speak(word.w, { voiceURI: settings.voice, rate: settings.rate })
  }

  useEffect(() => {
    if (!feedback) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        advance(feedback)
      }
    }
    // Đăng ký sau một nhịp để phím Enter vừa dùng để nộp bài không bị tính là "Tiếp tục"
    const t = setTimeout(() => window.addEventListener('keydown', onKey), 50)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [feedback, advance])

  if (!plan.queue.length) {
    return (
      <Shell onClose={() => navigate('/')}>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <CheckCircle2 className="size-16 text-emerald-500" />
          <p className="mt-4 text-xl font-bold">Không có từ nào cần học lúc này</p>
          <p className="mt-1 text-slate-500">Bạn đã học hết từ vựng hoặc đã xong mục tiêu hôm nay.</p>
          <GlassButton tint={0} size="lg" className="mt-6" onClick={() => navigate('/')}>
            Về trang chủ
          </GlassButton>
        </div>
      </Shell>
    )
  }

  if (!item || !word) {
    return (
      <SummaryScreen
        s={summary}
        onHome={() => navigate('/')}
        onMore={() => {
          setPlan(makePlan(index, 5))
          setPos(0)
          setDoneUnits(0)
          setSummary(emptySummary())
          errors.current.clear()
        }}
      />
    )
  }

  const locked = !!feedback
  return (
    <Shell onClose={() => navigate('/')} progress={plan.totalUnits ? doneUnits / plan.totalUnits : 0} sheet={!!feedback}>
      <div key={item.key} className="flex flex-1 flex-col">
        {item.ex === 'learn' ? (
          <LearnStep id={item.id} onDone={() => advance(null)} />
        ) : item.ex === 'type' || item.ex === 'cloze' ? (
          <TypeStep id={item.id} ex={item.ex} locked={locked} onAnswer={onAnswer} />
        ) : (
          <ChoiceStep id={item.id} ex={item.ex} locked={locked} onAnswer={onAnswer} />
        )}
      </div>
      {feedback && <Feedback res={feedback} id={item.id} onNext={() => advance(feedback)} />}
    </Shell>
  )
}

/** sheet: đang hiện bảng phản hồi ở đáy, chừa chỗ để vẫn cuộn xem được phần bị che (bình thường không chừa, để khỏi phải cuộn) */
function Shell({ children, onClose, progress, sheet = false }: { children: ReactNode; onClose: () => void; progress?: number; sheet?: boolean }) {
  return (
    <div className={`mx-auto flex min-h-app max-w-lg flex-col px-4 ${sheet ? 'pb-60' : 'pb-safe-3'}`}>
      <div className="pt-safe-3 sticky top-0 z-10 flex items-center gap-3 pb-3">
        <GlassButton tint={0} aria-label="Thoát" icon={<X />} className="w-10 !px-0" onClick={onClose} />
        {progress !== undefined && <ProgressBar value={progress} className="h-3 flex-1" color="bg-gradient-to-r from-emerald-400 to-emerald-500" />}
      </div>
      {children}
    </div>
  )
}

function Feedback({ res, id, onNext }: { res: AnswerResult; id: string; onNext: () => void }) {
  const w = useIndex().words[id]
  const tone =
    res.check === 'correct'
      ? { panel: 'bg-emerald-50 dark:bg-emerald-950', text: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2, title: res.hinted ? 'Đúng rồi (có gợi ý)' : 'Chính xác!' }
      : res.check === 'almost'
        ? { panel: 'bg-amber-50 dark:bg-amber-950', text: 'text-amber-700 dark:text-amber-300', icon: AlertCircle, title: 'Gần đúng!' }
        : { panel: 'bg-rose-50 dark:bg-rose-950', text: 'text-rose-700 dark:text-rose-300', icon: XCircle, title: 'Chưa đúng' }
  const Icon = tone.icon
  return (
    <div className={`animate-slide-up pb-safe fixed inset-x-0 bottom-0 z-30 rounded-t-[28px] shadow-[0_-12px_40px_-16px_rgba(0,0,0,.25)] ${tone.panel}`}>
      <div className="mx-auto max-w-lg px-4 pt-4">
        <div className={`flex items-center gap-2 text-xl font-extrabold ${tone.text}`}>
          <Icon className="size-7" /> {tone.title}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">
              {w.w} <span className="font-mono text-sm font-normal text-slate-500">{w.i}</span>
            </p>
            <p className="text-slate-600 dark:text-slate-300">{w.m}</p>
            {res.check !== 'correct' && res.given && (
              <p className="mt-0.5 text-sm text-slate-500">
                Bạn trả lời: <span className="line-through">{res.given}</span>
              </p>
            )}
          </div>
          <SpeakButton text={w.w} />
        </div>
        <GlassButton tint={0} size="lg" className="mt-4 mb-1 w-full" onClick={onNext} autoFocus>
          Tiếp tục
        </GlassButton>
      </div>
    </div>
  )
}

function SummaryScreen({ s, onHome, onMore }: { s: Summary; onHome: () => void; onMore: () => void }) {
  const days = useApp((x) => x.days)
  const streak = currentStreak(activeDays(days))
  const acc = s.answers ? Math.round((s.correct / s.answers) * 100) : 100
  const did = [s.reviewed > 0 && `ôn ${s.reviewed} từ`, s.learned > 0 && `học ${s.learned} từ mới`].filter(Boolean).join(' và ')
  const stats = [
    { icon: Sparkles, label: 'Từ mới', value: s.learned, color: 'text-indigo-500' },
    { icon: Target, label: 'Độ chính xác', value: `${acc}%`, color: 'text-emerald-500' },
    { icon: Clock, label: 'Thời gian', value: formatDuration(s.ms), color: 'text-sky-500' },
    { icon: Flame, label: 'Chuỗi ngày', value: streak, color: 'text-orange-500' },
  ]
  return (
    <div className="animate-pop pt-safe-8 pb-safe-4 mx-auto flex min-h-app max-w-lg flex-col items-center px-5 text-center">
      <div className="text-6xl">🎉</div>
      <h1 className="mt-3 text-3xl font-extrabold">Hoàn thành!</h1>
      <p className="mt-1 text-slate-600 dark:text-slate-400">{did ? `Bạn đã ${did}. Làm tốt lắm!` : 'Làm tốt lắm!'}</p>
      <div className="mt-6 grid w-full grid-cols-2 gap-3">
        {stats.map(({ icon: Icon, label, value, color }) => (
          <GlassCard key={label} className="rounded-3xl p-4">
            <Icon className={`mx-auto size-6 ${color}`} />
            <p className="mt-1 text-2xl font-extrabold">{value}</p>
            <p className="text-sm opacity-70">{label}</p>
          </GlassCard>
        ))}
      </div>
      <div className="flex-1" />
      <div className="mt-6 flex w-full flex-col gap-3">
        <GlassButton tint={0} size="lg" className="w-full" onClick={onHome}>
          Về trang chủ
        </GlassButton>
        <GlassButton tint={0} size="lg" className="w-full" icon={<Plus />} iconPosition="start" onClick={onMore}>
          Học thêm 5 từ mới
        </GlassButton>
      </div>
    </div>
  )
}
