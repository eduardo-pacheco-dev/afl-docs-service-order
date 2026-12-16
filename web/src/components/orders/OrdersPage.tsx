import { useCallback, useMemo, useState } from 'react'
import { Column, Grid } from '@carbon/react'
import { Add, Renew } from '@carbon/icons-react'
import type { ServiceOrder } from '../../types'
import {
  ALL_PRIORITIES,
  ALL_STATUSES,
  computeOrderStats,
  filterOrders,
  hasActiveFilters,
  nextSortState,
  sortOrders,
  type OrderFilters,
  type PriorityFilter,
  type SortKey,
  type SortState,
  type StatusFilter,
} from '../../lib/orderList'
import { AppFeedback } from '../layout/AppFeedback'
import { AppPageHeader, type AppPageAction, type AppPageBreadcrumb } from '../layout/AppPageHeader'
import { OrdersMetrics } from './OrdersMetrics'
import { OrdersTable } from './OrdersTable'
import { OrdersToolbar } from './OrdersToolbar'

const LIST_BREADCRUMBS: AppPageBreadcrumb[] = [
  { label: 'Início', href: '#/ordens' },
  { label: 'Ordens de serviço', current: true },
]

interface OrdersPageProps {
  orders: ServiceOrder[]
  loading: boolean
  loadError: string | null
  localMode: boolean
  onRetry: () => void
  onDismissError: () => void
  onCreate: () => void
  onView: (order: ServiceOrder) => void
  onEdit: (order: ServiceOrder) => void
  onDelete: (order: ServiceOrder) => void
}

export function OrdersPage({
  orders,
  loading,
  loadError,
  localMode,
  onRetry,
  onDismissError,
  onCreate,
  onView,
  onEdit,
  onDelete,
}: OrdersPageProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(ALL_STATUSES)
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>(ALL_PRIORITIES)
  const [sort, setSort] = useState<SortState>({ key: 'dataAbertura', direction: 'DESC' })

  const filters = useMemo<OrderFilters>(
    () => ({ query, statusFilter, priorityFilter }),
    [query, statusFilter, priorityFilter],
  )
  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters])
  const sorted = useMemo(() => sortOrders(filtered, sort), [filtered, sort])
  const stats = useMemo(() => computeOrderStats(orders), [orders])
  const filtersActive = hasActiveFilters(filters)

  const clearFilters = useCallback(() => {
    setQuery('')
    setStatusFilter(ALL_STATUSES)
    setPriorityFilter(ALL_PRIORITIES)
  }, [])

  const handleSort = useCallback((key: SortKey) => {
    setSort((previous) => nextSortState(previous, key))
  }, [])

  const pageActions = useMemo<AppPageAction[]>(
    () => [
      {
        id: 'refresh',
        label: 'Atualizar',
        icon: Renew,
        kind: 'ghost',
        disabled: loading,
        overflowLabel: 'Atualizar ordens',
        onClick: onRetry,
      },
      {
        id: 'create',
        label: 'Nova ordem',
        icon: Add,
        kind: 'primary',
        onClick: onCreate,
      },
    ],
    [loading, onRetry, onCreate],
  )

  return (
    <>
      <AppPageHeader
        title="Ordens de serviço"
        subtitle="Acompanhe chamados, prazos e execução técnica em um só lugar."
        breadcrumbs={LIST_BREADCRUMBS}
        actions={pageActions}
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        <AppFeedback
          localMode={localMode}
          loadError={loadError}
          retrying={loading}
          onRetry={onRetry}
          onDismissError={onDismissError}
        />

        <OrdersMetrics stats={stats} />

        <Grid>
          <Column sm={4} md={8} lg={16}>
            <OrdersToolbar
              query={query}
              statusFilter={statusFilter}
              priorityFilter={priorityFilter}
              filtersActive={filtersActive}
              onQueryChange={setQuery}
              onStatusChange={setStatusFilter}
              onPriorityChange={setPriorityFilter}
              onClear={clearFilters}
            />

            <OrdersTable
              orders={sorted}
              totalCount={orders.length}
              loading={loading}
              sort={sort}
              onSort={handleSort}
              onCreate={onCreate}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onClearFilters={clearFilters}
            />
          </Column>
        </Grid>
      </main>
    </>
  )
}
