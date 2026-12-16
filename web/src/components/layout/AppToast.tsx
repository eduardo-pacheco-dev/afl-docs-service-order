import { ToastNotification } from '@carbon/react'
import type { ToastState } from '../../hooks/useToast'

interface AppToastProps {
  toast: ToastState | null
  onDismiss: () => void
}

export function AppToast({ toast, onDismiss }: AppToastProps) {
  if (!toast) return null

  return (
    <div className="toast-container">
      <ToastNotification
        key={toast.id}
        kind={toast.kind}
        lowContrast
        role={toast.kind === 'error' ? 'alert' : 'status'}
        title={toast.title}
        subtitle={toast.subtitle}
        aria-label="Fechar notificação"
        onCloseButtonClick={onDismiss}
      />
    </div>
  )
}
