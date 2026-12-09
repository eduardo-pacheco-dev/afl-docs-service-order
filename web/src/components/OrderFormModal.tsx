import { useEffect, useState } from 'react'
import { InlineNotification, Modal, Select, TextArea, TextInput } from '@carbon/react'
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

export function OrderFormModal({ open, order, saving, onClose, onSubmit }: OrderFormModalProps) {
  const [form, setForm] = useState<ServiceOrderInput>(emptyForm)
  const [attempted, setAttempted] = useState(false)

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

  function setField<K extends keyof ServiceOrderInput>(
    key: K,
    value: ServiceOrderInput[K],
  ): void {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  const missingRequired =
    !form.cliente.trim() || !form.vendor.trim() || !form.descricao.trim()

  function handleSubmit(): void {
    setAttempted(true)
    if (missingRequired || saving) return
    onSubmit(form)
  }

  return (
    <Modal
      open={open}
      size="lg"
      modalLabel="Ordens de serviço"
      modalHeading={order ? `Editar ${order.numeroOS}` : 'Nova ordem de serviço'}
      primaryButtonText={saving ? 'Salvando...' : 'Salvar'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={saving}
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      {attempted && missingRequired && (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title="Campos obrigatórios"
          subtitle="Preencha cliente, vendor e descrição do serviço."
          className="form-notification"
        />
      )}

      <div className="form-grid">
        <TextInput
          id="order-cliente"
          labelText="Cliente *"
          placeholder="Nome do cliente"
          value={form.cliente}
          invalid={attempted && !form.cliente.trim()}
          invalidText="Informe o cliente."
          onChange={(event) => setField('cliente', event.target.value)}
        />
        <TextInput
          id="order-vendor"
          labelText="Vendor *"
          placeholder="Nome do vendor"
          value={form.vendor}
          invalid={attempted && !form.vendor.trim()}
          invalidText="Informe o vendor."
          onChange={(event) => setField('vendor', event.target.value)}
        />
        <div className="form-section span-2">
          <h3>Identificadores</h3>
          <p>Opcionais. Use os códigos do contrato, OCs e OSs relacionadas.</p>
        </div>
        <TextInput
          id="order-afl-code"
          labelText="AFL Code"
          placeholder="Ex.: AFL-1024"
          value={form.aflCode}
          onChange={(event) => setField('aflCode', event.target.value)}
        />
        <TextInput
          id="order-oc"
          labelText="OC"
          placeholder="Ex.: OC-88421"
          value={form.oc}
          onChange={(event) => setField('oc', event.target.value)}
        />
        <TextInput
          id="order-os"
          labelText="OS"
          placeholder="Ex.: OS-CLI-5521"
          value={form.os}
          onChange={(event) => setField('os', event.target.value)}
        />
        <TextInput
          id="order-os-fam-entrega"
          labelText="OS FAM Entrega"
          placeholder="Ex.: FAM-E-7781"
          value={form.osFamEntrega}
          onChange={(event) => setField('osFamEntrega', event.target.value)}
        />
        <TextInput
          id="order-os-fam-instalacao"
          labelText="OS FAM Instalação"
          placeholder="Ex.: FAM-I-4120"
          value={form.osFamInstalacao}
          onChange={(event) => setField('osFamInstalacao', event.target.value)}
        />
        <TextInput
          id="order-site-id"
          labelText="Site ID"
          placeholder="Ex.: SITE-SP-014"
          value={form.siteId}
          onChange={(event) => setField('siteId', event.target.value)}
        />
        <TextInput
          id="order-end-id"
          labelText="End ID"
          placeholder="Ex.: END-2201"
          value={form.endId}
          onChange={(event) => setField('endId', event.target.value)}
        />
        <TextInput
          id="order-responsavel"
          labelText="Responsável técnico"
          placeholder="Quem executa o serviço"
          value={form.responsavel}
          onChange={(event) => setField('responsavel', event.target.value)}
        />
        <TextInput
          id="order-valor"
          labelText="Valor estimado (R$)"
          placeholder="0,00"
          inputMode="decimal"
          value={form.valor}
          onChange={(event) => setField('valor', event.target.value)}
        />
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
        <TextInput
          id="order-data-abertura"
          type="date"
          labelText="Data de abertura"
          value={form.dataAbertura}
          onChange={(event) => setField('dataAbertura', event.target.value)}
        />
        <TextInput
          id="order-data-prevista"
          type="date"
          labelText="Previsão de conclusão"
          value={form.dataPrevista}
          onChange={(event) => setField('dataPrevista', event.target.value)}
        />
        <TextInput
          id="order-data-conclusao"
          type="date"
          labelText="Data de conclusão"
          value={form.dataConclusao}
          onChange={(event) => setField('dataConclusao', event.target.value)}
        />
        <div className="span-2">
          <TextArea
            id="order-descricao"
            labelText="Descrição do serviço *"
            placeholder="O que deve ser feito?"
            rows={3}
            value={form.descricao}
            invalid={attempted && !form.descricao.trim()}
            invalidText="Descreva o serviço."
            onChange={(event) => setField('descricao', event.target.value)}
          />
        </div>
        <div className="span-2">
          <TextArea
            id="order-observacoes"
            labelText="Observações"
            placeholder="Informações adicionais, combinados com o cliente..."
            rows={2}
            value={form.observacoes}
            onChange={(event) => setField('observacoes', event.target.value)}
          />
        </div>
      </div>
    </Modal>
  )
}
