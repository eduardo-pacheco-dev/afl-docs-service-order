import type { OrderComment } from '../types'

export function commentInitials(identifier: string): string {
  const localPart = identifier.includes('@') ? identifier.split('@')[0] : identifier
  const parts = localPart.split(/[._\-\s]+/).filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function newestCommentsFirst(comments: OrderComment[]): OrderComment[] {
  return [...comments].reverse()
}
