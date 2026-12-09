import {
  Button,
  InlineLoading,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react'
import { Edit, TrashCan, WarningFilled } from '@carbon/icons-react'
import type { ServiceOrder, ServiceOrderPriority, ServiceOrderStatus } from '../types'
import { formatCurrency, formatDate, isOverdue } from '../format'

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

export interface SortState {
  key: SortKey
  direction: 'asc' | 'desc'
}

interface OrdersTableProps {
  orders: ServiceOrder[]
  totalCount: number
  loading: boolean
  sort: SortState
  onSort: (key: SortKey) => void
  onCreate: () => void
  onEdit: (order: ServiceOrder) => void
  onDelete: (order: ServiceOrder) => void
}

const STATUS_TAG: Record<ServiceOrderStatus, 'gray' | 'blue' | 'purple' | 'green' | 'cool-gray'> =
  {
    Aberta: 'cool-gray',
    'Em andamento': 'blue',
    'Aguardando peças': 'purple',
    Concluída: 'green',
    Cancelada: 'gray',
  }

const PRIORITY_TAG: Record<ServiceOrderPriority, 'gray' | 'cool-gray' | 'magenta' | 'red'> = {
  Baixa: 'gray',
  Média: 'cool-gray',
  Alta: 'magenta',
  Urgente: 'red',
}

function SortableHeader({
  sortKey,
  sort,
  onSort,
  children,
}: {
  sortKey: SortKey
  sort: SortState
  onSort: (key: SortKey) => void
  children: string
}) {
  const active = sort.key === sortKey
  return (
    <TableHeader
      isSortable
      isSortHeader={active}
      sortDirection={active ? (sort.direction === 'asc' ? 'ASC' : 'DESC') : 'NONE'}
      onClick={() => onSort(sortKey)}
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
  onEdit,
  onDelete,
}: OrdersTableProps) {
  return (
    <TableContainer
      className="orders-table"
      title="Ordens cadastradas"
      description={`${orders.length} de ${totalCount} ordem(ns) exibida(s)`}
    >
      {loading && orders.length === 0 ? (
        <div className="table-loading">
          <InlineLoading description="Carregando ordens de serviço..." />
        </div>
      ) : (
        <Table size="md" useZebraStyles aria-label="Ordens de serviço">
          <TableHead>
            <TableRow>
              <SortableHeader sortKey="numeroOS" sort={sort} onSort={onSort}>
                Nº OS
              </SortableHeader>
              <SortableHeader sortKey="aflCode" sort={sort} onSort={onSort}>
                AFL Code
              </SortableHeader>
              <SortableHeader sortKey="oc" sort={sort} onSort={onSort}>
                OC
              </SortableHeader>
              <SortableHeader sortKey="os" sort={sort} onSort={onSort}>
                OS
              </SortableHeader>
              <SortableHeader sortKey="cliente" sort={sort} onSort={onSort}>
                Cliente
              </SortableHeader>
              <SortableHeader sortKey="vendor" sort={sort} onSort={onSort}>
                Vendor
              </SortableHeader>
              <SortableHeader sortKey="status" sort={sort} onSort={onSort}>
                Status
              </SortableHeader>
              <SortableHeader sortKey="prioridade" sort={sort} onSort={onSort}>
                Prioridade
              </SortableHeader>
              <SortableHeader sortKey="dataAbertura" sort={sort} onSort={onSort}>
                Abertura
              </SortableHeader>
              <SortableHeader sortKey="dataPrevista" sort={sort} onSort={onSort}>
                Previsão
              </SortableHeader>
              <SortableHeader sortKey="siteId" sort={sort} onSort={onSort}>
                Site ID
              </SortableHeader>
              <SortableHeader sortKey="endId" sort={sort} onSort={onSort}>
                End ID
              </SortableHeader>
              <SortableHeader sortKey="valor" sort={sort} onSort={onSort}>
                Valor
              </SortableHeader>
              <TableHeader aria-label="Ações" className="actions-header">
                Ações
              </TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={14}>
                  <div className="empty-state">
                    <p className="empty-state__title">Nenhuma ordem de serviço encontrada</p>
                    <p className="empty-state__text">
                      Ajuste os filtros ou cadastre a primeira ordem.
                    </p>
                    <Button size="sm" onClick={onCreate}>
                      Nova ordem de serviço
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => {
                const overdue = isOverdue(order)
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <span className="os-number">{order.numeroOS}</span>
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
                    <TableCell>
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
                        <span className="deadline-late">
                          <WarningFilled size={14} aria-hidden /> {formatDate(order.dataPrevista)}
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
                          renderIcon={Edit}
                          iconDescription="Editar"
                          tooltipPosition="left"
                          onClick={() => onEdit(order)}
                        />
                        <Button
                          kind="ghost"
                          size="sm"
                          hasIconOnly
                          renderIcon={TrashCan}
                          iconDescription="Excluir"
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
      )}
    </TableContainer>
  )
}
