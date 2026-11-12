import type { HistoryItem } from './types'

const KEY = 'prompt-builder:history:v1'
const MAX = 50

// 端末やブラウザによってはストレージが使えないので、失敗しても止まらないようにする
export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as HistoryItem[]) : []
  } catch {
    return []
  }
}

export function saveHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX)))
  } catch {
    /* 保存できなくても動作は続ける */
  }
}
