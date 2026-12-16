import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type ServiceOrder,
  type ServiceOrderPriority,
  type ServiceOrderStatus,
} from '../types'

const PRIORITY_ORDER: Record<ServiceOrderPriority, number> = {
  Baixa: 0,
  Média: 1,
  Alta: 2,
  Urgente: 3,
}

const STATUS_ORDER: Record<ServiceOrderStatus, number> = {
  Aberta: 0,
  'Em andamento': 1,
  'Aguardando peças': 2,
  Concluída: 3,
  Cancelada: 4,
}

export const ALL_STATUSES = 'Todos os status'
export const ALL_PRIORITIES = 'Todas as prioridades'

export type StatusFilter = typeof ALL_STATUSES | ServiceOrderStatus
export type PriorityFilter = typeof ALL_PRIORITIES | ServiceOrderPriority

export const STATUS_FILTER_ITEMS: StatusFilter[] = [ALL_STATUSES, ...STATUS_OPTIONS]
export const PRIORITY_FILTER_ITEMS: PriorityFilter[] = [ALL_PRIORITIES, ...PRIORITY_OPTIONS]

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

export interface OrderFilters {
  query: string
  statusFilter: StatusFilter
  priorityFilter: PriorityFilter
}

export interface OrderStats {
  total: number
  open: number
  inProgress: number
  done: number
}

export function filterOrders(orders: ServiceOrder[], filters: OrderFilters): ServiceOrder[] {
  const term = filters.query.trim().toLowerCase()

  return orders.filter((order) => {
    if (filters.statusFilter !== ALL_STATUSES && order.status !== filters.statusFilter) return false
    if (filters.priorityFilter !== ALL_PRIORITIES && order.prioridade !== filters.priorityFilter) {
      return false
    }
    if (!term) return true

    return [order.numeroOS, order.cliente, order.vendor, order.descricao, order.responsavel]
      .join(' ')
      .toLowerCase()
      .includes(term)
  })
}

export function sortOrders(orders: ServiceOrder[], sort: SortState): ServiceOrder[] {
  if (sort.direction === 'NONE') return orders

  const factor = sort.direction === 'ASC' ? 1 : -1

  return [...orders].sort((a, b) => {
    let comparison = 0

    switch (sort.key) {
      case 'valor':
        comparison = Number(a.valor || 0) - Number(b.valor || 0)
        break
      case 'prioridade':
        comparison = PRIORITY_ORDER[a.prioridade] - PRIORITY_ORDER[b.prioridade]
        break
      case 'status':
        comparison = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
        break
      default:
        comparison = String(a[sort.key]).localeCompare(String(b[sort.key]), 'pt-BR', {
          numeric: true,
        })
    }

    return comparison * factor
  })
}

export function nextSortState(previous: SortState, key: SortKey): SortState {
  if (previous.key !== key) return { key, direction: 'ASC' }
  if (previous.direction === 'ASC') return { key, direction: 'DESC' }
  if (previous.direction === 'DESC') return { key, direction: 'NONE' }
  return { key, direction: 'ASC' }
}

export function computeOrderStats(orders: ServiceOrder[]): OrderStats {
  const done = orders.filter((order) => order.status === 'Concluída').length
  const canceled = orders.filter((order) => order.status === 'Cancelada').length

  return {
    total: orders.length,
    open: orders.length - done - canceled,
    inProgress: orders.filter((order) => order.status === 'Em andamento').length,
    done,
  }
}

export function hasActiveFilters(filters: OrderFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.statusFilter !== ALL_STATUSES ||
    filters.priorityFilter !== ALL_PRIORITIES
  )
}
