import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { ArrowLeft, ListPlus, Minus, Star } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { useIndex } from '@/lib/useIndex'
import { useApp } from '@/lib/store'
import { topicBySlug, topicWordIds } from '@/lib/data'
import { mastery } from '@/lib/srs'
import { MASTERY_DOT, Panel, ProgressBar, SpeakButton } from '@/components/ui'
import { WordDialog } from '@/components/WordDetail'

export default function TopicDetail() {
  const { slug = '' } = useParams()
  const index = useIndex()
  const { cards, path, setPath } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const topic = topicBySlug(index, slug)
  if (!topic) return <Navigate to="/topics" replace />

  const ids = topicWordIds(topic)
  const done = ids.filter((id) => cards[id]).length
  const inPath = path.includes(slug)
  const isFirst = path[0] === slug
  const complete = done === ids.length

  return (
    <div>
      <GlassButton tint={0} asChild size="sm" icon={<ArrowLeft />} iconPosition="start">
        <Link to="/topics">Chủ đề</Link>
      </GlassButton>
      <h1 className="mt-4 text-[30px] leading-tight font-extrabold tracking-tight">{topic.vi}</h1>
      <p className="text-slate-600 dark:text-slate-400">{topic.en}</p>
      <ProgressBar value={done / ids.length} className="mt-4" />
      <p className="mt-1.5 text-sm text-slate-500">
        Đã học {done}/{ids.length} từ
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {!isFirst && !complete && (
          <GlassButton tint={0}
            icon={<Star />}
            iconPosition="start"
            onClick={() => {
              setPath([slug, ...path.filter((s) => s !== slug)])
              toast.success('Đã đổi chủ đề', { description: `Từ mới hằng ngày sẽ lấy từ "${topic.vi}".` })
            }}
          >
            Học chủ đề này tiếp theo
          </GlassButton>
        )}
        {isFirst && !complete && (
          <p className="rounded-full bg-indigo-500/10 px-4 py-2.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Từ mới hằng ngày đang lấy từ chủ đề này</p>
        )}
        {!inPath ? (
          <GlassButton tint={0}
            icon={<ListPlus />}
            iconPosition="start"
            onClick={() => {
              setPath([...path, slug])
              toast('Đã thêm vào lộ trình', { description: topic.vi })
            }}
          >
            Thêm vào lộ trình
          </GlassButton>
        ) : (
          path.length > 1 && (
            <GlassButton tint={0} icon={<Minus />} iconPosition="start" onClick={() => setPath(path.filter((s) => s !== slug))}>
              Bỏ khỏi lộ trình
            </GlassButton>
          )
        )}
      </div>

      {topic.lessons.map((lesson, li) => (
        <section key={li} className="mt-6">
          <h2 className="font-bold">{lesson.name}</h2>
          {lesson.desc && <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">{lesson.desc}</p>}
          <Panel className="divide-y divide-slate-900/5 overflow-hidden !p-0 dark:divide-white/5">
            {lesson.words.map((id) => {
              const w = index.words[id]
              const m = mastery(cards[id])
              return (
                <div
                  key={id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpen(id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setOpen(id)
                  }}
                  className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-indigo-500/5"
                >
                  <span className={`size-2.5 shrink-0 rounded-full ${MASTERY_DOT[m]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{w.w}</p>
                    <p className="truncate text-sm text-slate-500">{w.m}</p>
                  </div>
                  <SpeakButton text={w.w} size="sm" />
                </div>
              )
            })}
          </Panel>
        </section>
      ))}
      <WordDialog id={open} onClose={() => setOpen(null)} />
    </div>
  )
}
