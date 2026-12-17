/** Chuẩn hóa câu trả lời: không phân biệt hoa thường, dấu gạch, dấu nháy, "to" ở đầu... */
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[‐-―-]/g, ' ')
    .replace(/[.,!?;:"“”]/g, '')
    .replace(/^to\s+/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Các đáp án chấp nhận cho một từ, ví dụ "Artificial Intelligence (AI)" -> cả cụm và "ai". */
export function acceptedAnswers(word: string): string[] {
  const out = new Set<string>()
  out.add(normalize(word.replace(/\s*\(.*?\)\s*/g, ' ')))
  for (const m of word.matchAll(/\((.*?)\)/g)) out.add(normalize(m[1]))
  out.add(normalize(word))
  return [...out].filter(Boolean)
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

export type Check = 'correct' | 'almost' | 'wrong'

/** So sánh câu gõ với đáp án; cho phép sai 1–2 ký tự với từ dài (tính là "gần đúng"). */
export function checkTyped(input: string, answers: string[]): Check {
  const v = normalize(input)
  if (!v) return 'wrong'
  if (answers.includes(v)) return 'correct'
  for (const a of answers) {
    const tol = a.length >= 10 ? 2 : a.length >= 5 ? 1 : 0
    if (tol && levenshtein(v, a) <= tol) return 'almost'
  }
  return 'wrong'
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
