import { createContext, use } from 'react'
import type { VocabIndex } from './types'

export const IndexContext = createContext<VocabIndex | null>(null)

export function useIndex(): VocabIndex {
  const v = use(IndexContext)
  if (!v) throw new Error('IndexContext chưa sẵn sàng')
  return v
}
