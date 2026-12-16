import { Column, Grid, Tag, Tile } from '@carbon/react'
import { WarningFilled } from '@carbon/icons-react'
import type { ServiceOrder } from '../../types'
import { formatCurrency, formatDate, isOverdue } from '../../format'
import { PRIORITY_TAG, STATUS_TAG } from '../../orderTags'

interface OrderDetailSummaryProps {
  order: ServiceOrder
}

export function OrderDetailSummary({ order }: OrderDetailSummaryProps) {
  const overdue = isOverdue(order)
  const formattedValue = formatCurrency(order.valor)

  return (
    <Grid className="detail-summary-grid">
      <Column sm={2} md={4} lg={4}>
        <Tile className="detail-tile">
          <span className="detail-tile__label">Status atual</span>
          <div className="detail-tile__body">
            <Tag type={STATUS_TAG[order.status]} size="md">
              {order.status}
            </Tag>
          </div>
        </Tile>
      </Column>
      <Column sm={2} md={4} lg={4}>
        <Tile className="detail-tile">
          <span className="detail-tile__label">Prioridade</span>
          <div className="detail-tile__body">
            <Tag type={PRIORITY_TAG[order.prioridade]} size="md">
              {order.prioridade}
            </Tag>
          </div>
        </Tile>
      </Column>
      <Column sm={2} md={4} lg={4}>
        <Tile className="detail-tile">
          <span className="detail-tile__label">Previsão de conclusão</span>
          <div className="detail-tile__body">
            {order.dataPrevista ? (
              <>
                <span
                  className={
                    overdue ? 'detail-tile__value detail-tile__value--error' : 'detail-tile__value'
                  }
                >
                  {formatDate(order.dataPrevista)}
                </span>
                {overdue && (
                  <span className="deadline-late detail-tile__flag">
                    <WarningFilled size={16} aria-hidden="true" />
                    Em atraso
                  </span>
                )}
              </>
            ) : (
              <span className="detail-tile__empty">Não informada</span>
            )}
          </div>
        </Tile>
      </Column>
      <Column sm={2} md={4} lg={4}>
        <Tile className="detail-tile">
          <span className="detail-tile__label">Valor estimado</span>
          <div className="detail-tile__body">
            {formattedValue === '—' ? (
              <span className="detail-tile__empty">Não informado</span>
            ) : (
              <span className="detail-tile__value">{formattedValue}</span>
            )}
          </div>
        </Tile>
      </Column>
    </Grid>
  )
}
