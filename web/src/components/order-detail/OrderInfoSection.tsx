import {
  StructuredListBody,
  StructuredListCell,
  StructuredListHead,
  StructuredListRow,
  StructuredListWrapper,
} from '@carbon/react'
import type { ServiceOrder } from '../../types'
import { formatDateTime } from '../../format'
import { DetailLongText, DetailText } from './OrderDetailValues'

interface OrderInfoSectionProps {
  order: ServiceOrder
}

export function OrderInfoSection({ order }: OrderInfoSectionProps) {
  return (
    <section aria-labelledby="detail-info-heading" className="detail-section">
      <h2 id="detail-info-heading" className="detail-section__title">
        Informações do serviço
      </h2>
      <StructuredListWrapper aria-label="Informações do serviço" className="detail-list">
        <StructuredListHead>
          <StructuredListRow head>
            <StructuredListCell head>Campo</StructuredListCell>
            <StructuredListCell head>Detalhe</StructuredListCell>
          </StructuredListRow>
        </StructuredListHead>
        <StructuredListBody>
          <StructuredListRow>
            <StructuredListCell>Cliente</StructuredListCell>
            <StructuredListCell>
              <DetailText value={order.cliente} />
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Vendor</StructuredListCell>
            <StructuredListCell>
              <DetailText value={order.vendor} />
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Descrição do serviço</StructuredListCell>
            <StructuredListCell>
              <DetailLongText value={order.descricao} />
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Observações</StructuredListCell>
            <StructuredListCell>
              <DetailLongText value={order.observacoes} fallback="Nenhuma observação registrada." />
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Responsável técnico</StructuredListCell>
            <StructuredListCell>
              <DetailText value={order.responsavel} fallback="Não atribuído" />
            </StructuredListCell>
          </StructuredListRow>
        </StructuredListBody>
      </StructuredListWrapper>

      <p className="detail-meta">
        {order.criadoEm && (
          <>
            Criada em <span className="detail-meta__value">{formatDateTime(order.criadoEm)}</span>
          </>
        )}
        {order.criadoEm && order.atualizadoEm && <span aria-hidden="true"> · </span>}
        {order.atualizadoEm && (
          <>
            Última atualização em{' '}
            <span className="detail-meta__value">{formatDateTime(order.atualizadoEm)}</span>
          </>
        )}
      </p>
    </section>
  )
}
