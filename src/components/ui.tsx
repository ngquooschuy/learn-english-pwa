import { useState, type ReactNode } from 'react'
import { ImageOff, Volume2 } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { speak } from '@/lib/tts'
import { useApp } from '@/lib/store'
import type { Mastery } from '@/lib/srs'

/**
 * Nền gradient cho cả app. Kính "trong" (clear) của Liquid Glass khúc xạ những gì nằm sau nó,
 * nên cần có màu ở phía sau. Kính chỉ "thấy" màu nền và gradient, không thấy blur hay filter.
 *
 * KHÔNG dùng `position: fixed`: ảnh chụp trang mà kính dùng để khúc xạ (dom-snapshot.ts) vẽ mọi phần tử fixed
 * SAU CÙNG, đè lên nội dung, bất kể z-index. Khi đó mọi nút kính chỉ thấy gradient (gần đen ở chế độ tối,
 * gần trắng ở chế độ sáng) thay vì thấy khung và chữ phía sau. Vì vậy nền này là `absolute` trong khung bọc `relative` ở App.
 */
export function Backdrop() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 bg-indigo-50 bg-[radial-gradient(60%_45%_at_0%_0%,#c7d2fe_0%,transparent_70%),radial-gradient(55%_40%_at_100%_10%,#fbcfe8_0%,transparent_70%),radial-gradient(60%_45%_at_100%_100%,#bae6fd_0%,transparent_70%),radial-gradient(50%_35%_at_0%_90%,#fde68a_0%,transparent_70%)] dark:bg-slate-950 dark:bg-[radial-gradient(60%_45%_at_0%_0%,#312e81_0%,transparent_70%),radial-gradient(55%_40%_at_100%_10%,#701a75_0%,transparent_70%),radial-gradient(60%_45%_at_100%_100%,#0c4a6e_0%,transparent_70%),radial-gradient(50%_35%_at_0%_90%,#78350f_0%,transparent_70%)]"
    />
  )
}

/** Khung chứa thường (không phải kính) — theo quy tắc của Liquid Glass: kính chỉ dành cho nút. */
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-3xl border border-white/70 bg-white/75 p-4 shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_-12px_rgba(79,70,229,.18)] dark:border-white/10 dark:bg-slate-900/70 ${className}`}
    >
      {children}
    </div>
  )
}

/** Nút phát âm: GlassButton với màu mặc định của thư viện, chỉ chỉnh kích thước cho nút chỉ có biểu tượng. */
export function SpeakButton({ text, size = 'md' }: { text: string; size?: 'sm' | 'md' | 'lg' }) {
  const { voice, rate } = useApp((s) => s.settings)
  const width = size === 'sm' ? 'w-8' : size === 'lg' ? 'w-12' : 'w-10'
  return (
    <GlassButton tint={0}
      aria-label={`Nghe phát âm ${text}`}
      size={size}
      icon={<Volume2 />}
      className={`${width} !px-0`}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, { voiceURI: voice, rate })
      }}
    />
  )
}

export function ProgressBar({ value, className = '', color = 'bg-indigo-500' }: { value: number; className?: string; color?: string }) {
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10 ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  )
}

export function Ring({ value, size = 120, stroke = 12, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#34d399" />
            <stop offset="1" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-slate-900/10 dark:stroke-white/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, value))}
          stroke="url(#ring-grad)"
          className="fill-none transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

export const MASTERY_DOT: Record<Mastery, string> = {
  new: 'bg-slate-300 dark:bg-slate-600',
  learning: 'bg-amber-400',
  young: 'bg-sky-500',
  mature: 'bg-emerald-500',
}

/** Ảnh minh họa; không có ảnh (404 ở nguồn) hoặc tải lỗi thì hiện ô "chưa có ảnh" thay vì khung trống. */
export function WordImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const box = `rounded-2xl bg-white/60 dark:bg-slate-800/60 ${className}`
  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={`${alt} (chưa có ảnh)`} className={`flex flex-col items-center justify-center gap-1.5 text-slate-400 ${box}`}>
        <ImageOff className="size-8" />
        <span className="text-xs">Chưa có ảnh</span>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
      className={`object-contain ${box}`}
    />
  )
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-4">
      <h1 className="text-[28px] font-extrabold tracking-tight">{children}</h1>
      {sub && <p className="text-sm text-slate-600 dark:text-slate-400">{sub}</p>}
    </header>
  )
}
