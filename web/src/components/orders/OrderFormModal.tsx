import { useEffect, useState } from 'react'
import { InlineNotification, Modal } from '@carbon/react'
import type { ServiceOrder, ServiceOrderInput } from '../../types'
import {
  completionRequirementMessage,
  createEmptyOrderForm,
  firstMissingRequiredField,
  orderToForm,
} from '../../lib/orderForm'
import { OrderFormFields } from './OrderFormFields'

interface OrderFormModalProps {
  open: boolean
  order: ServiceOrder | null
  saving: boolean
  onClose: () => void
  onSubmit: (input: ServiceOrderInput) => void
}

export function OrderFormModal({ open, order, saving, onClose, onSubmit }: OrderFormModalProps) {
  const [form, setForm] = useState<ServiceOrderInput>(createEmptyOrderForm)
  const [attempted, setAttempted] = useState(false)

  // O TextInput do Carbon não aplica role="alert" à mensagem de erro (como o
  // TextArea faz). Marcamos as mensagens para que sejam anunciadas por
  // tecnologias assistivas assim que aparecerem.
  useEffect(() => {
    if (!open || !attempted) return
    for (const id of ['order-cliente-error-msg', 'order-vendor-error-msg']) {
      document.getElementById(id)?.setAttribute('role', 'alert')
    }
  }, [open, attempted, form.cliente, form.vendor])

  useEffect(() => {
    if (!open) return
    setAttempted(false)
    setForm(order ? orderToForm(order) : createEmptyOrderForm())
  }, [open, order])

  function setField<K extends keyof ServiceOrderInput>(key: K, value: ServiceOrderInput[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  const missingRequiredField = firstMissingRequiredField(form)
  const completionMessage = completionRequirementMessage(order)
  const completionBlocked = form.status === 'Concluída' && completionMessage !== null

  function handleSubmit(): void {
    setAttempted(true)
    if (saving) return

    if (missingRequiredField) {
      document.getElementById(missingRequiredField)?.focus()
      return
    }
    if (completionBlocked) {
      document.getElementById('order-status')?.focus()
      return
    }

    onSubmit(form)
  }

  return (
    <Modal
      open={open}
      size="lg"
      hasScrollingContent
      aria-label={order ? `Editar ${order.numeroOS}` : 'Nova ordem de serviço'}
      modalLabel={order ? `Editar ${order.numeroOS}` : 'Nova ordem de serviço'}
      modalHeading="Dados da ordem"
      primaryButtonText="Salvar"
      secondaryButtonText="Cancelar"
      closeButtonLabel="Fechar"
      selectorPrimaryFocus="#order-cliente"
      loadingStatus={saving ? 'active' : 'inactive'}
      loadingDescription="Salvando ordem..."
      loadingIconDescription="Salvando"
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      {attempted && missingRequiredField && (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Preencha os campos obrigatórios"
          subtitle="Informe cliente, vendor e descrição do serviço antes de salvar."
          className="form-notification"
        />
      )}

      {attempted && !missingRequiredField && completionBlocked && (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Documentos obrigatórios para concluir a OS"
          subtitle={completionMessage}
          className="form-notification"
        />
      )}

      <OrderFormFields
        form={form}
        attempted={attempted}
        completionBlocked={completionBlocked}
        completionMessage={completionMessage ?? ''}
        onChange={setField}
      />
    </Modal>
  )
}
