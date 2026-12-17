import { useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2 } from 'lucide-react'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { useIndex } from '@/lib/useIndex'
import { useApp } from '@/lib/store'
import { shortGroupName, topicWordIds } from '@/lib/data'
import { PageTitle, ProgressBar } from '@/components/ui'

export default function Topics() {
  const index = useIndex()
  const cards = useApp((s) => s.cards)
  const path = useApp((s) => s.path)
  const [group, setGroup] = useState<string | null>('all')
  const shown = index.groups.filter((_, i) => group === 'all' || group === String(i))
  // Chủ đề đang lấy từ mới: chủ đề đầu tiên trong lộ trình còn từ chưa học
  const current = path.find((slug) => {
    const t = index.groups.flatMap((g) => g.topics).find((x) => x.slug === slug)
    return t && topicWordIds(t).some((id) => !cards[id])
  })

  return (
    <div>
      <PageTitle sub="Chọn chủ đề để xem từ vựng hoặc đưa vào lộ trình học.">Chủ đề</PageTitle>
      {/* GlassSelect: danh sách "kéo giãn" ra từ nút trên một cổ chất lỏng */}
      <GlassSelect
        label="Nhóm"
        className="w-full"
        value={group}
        onValueChange={setGroup}
        options={[{ value: 'all', label: 'Tất cả nhóm' }, ...index.groups.map((g, i) => ({ value: String(i), label: shortGroupName(g.name) }))]}
      />
      {shown.map((g) => (
        <section key={g.name} className="mt-6">
          <h2 className="mb-3 text-lg font-bold">{g.name}</h2>
          <div className="grid grid-cols-2 gap-3">
            {g.topics.map((t) => {
              const ids = topicWordIds(t)
              const done = ids.filter((id) => cards[id]).length
              const inPath = path.includes(t.slug)
              const complete = done === ids.length
              return (
                <Link
                  key={t.slug}
                  to={`/topics/${t.slug}`}
                  className={`flex flex-col rounded-3xl border bg-white/75 p-4 shadow-[0_8px_24px_-14px_rgba(79,70,229,.25)] transition hover:-translate-y-0.5 dark:bg-slate-900/70 ${
                    inPath && !complete ? 'border-indigo-300 dark:border-indigo-700' : 'border-white/70 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <p className="leading-tight font-bold">{t.vi}</p>
                    {complete && <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{t.en}</p>
                  <div className="flex-1" />
                  <ProgressBar value={done / ids.length} className="mt-3 h-1.5" color={complete ? 'bg-emerald-500' : 'bg-indigo-500'} />
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {done}/{ids.length} từ
                    </span>
                    {t.slug === current ? (
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300">Đang học</span>
                    ) : (
                      inPath && !complete && <span className="text-slate-400">Lộ trình</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
