import { Component, type ErrorInfo, type ReactNode } from 'react'

/** Bắt lỗi khi render để không bao giờ hiện màn hình trống; tiến độ học vẫn an toàn trong localStorage. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
        <p className="text-5xl">😵</p>
        <h1 className="mt-4 text-xl font-extrabold">Ứng dụng gặp lỗi</h1>
        <p className="mt-2 text-sm text-slate-500">Tiến độ học của bạn vẫn được giữ nguyên. Hãy tải lại trang.</p>
        <pre className="mt-4 max-w-full overflow-x-auto rounded-xl bg-white/70 p-3 text-left text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
          {this.state.error.message}
        </pre>
        <button
          onClick={() => {
            location.hash = '#/'
            location.reload()
          }}
          className="mt-6 rounded-full bg-indigo-600 px-6 py-3 font-bold text-white"
        >
          Về trang chủ
        </button>
      </div>
    )
  }
}
