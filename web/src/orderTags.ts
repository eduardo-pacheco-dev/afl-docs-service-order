import type { ServiceOrderPriority, ServiceOrderStatus } from './types'

export const STATUS_TAG: Record<
  ServiceOrderStatus,
  'gray' | 'blue' | 'purple' | 'green' | 'cool-gray'
> = {
  Aberta: 'cool-gray',
  'Em andamento': 'blue',
  'Aguardando peças': 'purple',
  Concluída: 'green',
  Cancelada: 'gray',
}

export const PRIORITY_TAG: Record<ServiceOrderPriority, 'gray' | 'cool-gray' | 'magenta' | 'red'> =
  {
    Baixa: 'gray',
    Média: 'cool-gray',
    Alta: 'magenta',
    Urgente: 'red',
  }
