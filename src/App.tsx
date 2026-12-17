import { Suspense, use } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { GlassToaster } from '@/components/liquid-glass/glass-toast'
import { IndexContext } from '@/lib/useIndex'
import { loadIndex } from '@/lib/data'
import { initScheduler } from '@/lib/srs'
import { useApp } from '@/lib/store'
import { useThemeSync } from '@/lib/theme'
import ErrorBoundary from '@/components/ErrorBoundary'
import Layout from '@/components/Layout'
import { Backdrop } from '@/components/ui'
import Home from '@/pages/Home'
import Onboarding from '@/pages/Onboarding'
import Session from '@/pages/Session'
import Topics from '@/pages/Topics'
import TopicDetail from '@/pages/TopicDetail'
import Stats from '@/pages/Stats'
import Settings from '@/pages/Settings'

const boot = Promise.all([loadIndex(), initScheduler()]).then(([index]) => index)

function Routed() {
  const index = use(boot)
  const onboarded = useApp((s) => s.onboarded)
  return (
    <IndexContext value={index}>
      <HashRouter>
        {!onboarded ? (
          <Onboarding />
        ) : (
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="topics" element={<Topics />} />
              <Route path="topics/:slug" element={<TopicDetail />} />
              <Route path="stats" element={<Stats />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="session" element={<Session />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </HashRouter>
    </IndexContext>
  )
}

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 text-slate-500">
      <img src="logo.svg" alt="" className="size-16 animate-pulse rounded-2xl" />
      <p>Đang tải từ vựng…</p>
    </div>
  )
}

export default function App() {
  useThemeSync()
  return (
    <ErrorBoundary>
      {/* Khung bọc relative: nền gradient nằm absolute bên trong (xem Backdrop), cao bằng toàn bộ nội dung */}
      <div className="relative isolate min-h-dvh">
        <Backdrop />
        <Suspense fallback={<Splash />}>
          <Routed />
        </Suspense>
      </div>
      <GlassToaster side="top" align="center" aria-label="Thông báo" labels={{ less: 'Thu gọn', clear: 'Xóa hết' }} />
    </ErrorBoundary>
  )
}
