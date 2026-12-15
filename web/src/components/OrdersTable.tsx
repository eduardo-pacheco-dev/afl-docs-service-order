import {
  Button,
  DataTableSkeleton,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react'
import {
  Add,
  DocumentBlank,
  Edit,
  FilterReset,
  SearchLocate,
  TrashCan,
  View,
  WarningFilled,
} from '@carbon/icons-react'
import type { ServiceOrder } from '../types'
import { formatCurrency, formatDate, isOverdue } from '../format'
import { PRIORITY_TAG, STATUS_TAG } from '../orderTags'

export type SortKey =
  | 'numeroOS'
  | 'aflCode'
  | 'oc'
  | 'os'
  | 'cliente'
  | 'vendor'
  | 'status'
  | 'prioridade'
  | 'dataAbertura'
  | 'dataPrevista'
  | 'siteId'
  | 'endId'
  | 'valor'

export type SortDirection = 'ASC' | 'DESC' | 'NONE'

export interface SortState {
  key: SortKey
  direction: SortDirection
}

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

const COLUMNS: Array<{ key: SortKey; label: string; className?: string }> = [
  { key: 'numeroOS', label: 'Nº OS' },
  { key: 'aflCode', label: 'AFL Code' },
  { key: 'oc', label: 'OC' },
  { key: 'os', label: 'OS' },
  { key: 'cliente', label: 'Cliente', className: 'col-cliente' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'status', label: 'Status' },
  { key: 'prioridade', label: 'Prioridade' },
  { key: 'dataAbertura', label: 'Abertura' },
  { key: 'dataPrevista', label: 'Previsão' },
  { key: 'siteId', label: 'Site ID' },
  { key: 'endId', label: 'End ID' },
  { key: 'valor', label: 'Valor' },
]

const SKELETON_HEADERS = [...COLUMNS, { key: 'acoes', label: 'Ações' }].map(({ key, label }) => ({
  key,
  header: label,
}))

function SortableHeader({
  sortKey,
  sort,
  onSort,
  className,
  children,
}: {
  sortKey: SortKey
  sort: SortState
  onSort: (key: SortKey) => void
  className?: string
  children: string
}) {
  const active = sort.key === sortKey && sort.direction !== 'NONE'

  return (
    <TableHeader
      className={className}
      isSortable
      isSortHeader={active}
      sortDirection={active ? sort.direction : 'NONE'}
      onClick={() => onSort(sortKey)}
      translateWithId={(_messageId, args) => {
        const header = String(args?.header ?? '')
        if (args?.isSortHeader) {
          if (args.sortDirection === 'ASC') {
            return `Ordenar por ${header} em ordem decrescente`
          }
          if (args.sortDirection === 'DESC') {
            return `Remover a ordenação de ${header}`
          }
        }
        return `Ordenar por ${header} em ordem crescente`
      }}
    >
      {children}
    </TableHeader>
  )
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
        columnCount={SKELETON_HEADERS.length}
        headers={SKELETON_HEADERS}
        rowCount={4}
        showHeader
        showToolbar={false}
        size="md"
        aria-label="Carregando ordens de serviço"
      />
    )
  }

  const hasOrders = totalCount > 0
  const description =
    loading && totalCount === 0
      ? 'Carregando ordens de serviço...'
      : hasOrders
        ? `${orders.length} de ${totalCount} ${totalCount === 1 ? 'ordem exibida' : 'ordens exibidas'}`
        : 'Nenhuma ordem cadastrada'

  return (
    <TableContainer className="orders-table" title="Ordens cadastradas" description={description}>
      <Table size="md" isSortable useZebraStyles aria-label="Ordens de serviço">
        <TableHead>
          <TableRow>
            {COLUMNS.map((column) => (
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
              <TableCell colSpan={COLUMNS.length + 1}>
                <div className="empty-state">
                  {hasOrders ? (
                    <SearchLocate size={32} className="empty-state__icon" aria-hidden="true" />
                  ) : (
                    <DocumentBlank size={32} className="empty-state__icon" aria-hidden="true" />
                  )}
                  <p className="empty-state__title">
                    {hasOrders
                      ? 'Nenhuma ordem de serviço encontrada'
                      : 'Nenhuma ordem de serviço cadastrada'}
                  </p>
                  <p className="empty-state__text">
                    {hasOrders
                      ? 'Ajuste a busca ou os filtros para encontrar a ordem desejada.'
                      : 'Cadastre a primeira ordem para começar a acompanhar chamados, prazos e execução técnica.'}
                  </p>
                  {hasOrders ? (
                    <Button renderIcon={FilterReset} onClick={onClearFilters}>
                      Limpar filtros
                    </Button>
                  ) : (
                    <Button renderIcon={Add} onClick={onCreate}>
                      Nova ordem
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            orders.map((order) => {
              const overdue = isOverdue(order)
              return (
                <TableRow key={order.id}>
                  <TableCell>
                    <Link
                      href={`#/ordens/${encodeURIComponent(order.id)}`}
                      className="os-number os-link"
                      aria-label={`Ver detalhes da ordem ${order.numeroOS}`}
                    >
                      {order.numeroOS}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span className="cell-code">{order.aflCode || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <span className="cell-code">{order.oc || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <span className="cell-code">{order.os || '—'}</span>
                  </TableCell>
                  <TableCell className="col-cliente">
                    <span className="cell-strong">{order.cliente}</span>
                    {order.responsavel && (
                      <span className="cell-muted cell-block">{order.responsavel}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="cell-block">{order.vendor}</span>
                    <span className="cell-muted cell-truncate" title={order.descricao}>
                      {order.descricao}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Tag type={STATUS_TAG[order.status]} size="sm">
                      {order.status}
                    </Tag>
                  </TableCell>
                  <TableCell>
                    <Tag type={PRIORITY_TAG[order.prioridade]} size="sm">
                      {order.prioridade}
                    </Tag>
                  </TableCell>
                  <TableCell>{formatDate(order.dataAbertura)}</TableCell>
                  <TableCell>
                    {overdue ? (
                      <span className="deadline-late" title="Previsão em atraso">
                        <WarningFilled size={16} aria-hidden="true" />
                        <span className="cds--visually-hidden">Em atraso: </span>
                        {formatDate(order.dataPrevista)}
                      </span>
                    ) : (
                      formatDate(order.dataPrevista)
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="cell-code">{order.siteId || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <span className="cell-code">{order.endId || '—'}</span>
                  </TableCell>
                  <TableCell className="cell-value">{formatCurrency(order.valor)}</TableCell>
                  <TableCell>
                    <div className="row-actions">
                      <Button
                        kind="ghost"
                        size="sm"
                        hasIconOnly
                        renderIcon={View}
                        iconDescription={`Ver detalhes de ${order.numeroOS}`}
                        tooltipPosition="left"
                        onClick={() => onView(order)}
                      />
                      <Button
                        kind="ghost"
                        size="sm"
                        hasIconOnly
                        renderIcon={Edit}
                        iconDescription={`Editar ${order.numeroOS}`}
                        tooltipPosition="left"
                        onClick={() => onEdit(order)}
                      />
                      <Button
                        kind="ghost"
                        size="sm"
                        hasIconOnly
                        renderIcon={TrashCan}
                        iconDescription={`Excluir ${order.numeroOS}`}
                        tooltipPosition="left"
                        onClick={() => onDelete(order)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
