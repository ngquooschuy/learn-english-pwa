import { useEffect, useState } from 'react'

export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

/**
 * Chạy `fn` khi trang mới đã thật sự hiện ra. Trong lúc làn sóng chuyển trang (sweepPage) chạy,
 * Liquid Glass gắn `data-sweep` lên <html> và chỉ gỡ khi trang cũ đã bị quét hết. Không có làn sóng thì chạy ngay.
 * Trả về hàm hủy (dùng trong cleanup của useEffect).
 */
export function afterPageTurn(fn: () => void, maxWait = 5000): () => void {
  const root = document.documentElement
  let done = false
  const run = () => {
    if (done) return
    done = true
    observer.disconnect()
    clearTimeout(timer)
    fn()
  }
  const observer = new MutationObserver(() => {
    if (!root.hasAttribute('data-sweep')) run()
  })
  observer.observe(root, { attributes: true, attributeFilter: ['data-sweep'] })
  const timer = window.setTimeout(run, maxWait) // phòng khi thuộc tính không được gỡ
  if (!root.hasAttribute('data-sweep')) queueMicrotask(run)
  return () => {
    done = true
    observer.disconnect()
    clearTimeout(timer)
  }
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!ttsSupported) return []
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
}

function pickVoice(voiceURI: string): SpeechSynthesisVoice | undefined {
  const voices = englishVoices()
  return (
    voices.find((v) => v.voiceURI === voiceURI) ??
    voices.find((v) => v.lang === 'en-US' && /google|natural|online/i.test(v.name)) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices[0]
  )
}

export function speak(text: string, opts: { voiceURI?: string; rate?: number } = {}) {
  if (!ttsSupported || !text) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text.replace(/\s*\(.*?\)\s*/g, ' '))
  const v = pickVoice(opts.voiceURI ?? '')
  if (v) u.voice = v
  u.lang = v?.lang ?? 'en-US'
  u.rate = opts.rate ?? 0.9
  speechSynthesis.speak(u)
}

/** Danh sách giọng tiếng Anh; trình duyệt nạp giọng không đồng bộ nên cần lắng nghe sự kiện. */
export function useEnglishVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState(englishVoices)
  useEffect(() => {
    if (!ttsSupported) return
    const update = () => setVoices(englishVoices())
    speechSynthesis.addEventListener('voiceschanged', update)
    update()
    return () => speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])
  return voices
}
