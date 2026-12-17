import { useState } from 'react'
import { ArrowLeft, ArrowRight, Brain, CalendarCheck, Keyboard } from 'lucide-react'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { useIndex } from '@/lib/useIndex'
import { useApp } from '@/lib/store'
import { shortGroupName } from '@/lib/data'
import { Panel } from '@/components/ui'

const PER_DAY = [
  { n: '3', label: 'Nhẹ nhàng', note: 'khoảng 5 phút mỗi ngày' },
  { n: '5', label: 'Vừa phải', note: 'khoảng 10 phút mỗi ngày' },
  { n: '10', label: 'Chăm chỉ', note: 'khoảng 15 phút mỗi ngày' },
  { n: '15', label: 'Tăng tốc', note: 'khoảng 25 phút mỗi ngày' },
] as const

export default function Onboarding() {
  const index = useIndex()
  const finish = useApp((s) => s.finishOnboarding)
  const [step, setStep] = useState(0)
  const [group, setGroup] = useState('1') // mặc định: Từ vựng cơ bản
  const [perDay, setPerDay] = useState<(typeof PER_DAY)[number]['n']>('5')
  const g = index.groups[Number(group)]
  const per = PER_DAY.find((p) => p.n === perDay)!

  return (
    <div className="pt-safe-6 pb-safe-4 mx-auto flex min-h-app max-w-lg flex-col px-5">
      <div className="mb-6 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-indigo-500' : 'bg-slate-900/10 dark:bg-white/10'}`} />
        ))}
      </div>

      {step === 0 && (
        <div className="animate-pop flex flex-1 flex-col">
          <img src="logo.svg" alt="" className="mb-5 size-16 rounded-3xl shadow-lg shadow-indigo-500/30" />
          <h1 className="text-[32px] leading-tight font-extrabold tracking-tight">Học từ vựng tiếng Anh, mỗi ngày một chút</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            {Object.keys(index.words).length.toLocaleString('vi-VN')} từ, {index.groups.reduce((n, x) => n + x.topics.length, 0)} chủ đề. Cách học dựa trên nghiên cứu:
          </p>
          <Panel className="mt-5 space-y-4">
            {[
              { icon: Brain, t: 'Ôn đúng lúc sắp quên', d: 'Thuật toán FSRS hẹn giờ ôn cho từng từ: nhớ lâu mà không phải ôn nhiều.' },
              { icon: Keyboard, t: 'Tự nhớ lại, không chỉ lật thẻ', d: 'Từ chọn đáp án, nghe, đến tự gõ lại từ và điền từ vào câu.' },
              { icon: CalendarCheck, t: '10 phút mỗi ngày', d: 'Mục tiêu nhỏ, giữ chuỗi ngày học liên tục để thành thói quen.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="flex gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                  <Icon className="size-6" />
                </div>
                <div>
                  <p className="font-bold">{t}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{d}</p>
                </div>
              </div>
            ))}
          </Panel>
          <div className="flex-1" />
          <GlassButton tint={0} size="lg" className="mt-6 w-full" icon={<ArrowRight />} onClick={() => setStep(1)}>
            Bắt đầu
          </GlassButton>
        </div>
      )}

      {step === 1 && (
        <div className="animate-pop flex flex-1 flex-col">
          <h1 className="text-2xl font-extrabold">Bạn muốn học gì trước?</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">Có thể đổi hoặc thêm chủ đề bất cứ lúc nào.</p>
          <GlassTabs
            aria-label="Nhóm từ vựng"
            orientation="vertical"
            size="lg"
            value={group}
            onValueChange={setGroup}
            className="mt-5 w-full"
            options={index.groups.map((x, i) => ({
              value: String(i),
              label: shortGroupName(x.name),
            }))}
          />
          <Panel className="mt-4">
            <p className="font-bold">{g.name}</p>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              {g.topics.length} chủ đề: {g.topics.map((t) => t.vi).join(', ')}
            </p>
          </Panel>
          <div className="flex-1" />
          <div className="mt-6 flex gap-3">
            <GlassButton tint={0} size="lg" aria-label="Quay lại" icon={<ArrowLeft />} className="w-12 !px-0" onClick={() => setStep(0)} />
            <GlassButton tint={0} size="lg" className="flex-1" onClick={() => setStep(2)}>
              Tiếp tục
            </GlassButton>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-pop flex flex-1 flex-col">
          <h1 className="text-2xl font-extrabold">Mỗi ngày học bao nhiêu từ mới?</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">Học đều mỗi ngày hiệu quả hơn học dồn. Nên bắt đầu nhẹ nhàng.</p>
          <GlassTabs
            aria-label="Số từ mới mỗi ngày"
            size="lg"
            value={perDay}
            onValueChange={setPerDay}
            className="mt-6 w-full justify-between"
            options={PER_DAY.map((p) => ({
              value: p.n,
              label: `${p.n} từ`,
            }))}
          />
          <Panel className="mt-4 text-center">
            <p className="text-5xl font-extrabold text-indigo-600 dark:text-indigo-300">{per.n}</p>
            <p className="mt-1 font-bold">{per.label}</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{per.note}</p>
          </Panel>
          <div className="flex-1" />
          <div className="mt-6 flex gap-3">
            <GlassButton tint={0} size="lg" aria-label="Quay lại" icon={<ArrowLeft />} className="w-12 !px-0" onClick={() => setStep(1)} />
            <GlassButton tint={0}
              size="lg"
              className="flex-1"
              onClick={() => finish(g.topics.map((t) => t.slug), Number(perDay))}
            >
              Vào học
            </GlassButton>
          </div>
        </div>
      )}
    </div>
  )
}
