import {
  DataTableSkeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react'
import type { ServiceOrder } from '../../types'
import type { SortKey, SortState } from '../../lib/orderList'
import { ORDER_COLUMNS, TABLE_SKELETON_HEADERS } from './orderColumns'
import { OrdersEmptyState } from './OrdersEmptyState'
import { OrderTableRow } from './OrderTableRow'
import { SortableHeader } from './SortableHeader'

interface OrdersTableProps {
  orders: ServiceOrder[]
  totalCount: number
  loading: boolean
  sort: SortState
  onSort: (key: SortKey) => void
  onCreate: () => void
  onView: (order: ServiceOrder) => void
  onEdit: (order: ServiceOrder) => void
  onDelete: (order: ServiceOrder) => void
  onClearFilters: () => void
}

function tableDescription(orders: ServiceOrder[], totalCount: number, loading: boolean): string {
  if (loading && totalCount === 0) return 'Carregando ordens de serviço...'
  if (totalCount === 0) return 'Nenhuma ordem cadastrada'
  return `${orders.length} de ${totalCount} ${totalCount === 1 ? 'ordem exibida' : 'ordens exibidas'}`
}

export function OrdersTable({
  orders,
  totalCount,
  loading,
  sort,
  onSort,
  onCreate,
  onView,
  onEdit,
  onDelete,
  onClearFilters,
}: OrdersTableProps) {
  if (loading && orders.length === 0) {
    return (
      <DataTableSkeleton
        className="orders-table"
        columnCount={TABLE_SKELETON_HEADERS.length}
        headers={TABLE_SKELETON_HEADERS}
        rowCount={4}
        showHeader
        showToolbar={false}
        size="md"
        aria-label="Carregando ordens de serviço"
      />
    )
  }

  const hasOrders = totalCount > 0

  return (
    <TableContainer
      className="orders-table"
      title="Ordens cadastradas"
      description={tableDescription(orders, totalCount, loading)}
    >
      <Table size="md" isSortable useZebraStyles aria-label="Ordens de serviço">
        <TableHead>
          <TableRow>
            {ORDER_COLUMNS.map((column) => (
              <SortableHeader
                key={column.key}
                sortKey={column.key}
                sort={sort}
                onSort={onSort}
                className={column.className}
              >
                {column.label}
              </SortableHeader>
            ))}
            <TableHeader className="actions-header">Ações</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={ORDER_COLUMNS.length + 1}>
                <OrdersEmptyState
                  hasOrders={hasOrders}
                  onCreate={onCreate}
                  onClearFilters={onClearFilters}
                />
              </TableCell>
            </TableRow>
          ) : (
            orders.map((order) => (
              <OrderTableRow
                key={order.id}
                order={order}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
