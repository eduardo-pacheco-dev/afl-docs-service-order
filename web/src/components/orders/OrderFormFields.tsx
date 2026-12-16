import { Column, Grid, Select, TextArea, TextInput } from '@carbon/react'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, type ServiceOrderInput } from '../../types'

interface OrderFormFieldsProps {
  form: ServiceOrderInput
  attempted: boolean
  completionBlocked: boolean
  completionMessage: string
  onChange: <K extends keyof ServiceOrderInput>(key: K, value: ServiceOrderInput[K]) => void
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

export function OrderFormFields({
  form,
  attempted,
  completionBlocked,
  completionMessage,
  onChange,
}: OrderFormFieldsProps) {
  return (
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
          onChange={(event) => onChange('cliente', event.target.value)}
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
          onChange={(event) => onChange('vendor', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <Select
          id="order-status"
          labelText="Status"
          value={form.status}
          invalid={attempted && completionBlocked}
          invalidText={completionMessage}
          onChange={(event) =>
            onChange('status', event.target.value as ServiceOrderInput['status'])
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
            onChange('prioridade', event.target.value as ServiceOrderInput['prioridade'])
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
          onChange={(event) => onChange('responsavel', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-valor"
          labelText="Valor estimado (R$)"
          placeholder="0,00"
          inputMode="decimal"
          value={form.valor}
          onChange={(event) => onChange('valor', event.target.value)}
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
          onChange={(event) => onChange('descricao', event.target.value)}
        />
      </Column>
      <Column sm={4} md={8} lg={16}>
        <TextArea
          id="order-observacoes"
          labelText="Observações"
          placeholder="Informações adicionais, combinados com o cliente..."
          rows={2}
          value={form.observacoes}
          onChange={(event) => onChange('observacoes', event.target.value)}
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
          onChange={(event) => onChange('aflCode', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-oc"
          labelText="OC"
          placeholder="Ex.: OC-88421"
          value={form.oc}
          onChange={(event) => onChange('oc', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-os"
          labelText="OS"
          placeholder="Ex.: OS-CLI-5521"
          value={form.os}
          onChange={(event) => onChange('os', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-os-fam-entrega"
          labelText="OS FAM entrega"
          placeholder="Ex.: FAM-E-7781"
          value={form.osFamEntrega}
          onChange={(event) => onChange('osFamEntrega', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-os-fam-instalacao"
          labelText="OS FAM instalação"
          placeholder="Ex.: FAM-I-4120"
          value={form.osFamInstalacao}
          onChange={(event) => onChange('osFamInstalacao', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-site-id"
          labelText="Site ID"
          placeholder="Ex.: SITE-SP-014"
          value={form.siteId}
          onChange={(event) => onChange('siteId', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-end-id"
          labelText="End ID"
          placeholder="Ex.: END-2201"
          value={form.endId}
          onChange={(event) => onChange('endId', event.target.value)}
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
          onChange={(event) => onChange('dataAbertura', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-data-prevista"
          type="date"
          labelText="Previsão de conclusão"
          value={form.dataPrevista}
          onChange={(event) => onChange('dataPrevista', event.target.value)}
        />
      </Column>
      <Column sm={4} md={4} lg={8}>
        <TextInput
          id="order-data-conclusao"
          type="date"
          labelText="Data de conclusão"
          value={form.dataConclusao}
          onChange={(event) => onChange('dataConclusao', event.target.value)}
        />
      </Column>
    </Grid>
  )
}
