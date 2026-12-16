import type { OrderComment } from '../types'

export function commentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function newestCommentsFirst(comments: OrderComment[]): OrderComment[] {
  return [...comments].reverse()
}
