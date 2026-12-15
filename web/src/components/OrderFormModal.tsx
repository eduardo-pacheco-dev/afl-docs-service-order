import { useEffect, useState } from 'react'
import { Column, Grid, InlineNotification, Modal, Select, TextArea, TextInput } from '@carbon/react'
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type ServiceOrder,
  type ServiceOrderInput,
} from '../types'
import { todayIso } from '../format'

interface OrderFormModalProps {
  open: boolean
  order: ServiceOrder | null
  saving: boolean
  onClose: () => void
  onSubmit: (input: ServiceOrderInput) => void
}

function emptyForm(): ServiceOrderInput {
  return {
    numeroOS: '',
    aflCode: '',
    oc: '',
    os: '',
    osFamEntrega: '',
    osFamInstalacao: '',
    siteId: '',
    endId: '',
    cliente: '',
    vendor: '',
    descricao: '',
    status: 'Aberta',
    prioridade: 'Média',
    responsavel: '',
    dataAbertura: todayIso(),
    dataPrevista: '',
    dataConclusao: '',
    valor: '',
    observacoes: '',
  }
}

function FormSection({
  title,
  helper,
  first = false,
}: {
  title: string
  helper: string
  first?: boolean
}) {
  return (
    <div className={first ? 'form-section form-section--first' : 'form-section'}>
      <h3 className="form-section__title">{title}</h3>
      <p className="form-section__helper">{helper}</p>
    </div>
  )
}

