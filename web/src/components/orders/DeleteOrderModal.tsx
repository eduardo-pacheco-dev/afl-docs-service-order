import { Modal } from '@carbon/react'
import type { ServiceOrder } from '../../types'

interface DeleteOrderModalProps {
  open: boolean
  order: ServiceOrder | null
  busy: boolean
  onClose: () => void
  onConfirm: () => void
}

function attachmentWarning(order: ServiceOrder | null): string | null {
  const count = order?.anexos?.length ?? 0
  if (count === 0) return null
  return count === 1
    ? 'O anexo vinculado também será excluído.'
    : `Os ${count} anexos vinculados também serão excluídos.`
}

export function DeleteOrderModal({ open, order, busy, onClose, onConfirm }: DeleteOrderModalProps) {
  const warning = attachmentWarning(order)

  return (
    <Modal
      open={open}
      danger
      size="sm"
      aria-label="Excluir ordem de serviço"
      modalLabel="Excluir ordem de serviço"
      modalHeading="Confirmar exclusão"
      primaryButtonText="Excluir"
      secondaryButtonText="Cancelar"
      dangerDescription="A ordem de serviço será excluída permanentemente."
      closeButtonLabel="Fechar"
      loadingStatus={busy ? 'active' : 'inactive'}
      loadingDescription="Excluindo ordem..."
      onRequestSubmit={onConfirm}
      onRequestClose={onClose}
    >
      <p>
        Tem certeza de que deseja excluir a ordem <strong>{order?.numeroOS}</strong> de{' '}
        <strong>{order?.cliente}</strong>? Essa ação não pode ser desfeita.
        {warning && <> {warning}</>}
      </p>
    </Modal>
  )
}
