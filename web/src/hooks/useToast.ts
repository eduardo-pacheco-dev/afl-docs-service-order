import { useCallback, useEffect, useState } from 'react'

export type ToastKind = 'success' | 'error'

export interface ToastState {
  id: number
  kind: ToastKind
  title: string
  subtitle?: string
}

export type ToastInput = Omit<ToastState, 'id'>

const TOAST_TIMEOUT_MS = 6000

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), TOAST_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = useCallback((input: ToastInput) => {
    setToast({ ...input, id: Date.now() })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  return { toast, showToast, dismissToast }
}
