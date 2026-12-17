import { Suspense, use } from 'react'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { loadTopicDetails } from '@/lib/data'
import { useIndex } from '@/lib/useIndex'
import { useApp } from '@/lib/store'
import { mastery, MASTERY_LABEL } from '@/lib/srs'
import type { Section } from '@/lib/types'
import { MASTERY_DOT, SpeakButton, WordImage } from './ui'

function Sections({ slug, id }: { slug: string; id: string }) {
  const details = use(loadTopicDetails(slug))
  const sections: Section[] = details[id] ?? []
  return (
    <div className="space-y-4">
      {sections.map(([title, lines], i) => (
        <section key={i}>
          <h4 className="mb-1.5 text-xs font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-300">{title}</h4>
          <div className="space-y-1 text-[15px] leading-relaxed">
            {lines.map(([kind, segs], j) => (
              <p
                key={j}
                className={
                  kind === 'translation'
                    ? 'pl-3 text-slate-500 italic dark:text-slate-400'
                    : kind === 'example'
                      ? 'border-l-2 border-indigo-300 pl-3 dark:border-indigo-700'
                      : ''
                }
              >
                {segs.map(([t, b], k) =>
                  b ? (
                    <strong key={k} className="font-semibold">
                      {t}
                    </strong>
                  ) : (
                    <span key={k}>{t}</span>
                  ),
                )}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Phần đầu thẻ từ: ảnh, từ, IPA, nghĩa */
export function WordHeader({ id, big = false }: { id: string; big?: boolean }) {
  const w = useIndex().words[id]
  return (
    <div className="flex flex-col items-center text-center">
      {/* Ảnh co theo chiều cao màn hình để thẻ từ mới vừa một màn, không phải cuộn */}
      <WordImage src={w.img} alt={w.w} className={big ? 'mb-3 h-[clamp(7rem,22dvh,11rem)] w-full' : 'mb-3 h-36 w-full'} />
      <div className="flex items-center gap-3">
        <h2 className={`${big ? 'text-4xl' : 'text-3xl'} font-extrabold tracking-tight`}>{w.w}</h2>
        <SpeakButton text={w.w} />
      </div>
      <p className="mt-1.5 text-slate-500 dark:text-slate-400">
        {w.i && <span className="font-mono">{w.i}</span>}
        {w.p && <span className="ml-2 rounded-md bg-slate-900/5 px-1.5 py-0.5 text-xs dark:bg-white/10">{w.p}</span>}
      </p>
      <p className="mt-2 text-xl font-bold text-emerald-600 dark:text-emerald-400">{w.m}</p>
    </div>
  )
}

export function WordSections({ id }: { id: string }) {
  const w = useIndex().words[id]
  return (
    <Suspense fallback={<p className="text-center text-sm text-slate-400">Đang tải ví dụ…</p>}>
      <Sections slug={w.t} id={id} />
    </Suspense>
  )
}

/** Chi tiết từ trong GlassDialog: tấm kính nổi lên giữa màn hình, trang phía sau mờ đi. */
export function WordDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const card = useApp((s) => (id ? s.cards[id] : undefined))
  const m = mastery(card)
  return (
    <GlassDialog open={!!id} onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent className="max-h-[86dvh] w-[min(30rem,calc(100%-1.5rem))] overflow-y-auto">
        {id && (
          <>
            <GlassDialogTitle className="sr-only">Chi tiết từ</GlassDialogTitle>
            <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <span className={`size-2.5 rounded-full ${MASTERY_DOT[m]}`} />
              {MASTERY_LABEL[m]}
              {card && card.dueAt > Date.now() && ` · ôn lại ${new Date(card.dueAt).toLocaleDateString('vi-VN')}`}
            </span>
            <WordHeader id={id} />
            <hr className="border-slate-900/10 dark:border-white/10" />
            <WordSections id={id} />
            <GlassDialogFooter>
              <GlassDialogClose variant="solid">Đóng</GlassDialogClose>
            </GlassDialogFooter>
          </>
        )}
      </GlassDialogContent>
    </GlassDialog>
  )
}