export function OrderFormModal({ open, order, saving, onClose, onSubmit }: OrderFormModalProps) {
  const [form, setForm] = useState<ServiceOrderInput>(emptyForm)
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

    if (order) {
      setForm({
        numeroOS: order.numeroOS,
        aflCode: order.aflCode ?? '',
        oc: order.oc ?? '',
        os: order.os ?? '',
        osFamEntrega: order.osFamEntrega ?? '',
        osFamInstalacao: order.osFamInstalacao ?? '',
        siteId: order.siteId ?? '',
        endId: order.endId ?? '',
        cliente: order.cliente,
        vendor: order.vendor,
        descricao: order.descricao,
        status: order.status,
        prioridade: order.prioridade,
        responsavel: order.responsavel,
        dataAbertura: order.dataAbertura,
        dataPrevista: order.dataPrevista,
        dataConclusao: order.dataConclusao,
        valor: order.valor,
        observacoes: order.observacoes,
      })
    } else {
      setForm({ ...emptyForm(), dataAbertura: todayIso() })
    }
  }, [open, order])

  function setField<K extends keyof ServiceOrderInput>(key: K, value: ServiceOrderInput[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  const missingRequired = !form.cliente.trim() || !form.vendor.trim() || !form.descricao.trim()

  function handleSubmit(): void {
    setAttempted(true)
    if (saving) return

    if (!form.cliente.trim()) {
      document.getElementById('order-cliente')?.focus()
      return
    }
    if (!form.vendor.trim()) {
      document.getElementById('order-vendor')?.focus()
      return
    }
    if (!form.descricao.trim()) {
      document.getElementById('order-descricao')?.focus()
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
      {attempted && missingRequired && (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Preencha os campos obrigatórios"
          subtitle="Informe cliente, vendor e descrição do serviço antes de salvar."
          className="form-notification"
        />
      )}

      <Grid className="order-form-grid">
        <Column sm={4} md={8} lg={16}>
          <FormSection
            first
            title="Informações principais"
            helper="Dados usados para acompanhar o andamento da ordem de serviço."
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-cliente"
            labelText="Cliente (obrigatório)"
            value={form.cliente}
            required
            invalid={attempted && !form.cliente.trim()}
            invalidText="Informe o cliente."
            onChange={(event) => setField('cliente', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-vendor"
            labelText="Vendor (obrigatório)"
            value={form.vendor}
            required
            invalid={attempted && !form.vendor.trim()}
            invalidText="Informe o vendor."
            onChange={(event) => setField('vendor', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <Select
            id="order-status"
            labelText="Status"
            value={form.status}
            onChange={(event) =>
              setField('status', event.target.value as ServiceOrderInput['status'])
            }
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </Column>
        <Column sm={4} md={4} lg={8}>
          <Select
            id="order-prioridade"
            labelText="Prioridade"
            value={form.prioridade}
            onChange={(event) =>
              setField('prioridade', event.target.value as ServiceOrderInput['prioridade'])
            }
          >
            {PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </Select>
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-responsavel"
            labelText="Responsável técnico"
            value={form.responsavel}
            onChange={(event) => setField('responsavel', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-valor"
            labelText="Valor estimado (R$)"
            placeholder="0,00"
            inputMode="decimal"
            value={form.valor}
            onChange={(event) => setField('valor', event.target.value)}
          />
        </Column>
        <Column sm={4} md={8} lg={16}>
          <TextArea
            id="order-descricao"
            labelText="Descrição do serviço (obrigatório)"
            rows={3}
            value={form.descricao}
            required
            invalid={attempted && !form.descricao.trim()}
            invalidText="Descreva o serviço."
            onChange={(event) => setField('descricao', event.target.value)}
          />
        </Column>
        <Column sm={4} md={8} lg={16}>
          <TextArea
            id="order-observacoes"
            labelText="Observações"
            placeholder="Informações adicionais, combinados com o cliente..."
            rows={2}
            value={form.observacoes}
            onChange={(event) => setField('observacoes', event.target.value)}
          />
        </Column>

        <Column sm={4} md={8} lg={16}>
          <FormSection
            title="Identificadores"
            helper="Opcionais. Use os códigos do contrato, OCs e OSs relacionadas."
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-afl-code"
            labelText="AFL Code"
            placeholder="Ex.: AFL-1024"
            value={form.aflCode}
            onChange={(event) => setField('aflCode', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-oc"
            labelText="OC"
            placeholder="Ex.: OC-88421"
            value={form.oc}
            onChange={(event) => setField('oc', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-os"
            labelText="OS"
            placeholder="Ex.: OS-CLI-5521"
            value={form.os}
            onChange={(event) => setField('os', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-os-fam-entrega"
            labelText="OS FAM entrega"
            placeholder="Ex.: FAM-E-7781"
            value={form.osFamEntrega}
            onChange={(event) => setField('osFamEntrega', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-os-fam-instalacao"
            labelText="OS FAM instalação"
            placeholder="Ex.: FAM-I-4120"
            value={form.osFamInstalacao}
            onChange={(event) => setField('osFamInstalacao', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-site-id"
            labelText="Site ID"
            placeholder="Ex.: SITE-SP-014"
            value={form.siteId}
            onChange={(event) => setField('siteId', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-end-id"
            labelText="End ID"
            placeholder="Ex.: END-2201"
            value={form.endId}
            onChange={(event) => setField('endId', event.target.value)}
          />
        </Column>

        <Column sm={4} md={8} lg={16}>
          <FormSection
            title="Prazos"
            helper="Acompanhe a abertura, a previsão e a conclusão do serviço."
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-data-abertura"
            type="date"
            labelText="Data de abertura"
            value={form.dataAbertura}
            onChange={(event) => setField('dataAbertura', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-data-prevista"
            type="date"
            labelText="Previsão de conclusão"
            value={form.dataPrevista}
            onChange={(event) => setField('dataPrevista', event.target.value)}
          />
        </Column>
        <Column sm={4} md={4} lg={8}>
          <TextInput
            id="order-data-conclusao"
            type="date"
            labelText="Data de conclusão"
            value={form.dataConclusao}
            onChange={(event) => setField('dataConclusao', event.target.value)}
          />
        </Column>
      </Grid>
    </Modal>
  )
}
