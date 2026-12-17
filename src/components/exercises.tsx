import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Check as CheckIcon, ChevronDown, Lightbulb, Volume2, X } from 'lucide-react'
import { GlassBadge, GlassButton } from '@/components/liquid-glass'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { useIndex } from '@/lib/useIndex'
import { useApp } from '@/lib/store'
import { acceptedAnswers, checkTyped, normalize, pick, shuffle, type Check } from '@/lib/answer'
import { distractors } from '@/lib/session'
import { afterPageTurn, speak } from '@/lib/tts'
import type { Cloze, Exercise } from '@/lib/types'
import { Panel } from './ui'
import { WordHeader, WordSections } from './WordDetail'

export interface AnswerResult {
  check: Check
  hinted?: boolean
  /** Câu người học trả lời (để hiển thị khi sai/gần đúng) */
  given?: string
}

function useSay() {
  const { voice, rate } = useApp((s) => s.settings)
  return (t: string) => speak(t, { voiceURI: voice, rate })
}

function Prompt({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-5">
      <p className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">{label}</p>
      {children}
    </div>
  )
}

function ClozeSentence({ c, blank = false }: { c: Cloze; blank?: boolean }) {
  return (
    <>
      <p className="text-lg leading-relaxed">
        {c.b}
        {blank ? (
          <span className="mx-1 inline-block min-w-16 border-b-2 border-indigo-400 text-center text-indigo-400">&nbsp;?&nbsp;</span>
        ) : (
          <strong className="text-indigo-600 dark:text-indigo-300">{c.a}</strong>
        )}
        {c.f}
      </p>
      {c.vi && <p className="mt-1 text-slate-500 italic dark:text-slate-400">{c.vi}</p>}
    </>
  )
}

