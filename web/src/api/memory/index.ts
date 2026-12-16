import type {
  OrderAttachmentInput,
  OrderCommentInput,
  OrdersApi,
  ServiceOrder,
  ServiceOrderInput,
} from '../../types'
import { seedOrders, todayIso } from './seed'

/**
 * Modo de desenvolvimento: dados de exemplo apenas em memória.
 * Nenhum dado é gravado no navegador/celular.
 * Em produção o adaptador é o bridge.ts, que persiste na planilha.
 */

const LOCAL_USER_EMAIL = 'usuario.local@afl.com.br'

let orders: ServiceOrder[] = seedOrders()

function read(): ServiceOrder[] {
  return orders.slice()
}

function replace(next: ServiceOrder[]): void {
  orders = next
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(value), 220))
}

function nextNumeroOS(current: ServiceOrder[]): string {
  const year = new Date().getFullYear()
  let max = 0
  for (const order of current) {
    const match = /^OS-(\d{4})-(\d+)$/.exec(order.numeroOS)
    if (match && Number(match[1]) === year) {
      max = Math.max(max, Number(match[2]))
    }
  }
  return `OS-${year}-${String(max + 1).padStart(4, '0')}`
}

function toRecord(
  input: ServiceOrderInput,
  current: ServiceOrder[],
): Omit<ServiceOrder, 'id' | 'anexos' | 'comentarios'> {
  const now = new Date().toISOString()
  return {
    numeroOS: input.numeroOS?.trim() || nextNumeroOS(current),
    aflCode: input.aflCode.trim(),
    oc: input.oc.trim(),
    os: input.os.trim(),
    osFamEntrega: input.osFamEntrega.trim(),
    osFamInstalacao: input.osFamInstalacao.trim(),
    siteId: input.siteId.trim(),
    endId: input.endId.trim(),
    cliente: input.cliente.trim(),
    vendor: input.vendor.trim(),
    descricao: input.descricao.trim(),
    status: input.status,
    prioridade: input.prioridade,
    responsavel: input.responsavel.trim(),
    dataAbertura: input.dataAbertura || todayIso(),
    dataPrevista: input.dataPrevista,
    dataConclusao:
      input.status === 'Concluída' && !input.dataConclusao ? todayIso() : input.dataConclusao,
    valor: input.valor.trim(),
    observacoes: input.observacoes.trim(),
    criadoEm: now,
    atualizadoEm: now,
  }
}

export const memoryApi: OrdersApi = {
  mode: 'local',

  list() {
    return delay(read().sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))))
  },

  create(input: ServiceOrderInput) {
    const current = read()
    const order: ServiceOrder = {
      id: crypto.randomUUID(),
      ...toRecord(input, current),
      anexos: [],
      comentarios: [],
    }
    replace([order, ...current])
    return delay(order)
  },

  update(id: string, input: ServiceOrderInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === id)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    const updated: ServiceOrder = {
      ...existing,
      ...toRecord(input, current),
      id: existing.id,
      numeroOS: input.numeroOS?.trim() || existing.numeroOS,
      criadoEm: existing.criadoEm,
      atualizadoEm: new Date().toISOString(),
      anexos: existing.anexos ?? [],
      comentarios: existing.comentarios ?? [],
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  async remove(id: string) {
    replace(read().filter((order) => order.id !== id))
    await delay(undefined)
  },

  uploadAttachment(orderId: string, input: OrderAttachmentInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))
    if (!input.nome.trim() || !input.conteudoBase64) {
      return Promise.reject(new Error('Arquivo inválido.'))
    }

    const existing = current[index]
    const now = new Date().toISOString()
    const tipo = input.tipo || 'application/octet-stream'
    const updated: ServiceOrder = {
      ...existing,
      anexos: [
        ...(existing.anexos ?? []),
        {
          id: crypto.randomUUID(),
          nome: input.nome.trim(),
          tipo,
          tamanho: input.tamanho,
          url: `data:${tipo};base64,${input.conteudoBase64}`,
          criadoEm: now,
        },
      ],
      atualizadoEm: now,
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  removeAttachment(orderId: string, attachmentId: string) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    const attachments = existing.anexos ?? []
    const remaining = attachments.filter((attachment) => attachment.id !== attachmentId)
    if (remaining.length === attachments.length) {
      return Promise.reject(new Error('Anexo não encontrado.'))
    }

    const updated: ServiceOrder = {
      ...existing,
      anexos: remaining,
      atualizadoEm: new Date().toISOString(),
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  getCurrentUserEmail() {
    return Promise.resolve(LOCAL_USER_EMAIL)
  },

  addComment(orderId: string, input: OrderCommentInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const texto = input.texto.trim()
    if (!texto) return Promise.reject(new Error('Escreva um comentário.'))

    const existing = current[index]
    const now = new Date().toISOString()
    const updated: ServiceOrder = {
      ...existing,
      comentarios: [
        ...(existing.comentarios ?? []),
        {
          id: crypto.randomUUID(),
          autor: LOCAL_USER_EMAIL,
          texto,
          criadoEm: now,
        },
      ],
      atualizadoEm: now,
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  removeComment(orderId: string, commentId: string) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    const comments = existing.comentarios ?? []
    const remaining = comments.filter((comment) => comment.id !== commentId)
    if (remaining.length === comments.length) {
      return Promise.reject(new Error('Comentário não encontrado.'))
    }

    const updated: ServiceOrder = {
      ...existing,
      comentarios: remaining,
      atualizadoEm: new Date().toISOString(),
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },
}
