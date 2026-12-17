import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
// Be Vietnam Pro, đóng gói cùng app (Fontsource): không gọi Google Fonts, dùng được offline.
// Chỉ nạp các độ đậm app dùng; mỗi file đã chia sẵn phần chữ tiếng Việt / latin, trình duyệt chỉ tải phần cần.
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/400-italic.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/be-vietnam-pro/800.css'
import './index.css'

registerSW({ immediate: true })

// Kính Liquid Glass vẽ lại chữ phía sau nó lên canvas. Font nạp xong sau lần vẽ đầu thì báo engine vẽ lại
// (engine vẽ lại mọi tấm kính khi có sự kiện resize), để chữ trong kính cũng là Be Vietnam Pro.
document.fonts?.ready.then(() => window.dispatchEvent(new Event('resize')))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