/* ------------------------------ Bước 1: xem thẻ từ mới ----------------------------- */
export function LearnStep({ id, onDone }: { id: string; onDone: () => void }) {
  const w = useIndex().words[id]
  const autoplay = useApp((s) => s.settings.autoplay)
  const say = useSay()
  const [more, setMore] = useState(false)
  useEffect(() => {
    // Đọc từ khi thẻ đã hiện ra: vào học bằng làn sóng chuyển trang thì chờ làn sóng qua hết
    const cancelSay = autoplay ? afterPageTurn(() => say(w.w)) : undefined
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelSay?.()
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return (
    <div className="animate-pop flex flex-1 flex-col">
      <Panel className="!p-4">
        {/* GlassBadge: chỉ chứa một từ ngắn, chữ chạy qua tấm kính. Không đặt kính đè lên ảnh:
            ảnh ở storage.googleapis.com không cho phép CORS nên engine kính không đọc được để khúc xạ. */}
        <div className="mb-2 flex items-center gap-2">
          <GlassBadge>Mới</GlassBadge>
          <span className="text-xs font-semibold text-slate-500">Từ mới</span>
        </div>
        <WordHeader id={id} big />
        {w.c?.[0] && (
          <div className="mt-4 rounded-2xl bg-indigo-500/5 p-3 dark:bg-white/5">
            <ClozeSentence c={w.c[0]} />
          </div>
        )}
        <button
          onClick={() => setMore((v) => !v)}
          className="mx-auto mt-3 flex items-center gap-1 text-sm font-semibold text-indigo-600 dark:text-indigo-300"
        >
          {more ? 'Ẩn bớt' : 'Xem thêm ví dụ, hội thoại'}
          <ChevronDown className={`size-4 transition ${more ? 'rotate-180' : ''}`} />
        </button>
        {more && (
          <div className="mt-4">
            <WordSections id={id} />
          </div>
        )}
      </Panel>
      <div className="flex-1" />
      <GlassButton tint={0} size="lg" className="sticky bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] mt-4 w-full" onClick={onDone}>
        Đã hiểu, tiếp tục
      </GlassButton>
    </div>
  )
}

/* ------------------------- Trắc nghiệm: Anh→Việt, Việt→Anh, nghe ------------------------- */
export function ChoiceStep({ id, ex, locked, onAnswer }: { id: string; ex: Exercise; locked: boolean; onAnswer: (r: AnswerResult) => void }) {
  const index = useIndex()
  const w = index.words[id]
  const say = useSay()
  const field = ex === 'mcq_en' ? 'm' : 'w'
  const options = useMemo(() => shuffle([w[field], ...distractors(index, id, field)]), [index, id, field, w])
  const [chosen, setChosen] = useState<string | null>(null)

  useEffect(() => {
    if (ex !== 'listen') return
    return afterPageTurn(() => say(w.w))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, ex])

  const choose = (o: string) => {
    if (chosen || locked) return
    setChosen(o)
    onAnswer({ check: o === w[field] ? 'correct' : 'wrong', given: o })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (n >= 1 && n <= options.length) choose(options[n - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="animate-pop">
      {ex === 'mcq_en' && (
        <Prompt label="Chọn nghĩa đúng">
          <div className="flex items-center gap-3">
            <h2 className="text-[34px] leading-tight font-extrabold tracking-tight">{w.w}</h2>
            <SpeakClear text={w.w} />
          </div>
          <p className="mt-1 font-mono text-slate-500 dark:text-slate-400">{w.i}</p>
        </Prompt>
      )}
      {ex === 'mcq_vi' && (
        <Prompt label="Chọn từ tiếng Anh">
          <h2 className="text-[34px] leading-tight font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400">{w.m}</h2>
          {w.p && <p className="mt-1 text-slate-500">{w.p}</p>}
        </Prompt>
      )}
      {ex === 'listen' && (
        <Prompt label="Nghe và chọn từ đúng">
          <div className="flex justify-center py-3">
            <GlassButton tint={0} size="xl" icon={<Volume2 />} iconPosition="start" onClick={() => say(w.w)}>
              Nghe lại
            </GlassButton>
          </div>
        </Prompt>
      )}
      {/* Các phương án giữ nguyên kính mặc định của thư viện; sau khi chọn: ✓ ở đáp án đúng, ✗ ở đáp án đã chọn sai, các phương án khác mờ đi (disabled) */}
      <div className="grid gap-3">
        {options.map((o, i) => {
          const isRight = o === w[field]
          const state = !chosen ? 'idle' : isRight ? 'right' : o === chosen ? 'wrong' : 'dim'
          return (
            <GlassButton tint={0}
              key={o}
              size="lg"
              disabled={!!chosen && state === 'dim'}
              pull={!chosen}
              onClick={() => choose(o)}
              icon={state === 'right' ? <CheckIcon /> : state === 'wrong' ? <X /> : undefined}
              className="w-full !justify-start !rounded-2xl text-left !whitespace-normal"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-current text-xs opacity-50">{i + 1}</span>
                <span className="line-clamp-2">{o}</span>
              </span>
            </GlassButton>
          )
        })}
      </div>
    </div>
  )
}

function SpeakClear({ text }: { text: string }) {
  const say = useSay()
  return <GlassButton tint={0} aria-label={`Nghe phát âm ${text}`} icon={<Volume2 />} className="w-10 !px-0" onClick={() => say(text)} />
}

/* --------------------------- Tự gõ lại từ / điền từ vào câu --------------------------- */
export function TypeStep({ id, ex, locked, onAnswer }: { id: string; ex: Exercise; locked: boolean; onAnswer: (r: AnswerResult) => void }) {
  const w = useIndex().words[id]
  const cloze = useMemo<Cloze | null>(() => (ex === 'cloze' && w.c?.length ? pick(w.c) : null), [ex, w])
  const target = cloze ? cloze.a : w.w.replace(/\s*\(.*?\)\s*/g, ' ').trim().replace(/^to\s+/i, '')
  const [value, setValue] = useState('')
  const [hint, setHint] = useState(0)

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (locked || !value.trim()) return
    let check: Check
    if (cloze) {
      check = checkTyped(value, [normalize(cloze.a)])
      // Đúng từ nhưng sai dạng (vd. "feel" thay vì "feels") -> gần đúng
      if (check === 'wrong' && checkTyped(value, acceptedAnswers(w.w)) !== 'wrong') check = 'almost'
    } else {
      check = checkTyped(value, acceptedAnswers(w.w))
    }
    onAnswer({ check, hinted: hint > 0, given: value })
  }

  const hintText = target
    .split('')
    .map((ch, i) => (i < hint || /[\s'’-]/.test(ch) ? ch : '_'))
    .join('')

  return (
    <div className="animate-pop">
      {cloze ? (
        <Prompt label="Điền từ còn thiếu">
          <Panel>
            <ClozeSentence c={cloze} blank />
          </Panel>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Gợi ý nghĩa: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{w.m}</span>
          </p>
        </Prompt>
      ) : (
        <Prompt label="Gõ từ tiếng Anh">
          <h2 className="text-[34px] leading-tight font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400">{w.m}</h2>
          {w.p && <p className="mt-1 text-slate-500">{w.p}</p>}
        </Prompt>
      )}
      <form onSubmit={submit} className="space-y-3">
        {/* GlassInput: nút xóa là một giọt kính tách ra khỏi ô khi có chữ */}
        <GlassInput
          size="lg"
          className="w-full"
          inputClassName="text-lg font-semibold"
          value={value}
          onValueChange={(v) => setValue(v)}
          disabled={locked}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="Nhập câu trả lời…"
          clearLabel="Xóa"
          aria-label="Câu trả lời"
        />
        {hint > 0 && <p className="px-2 font-mono text-lg tracking-[0.25em] text-slate-500">{hintText}</p>}
        <div className="flex gap-3">
          <GlassButton tint={0}
            size="lg"
            icon={<Lightbulb />}
            iconPosition="start"
            disabled={locked || hint >= target.length}
            onClick={() => setHint((h) => h + 1)}
          >
            Gợi ý
          </GlassButton>
          <GlassButton tint={0} type="submit" size="lg" className="flex-1" disabled={locked || !value.trim()}>
            Kiểm tra
          </GlassButton>
        </div>
        <button
          type="button"
          disabled={locked}
          onClick={() => onAnswer({ check: 'wrong', given: '' })}
          className="w-full py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        >
          Tôi không nhớ
        </button>
      </form>
    </div>
  )
}
