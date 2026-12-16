import {
  StructuredListBody,
  StructuredListCell,
  StructuredListHead,
  StructuredListRow,
  StructuredListWrapper,
} from '@carbon/react'
import type { ServiceOrder } from '../../types'
import { formatDate } from '../../format'
import { DeadlineValue } from './OrderDetailValues'

interface OrderDeadlinesSectionProps {
  order: ServiceOrder
}

export function OrderDeadlinesSection({ order }: OrderDeadlinesSectionProps) {
  return (
    <section aria-labelledby="detail-deadlines-heading" className="detail-section">
      <h2 id="detail-deadlines-heading" className="detail-section__title">
        Prazos
      </h2>
      <StructuredListWrapper aria-label="Prazos da ordem" className="detail-list">
        <StructuredListHead>
          <StructuredListRow head>
            <StructuredListCell head>Etapa</StructuredListCell>
            <StructuredListCell head>Data</StructuredListCell>
          </StructuredListRow>
        </StructuredListHead>
        <StructuredListBody>
          <StructuredListRow>
            <StructuredListCell>Abertura</StructuredListCell>
            <StructuredListCell>
              {order.dataAbertura ? formatDate(order.dataAbertura) : '—'}
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Previsão de conclusão</StructuredListCell>
            <StructuredListCell>
              <DeadlineValue order={order} />
            </StructuredListCell>
          </StructuredListRow>
          <StructuredListRow>
            <StructuredListCell>Data de conclusão</StructuredListCell>
            <StructuredListCell>
              {order.dataConclusao ? (
                formatDate(order.dataConclusao)
              ) : (
                <span className="detail-empty">
                  {order.status === 'Concluída' ? '—' : 'Não concluída'}
                </span>
              )}
            </StructuredListCell>
          </StructuredListRow>
        </StructuredListBody>
      </StructuredListWrapper>
    </section>
  )
}
