import { Column, Grid, Tile } from '@carbon/react'
import { CheckmarkOutline, DocumentBlank, FolderOpen, InProgress } from '@carbon/icons-react'
import type { OrderStats } from '../../lib/orderList'

interface OrdersMetricsProps {
  stats: OrderStats
}

export function OrdersMetrics({ stats }: OrdersMetricsProps) {
  return (
    <section aria-label="Resumo das ordens">
      <Grid className="metrics-grid">
        <Column sm={2} md={2} lg={4}>
          <Tile className="metric-tile">
            <span className="metric-tile__label">Total de ordens</span>
            <span className="metric-tile__value">{stats.total}</span>
            <DocumentBlank size={20} className="metric-tile__icon" aria-hidden="true" />
          </Tile>
        </Column>
        <Column sm={2} md={2} lg={4}>
          <Tile className="metric-tile">
            <span className="metric-tile__label">Em aberto</span>
            <span className="metric-tile__value">{stats.open}</span>
            <FolderOpen
              size={20}
              className="metric-tile__icon metric-tile__icon--info"
              aria-hidden="true"
            />
          </Tile>
        </Column>
        <Column sm={2} md={2} lg={4}>
          <Tile className="metric-tile">
            <span className="metric-tile__label">Em andamento</span>
            <span className="metric-tile__value">{stats.inProgress}</span>
            <InProgress
              size={20}
              className="metric-tile__icon metric-tile__icon--inverse"
              aria-hidden="true"
            />
          </Tile>
        </Column>
        <Column sm={2} md={2} lg={4}>
          <Tile className="metric-tile">
            <span className="metric-tile__label">Concluídas</span>
            <span className="metric-tile__value">{stats.done}</span>
            <CheckmarkOutline
              size={20}
              className="metric-tile__icon metric-tile__icon--success"
              aria-hidden="true"
            />
          </Tile>
        </Column>
      </Grid>
    </section>
  )
}
