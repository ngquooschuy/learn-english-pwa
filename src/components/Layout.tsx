import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { BarChart3, House, LayoutGrid, Settings } from 'lucide-react'
import { GlassTabs } from '@/components/liquid-glass'

// iconOnly: tab chỉ hiện biểu tượng, kể cả khi đang mở (tên vẫn có trong aria-label cho trình đọc màn hình)
const TABS = [
  { value: '/', label: 'Hôm nay', icon: House, iconOnly: true },
  { value: '/topics', label: 'Chủ đề', icon: LayoutGrid, iconOnly: false },
  { value: '/stats', label: 'Thống kê', icon: BarChart3, iconOnly: false },
  { value: '/settings', label: 'Cài đặt', icon: Settings, iconOnly: false },
] as const
type Tab = (typeof TABS)[number]['value']

function currentTab(pathname: string): Tab {
  const hit = TABS.filter((t) => t.value !== '/').find((t) => pathname.startsWith(t.value))
  return hit?.value ?? '/'
}

export default function Layout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const active = currentTab(pathname)

  // Dùng khối {}: scrollTo() ở trình duyệt mới trả về Promise, React sẽ coi đó là hàm dọn dẹp và gây lỗi.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="mx-auto flex min-h-app max-w-lg flex-col">
      {/* Chừa vùng an toàn phía trên (Dynamic Island) và phía dưới vừa đủ cho thanh điều hướng nổi */}
      <main className="pt-safe-4 flex-1 px-4 pb-[calc(max(env(safe-area-inset-bottom),0.75rem)+5.25rem)]">
        <Outlet />
      </main>
      {/* Thanh điều hướng nổi: GlassTabs, ống kính trượt sang tab được chọn.
          Tab đang mở hiện chữ (trừ Trang chủ chỉ có biểu tượng), các tab khác chỉ có biểu tượng. */}
      <nav className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4">
        <GlassTabs<Tab>
          aria-label="Điều hướng"
          size="lg"
          value={active}
          onValueChange={(v) => navigate(v)}
          className="pointer-events-auto mb-1"
          options={TABS.map(({ value, label, icon: Icon, iconOnly }) => ({
            value,
            icon: <Icon />,
            label: value === active && !iconOnly ? label : '',
            'aria-label': label,
          }))}
        />
      </nav>
    </div>
  )
}
