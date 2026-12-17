import { useEffect, useRef, useState } from 'react'
import { Download, Play, RotateCcw, Upload } from 'lucide-react'
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator, GlassTabs } from '@/components/liquid-glass'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { warmSweep } from '@/components/liquid-glass/glass-sweep'
import { exportData, useApp } from '@/lib/store'
import { turnTheme } from '@/lib/theme'
import { speak, ttsSupported, useEnglishVoices } from '@/lib/tts'
import { dayKey } from '@/lib/date'
import { PageTitle, Panel } from '@/components/ui'

const PER_DAY = ['3', '5', '8', '10', '15'] as const

export default function Settings() {
  const { settings, updateSettings, importData, reset } = useApp()
  const voices = useEnglishVoices()
  const fileRef = useRef<HTMLInputElement>(null)
  const perDay = PER_DAY.find((n) => Number(n) === settings.newPerDay) ?? null

  // Công tắc giao diện: núm gạt đổi ngay khi bấm; giao diện đổi sau, theo làn sóng (turnTheme).
  const themeRef = useRef<HTMLDivElement>(null)
  const [darkSwitch, setDarkSwitch] = useState(settings.theme === 'dark')
  useEffect(() => setDarkSwitch(settings.theme === 'dark'), [settings.theme])
  // Chuẩn bị sẵn shader và ảnh chụp trang cho làn sóng khi rảnh, để lần đổi đầu tiên không giật (theo tài liệu warmSweep)
  useEffect(() => {
    if (themeRef.current) return warmSweep(themeRef.current, 'top')
  }, [])

  const doExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `tu-vung-sao-luu-${dayKey()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Đã xuất file sao lưu')
  }

  const doImport = async (f: File) => {
    try {
      importData(await f.text())
      toast.success('Đã khôi phục tiến độ học')
    } catch (e) {
      toast.error('Không khôi phục được', { description: (e as Error).message })
    }
  }

  return (
    <div className="space-y-4">
      <PageTitle>Cài đặt</PageTitle>

      <Panel>
        {/* Khung bao công tắc: điểm xuất phát của hiệu ứng đổi giao diện và được giữ nguyên (không nghiêng theo trang) trong lúc đổi */}
        <div ref={themeRef}>
          <Switch
            label="Chế độ tối"
            description="Tắt để dùng giao diện sáng (mặc định)"
            labelSide="left"
            checked={darkSwitch}
            onChange={(on) => {
              setDarkSwitch(on) // núm gạt chạy ngay, giao diện đổi theo làn sóng
              turnTheme(on ? 'dark' : 'light', themeRef.current!)
            }}
          />
        </div>
      </Panel>

      <Panel className="space-y-5">
        <div>
          <p className="font-semibold">Từ mới mỗi ngày</p>
          <p className="mb-3 text-sm text-slate-500">Học đều đặn tốt hơn học nhiều một lúc</p>
          <GlassTabs
            aria-label="Số từ mới mỗi ngày"
            value={perDay}
            onValueChange={(v) => updateSettings({ newPerDay: Number(v) })}
            className="w-full justify-between"
            options={PER_DAY.map((n) => ({ value: n, label: n, 'aria-label': `${n} từ` }))}
          />
        </div>
        <Switch
          label="Tự động phát âm"
          description="Đọc từ khi xem thẻ và khi có đáp án"
          labelSide="left"
          checked={settings.autoplay}
          onChange={(v) => updateSettings({ autoplay: v })}
        />
      </Panel>

      <Panel className="space-y-4">
        <h2 className="font-bold">Giọng đọc</h2>
        {!ttsSupported ? (
          <p className="text-sm text-slate-500">Trình duyệt này không hỗ trợ đọc văn bản.</p>
        ) : (
          <>
            <GlassSelect
              label="Giọng"
              className="w-full"
              value={settings.voice || 'auto'}
              onValueChange={(v) => updateSettings({ voice: !v || v === 'auto' ? '' : v })}
              options={[{ value: 'auto', label: 'Tự chọn giọng phù hợp' }, ...voices.map((v) => ({ value: v.voiceURI, label: `${v.name} (${v.lang})` }))]}
            />
            <RangeSlider
              label="Tốc độ đọc (%)"
              min={60}
              max={120}
              step={5}
              value={Math.round(settings.rate * 100)}
              onChange={(v) => updateSettings({ rate: v / 100 })}
            />
            <GlassButton tint={0}
              className="w-full"
              icon={<Play />}
              iconPosition="start"
              onClick={() => speak('Practice makes perfect.', { voiceURI: settings.voice, rate: settings.rate })}
            >
              Nghe thử
            </GlassButton>
          </>
        )}
      </Panel>

      <Panel>
        <h2 className="font-bold">Sao lưu tiến độ</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">Tiến độ chỉ lưu trên thiết bị này. Hãy sao lưu để chuyển sang máy khác.</p>
        {/* Hai hành động liên quan -> một GlassButtonGroup, chung một khối kính */}
        <GlassButtonGroup material="clear" tint={0} aria-label="Sao lưu" className="w-full">
          <GlassButtonGroupItem className="flex-1" onClick={doExport}>
            <Download /> Xuất file
          </GlassButtonGroupItem>
          <GlassButtonGroupSeparator />
          <GlassButtonGroupItem className="flex-1" onClick={() => fileRef.current?.click()}>
            <Upload /> Nhập file
          </GlassButtonGroupItem>
        </GlassButtonGroup>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) doImport(f)
            e.target.value = ''
          }}
        />
      </Panel>

      <Panel>
        <h2 className="font-bold text-rose-600">Xóa dữ liệu</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">Xóa toàn bộ tiến độ học trên thiết bị này.</p>
        <GlassDialog alert>
          <GlassDialogTrigger tint={0} className="w-full" icon={<RotateCcw />} iconPosition="start">
            Học lại từ đầu
          </GlassDialogTrigger>
          <GlassDialogContent>
            <GlassDialogTitle>Xóa toàn bộ tiến độ?</GlassDialogTitle>
            <GlassDialogDescription>Mọi từ đã học, lịch ôn và chuỗi ngày học sẽ bị xóa. Không thể hoàn tác.</GlassDialogDescription>
            <GlassDialogFooter>
              <GlassDialogClose>Hủy</GlassDialogClose>
              <GlassDialogClose variant="destructive" onClick={() => reset()}>
                Xóa
              </GlassDialogClose>
            </GlassDialogFooter>
          </GlassDialogContent>
        </GlassDialog>
      </Panel>

      <p className="px-2 pb-4 text-center text-xs text-slate-500">
        Nội dung từ vựng và hình ảnh: halaenglish.com. Dùng cho mục đích học tập cá nhân.
        <br />
        Giao diện: Liquid Glass UI.
      </p>
    </div>
  )
}
