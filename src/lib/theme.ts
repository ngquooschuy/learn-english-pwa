import { useEffect } from 'react'
import { flushSync } from 'react-dom'
import { flushGlassRuntime } from '@/components/liquid-glass/controls/glass/runtime'
import { getGlassEngine } from '@/components/liquid-glass/engine'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { useApp, type Theme } from './store'

/** Màu thanh trạng thái (meta theme-color) theo nền của từng giao diện */
const BAR: Record<Theme, string> = { light: '#eef2ff', dark: '#020617' }

/** Bật/tắt class `dark` trên <html>; Tailwind, CSS `color-scheme` và Liquid Glass đều theo class này. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme])
}

/** Đồng bộ giao diện với cài đặt đã lưu (gọi một lần ở gốc app). */
export function useThemeSync() {
  const theme = useApp((s) => s.settings.theme)
  useEffect(() => {
    applyTheme(theme)
  }, [theme])
}

/**
 * Hiệu ứng đổi giao diện y như trang tài liệu Liquid Glass (docs/sweep, mục "A turn of its own"):
 * trang nghiêng về phía trên trong 620 ms, giao diện đổi, rồi một dải sáng hẹp chạy xuống trong 2,7 s,
 * giao diện mới hiện ra phía sau. Các số lấy nguyên từ ví dụ `TURN` trong tài liệu.
 */
const TURN = {
  gather: 620,
  hold: 1,
  strike: 1,
  snap: 440,
  release: 220,
  run: 2700,
  tight: 28,
  curve: 0.12,
  alpha: 1.1,
  brightness: 1.15,
  dim: 1.15,
  swell: 0.15,
  tones: 0,
  soft: 1.2,
  dusk: 0.09,
}

let webgl2: boolean | null = null
/** Máy này có chạy được làn sóng không (cùng điều kiện sweepPage kiểm tra, trừ "đang có làn sóng khác"). */
function canEverSweep(): boolean {
  webgl2 ??= !!document.createElement('canvas').getContext('webgl2')
  return (
    webgl2 &&
    !document.hidden &&
    typeof document.startViewTransition === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const currentTheme = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

/** Lần đổi đang chờ: chỉ giữ lựa chọn mới nhất */
let pending: { next: Theme; control: Element } | null = null
let retry = 0
/** Một làn sóng (kể cả lúc tan dần) kéo dài khoảng 4–6,5 s; chờ quá lâu thì đổi luôn không hiệu ứng */
const MAX_WAIT = 9000

function tryTurn(since: number) {
  clearTimeout(retry)
  const p = pending
  if (!p) return
  const { next } = p
  // Gạt qua rồi gạt lại trong lúc chờ: giao diện đã đúng, không cần làn sóng nữa
  if (next === currentTheme()) {
    pending = null
    useApp.getState().updateSettings({ theme: next })
    return
  }
  const change = () => {
    applyTheme(next)
    // Cập nhật cài đặt ngay trong lượt chuyển, để giao diện mới đã sẵn sàng phía sau dải sáng
    flushSync(() => useApp.getState().updateSettings({ theme: next }))
    // Vẽ lại toàn bộ nút kính và công tắc ngay trước khi View Transition / làn sóng chụp khung hình mới
    getGlassEngine()?.flush()
    flushGlassRuntime()
  }
  // Nút có thể đã rời trang (người dùng chuyển tab trong lúc chờ): khi đó cho làn sóng đi từ mép trên giữa màn hình
  const from = p.control.isConnected ? p.control : document.body
  if (sweepPage({ ...sweepFrom(from, 'top'), tune: TURN, work: Promise.resolve(), change })) {
    pending = null
    return
  }
  // sweepPage trả false trong khi máy chạy được hiệu ứng = làn sóng trước vẫn đang chạy
  // (thư viện không cho chạy chồng hai làn sóng). Chờ nó xong rồi mới chạy làn sóng ngược lại.
  if (canEverSweep() && performance.now() - since < MAX_WAIT) {
    retry = window.setTimeout(() => tryTurn(since), 120)
    return
  }
  pending = null
  change()
}

/**
 * Đổi giao diện bằng làn sóng của sweepPage, xuất phát từ nút được bấm.
 * - Đang có làn sóng trước chạy dở (vd. vừa bật tối đã tắt ngay): làn sóng ngược lại chạy ngay khi làn trước xong.
 * - Không chạy được hiệu ứng (giảm chuyển động, không có WebGL2/View Transitions…) thì đổi ngay.
 */
export function turnTheme(next: Theme, control: Element) {
  pending = { next, control }
  tryTurn(performance.now())
}
