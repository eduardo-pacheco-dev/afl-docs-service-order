export const STATUS_OPTIONS = [
  'Aberta',
  'Em andamento',
  'Aguardando peças',
  'Concluída',
  'Cancelada',
] as const

export type ServiceOrderStatus = (typeof STATUS_OPTIONS)[number]

export const PRIORITY_OPTIONS = ['Baixa', 'Média', 'Alta', 'Urgente'] as const

export type ServiceOrderPriority = (typeof PRIORITY_OPTIONS)[number]

export interface OrderAttachment {
  id: string
  nome: string
  tipo: string
  tamanho: number
  url: string
  criadoEm: string
}

export interface OrderAttachmentInput {
  nome: string
  tipo: string
  tamanho: number
  conteudoBase64: string
}

export interface ServiceOrder {
  id: string
  numeroOS: string
  aflCode: string
  oc: string
  os: string
  osFamEntrega: string
  osFamInstalacao: string
  siteId: string
  endId: string
  cliente: string
  vendor: string
  descricao: string
  status: ServiceOrderStatus
  prioridade: ServiceOrderPriority
  responsavel: string
  dataAbertura: string
  dataPrevista: string
  dataConclusao: string
  valor: string
  observacoes: string
  criadoEm: string
  atualizadoEm: string
  anexos: OrderAttachment[]
}

export type ServiceOrderInput = Omit<
  ServiceOrder,
  'id' | 'numeroOS' | 'criadoEm' | 'atualizadoEm' | 'anexos'
> & {
  numeroOS?: string
}

export interface OrdersApi {
  readonly mode: 'sheets' | 'local'
  list(): Promise<ServiceOrder[]>
  create(input: ServiceOrderInput): Promise<ServiceOrder>
  update(id: string, input: ServiceOrderInput): Promise<ServiceOrder>
  remove(id: string): Promise<void>
  uploadAttachment(orderId: string, input: OrderAttachmentInput): Promise<ServiceOrder>
  removeAttachment(orderId: string, attachmentId: string): Promise<ServiceOrder>
}
