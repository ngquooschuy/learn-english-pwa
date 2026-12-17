import type { Topic, TopicDetails, VocabIndex } from './types'

const base = import.meta.env.BASE_URL

let indexPromise: Promise<VocabIndex> | null = null
export function loadIndex(): Promise<VocabIndex> {
  indexPromise ??= fetch(`${base}data/index.json`).then((r) => {
    if (!r.ok) throw new Error('Không tải được dữ liệu từ vựng')
    return r.json() as Promise<VocabIndex>
  })
  return indexPromise
}

const detailCache = new Map<string, Promise<TopicDetails>>()
export function loadTopicDetails(slug: string): Promise<TopicDetails> {
  let p = detailCache.get(slug)
  if (!p) {
    p = fetch(`${base}data/topics/${slug}.json`).then((r) => r.json() as Promise<TopicDetails>)
    detailCache.set(slug, p)
  }
  return p
}

export function allTopics(index: VocabIndex): Topic[] {
  return index.groups.flatMap((g) => g.topics)
}

export function topicBySlug(index: VocabIndex, slug: string): Topic | undefined {
  return allTopics(index).find((t) => t.slug === slug)
}

export function topicWordIds(topic: Topic): string[] {
  return topic.lessons.flatMap((l) => l.words)
}

/** Tên ngắn của nhóm, dùng cho bộ lọc và nhãn */
export function shortGroupName(name: string): string {
  return name
    .replace(/^Từ vựng tiếng Anh /i, '')
    .replace(/^Từ vựng /i, '')
    .replace(/^Tiếng Anh /i, '')
    .replace(/ theo chủ đề$/i, '')
    .replace(/^./, (c) => c.toUpperCase())
}
