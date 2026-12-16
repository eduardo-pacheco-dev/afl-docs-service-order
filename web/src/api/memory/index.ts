import type {
  OrderAttachmentInput,
  OrderCommentInput,
  OrdersApi,
  RequiredDocument,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderInput,
  UploadLink,
  UploadRequestView,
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

function completionRequirementError(documents: RequiredDocument[]): string | null {
  if (documents.length === 0) {
    return 'Para concluir a OS, adicione ao menos um documento obrigatório na seção Documentos para conclusão.'
  }

  const pending = documents.filter((document) => !document.arquivo).length
  if (pending > 0) {
    return `Para concluir a OS, envie o arquivo de ${pending} documento${pending === 1 ? '' : 's'} obrigatório${pending === 1 ? '' : 's'}.`
  }

  return null
}

function toUploadRequestView(order: ServiceOrder): UploadRequestView {
  return {
    numeroOS: order.numeroOS,
    cliente: order.cliente,
    vendor: order.vendor,
    status: order.status,
    documentosObrigatorios: order.documentosObrigatorios ?? [],
  }
}

function localUploadToken(orderId: string): string {
  return `local.${orderId}.${crypto.randomUUID().replace(/-/g, '')}`
}

function findOrderIndexByUploadToken(current: ServiceOrder[], token: string): number {
  const storedIndex = current.findIndex((order) => order.tokenUploadExterno === token)
  if (storedIndex >= 0) return storedIndex

  // Em uma nova aba do modo local o token ainda não está no armazenamento em
  // memória; o ID da ordem codificado no token local permite encontrá-la.
  const parts = token.split('.')
  if (parts.length >= 3 && parts[0] === 'local') {
    const orderId = parts.slice(1, -1).join('.')
    const index = current.findIndex((order) => order.id === orderId)
    if (index >= 0 && !current[index].tokenUploadExterno) return index
  }

  return -1
}

function buildLocalUploadUrl(token: string): string {
  const base = `${window.location.origin}${window.location.pathname}${window.location.search}`
  return `${base}#/upload/${encodeURIComponent(token)}`
}

function toRecord(
  input: ServiceOrderInput,
  current: ServiceOrder[],
): Omit<
  ServiceOrder,
  'id' | 'anexos' | 'comentarios' | 'documentosObrigatorios' | 'tokenUploadExterno'
> {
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
    if (input.status === 'Concluída') {
      return Promise.reject(
        new Error(
          'Para criar uma OS concluída, primeiro crie a ordem, adicione os documentos obrigatórios e depois altere o status.',
        ),
      )
    }

    const current = read()
    const order: ServiceOrder = {
      id: crypto.randomUUID(),
      ...toRecord(input, current),
      anexos: [],
      comentarios: [],
      documentosObrigatorios: [],
      tokenUploadExterno: '',
    }
    replace([order, ...current])
    return delay(order)
  },

  update(id: string, input: ServiceOrderInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === id)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    if (input.status === 'Concluída') {
      const completionError = completionRequirementError(existing.documentosObrigatorios ?? [])
      if (completionError) return Promise.reject(new Error(completionError))
    }

    const updated: ServiceOrder = {
      ...existing,
      ...toRecord(input, current),
      id: existing.id,
      numeroOS: input.numeroOS?.trim() || existing.numeroOS,
      criadoEm: existing.criadoEm,
      atualizadoEm: new Date().toISOString(),
      anexos: existing.anexos ?? [],
      comentarios: existing.comentarios ?? [],
      documentosObrigatorios: existing.documentosObrigatorios ?? [],
      tokenUploadExterno: existing.tokenUploadExterno ?? '',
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

  addRequiredDocument(orderId: string, input: RequiredDocumentInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    if (existing.status === 'Concluída') {
      return Promise.reject(new Error('Reabra a OS para alterar os documentos obrigatórios.'))
    }

    const titulo = input.titulo.trim()
    if (!titulo) return Promise.reject(new Error('Informe o título do documento.'))
    if (titulo.length > 120) {
      return Promise.reject(new Error('O título deve ter no máximo 120 caracteres.'))
    }

    const documents = existing.documentosObrigatorios ?? []
    if (documents.some((document) => document.titulo.toLowerCase() === titulo.toLowerCase())) {
      return Promise.reject(new Error('Já existe um documento obrigatório com este título.'))
    }

    const now = new Date().toISOString()
    const updated: ServiceOrder = {
      ...existing,
      documentosObrigatorios: [
        ...documents,
        { id: crypto.randomUUID(), titulo, criadoEm: now, arquivo: null },
      ],
      atualizadoEm: now,
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  uploadRequiredDocumentFile(orderId: string, documentId: string, input: OrderAttachmentInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    if (existing.status === 'Concluída') {
      return Promise.reject(new Error('Reabra a OS para alterar os documentos obrigatórios.'))
    }
    if (!input.nome.trim() || !input.conteudoBase64) {
      return Promise.reject(new Error('Arquivo inválido.'))
    }

    const documents = existing.documentosObrigatorios ?? []
    if (!documents.some((document) => document.id === documentId)) {
      return Promise.reject(new Error('Documento obrigatório não encontrado.'))
    }

    const now = new Date().toISOString()
    const tipo = input.tipo || 'application/octet-stream'
    const arquivo = {
      id: crypto.randomUUID(),
      nome: input.nome.trim(),
      tipo,
      tamanho: input.tamanho,
      url: `data:${tipo};base64,${input.conteudoBase64}`,
      criadoEm: now,
    }
    const updated: ServiceOrder = {
      ...existing,
      documentosObrigatorios: documents.map((document) =>
        document.id === documentId ? { ...document, arquivo } : document,
      ),
      atualizadoEm: now,
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  removeRequiredDocument(orderId: string, documentId: string) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    if (existing.status === 'Concluída') {
      return Promise.reject(new Error('Reabra a OS para alterar os documentos obrigatórios.'))
    }

    const documents = existing.documentosObrigatorios ?? []
    const remaining = documents.filter((document) => document.id !== documentId)
    if (remaining.length === documents.length) {
      return Promise.reject(new Error('Documento obrigatório não encontrado.'))
    }

    const updated: ServiceOrder = {
      ...existing,
      documentosObrigatorios: remaining,
      atualizadoEm: new Date().toISOString(),
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(updated)
  },

  getUploadLink(orderId: string, regenerate = false) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const existing = current[index]
    const token =
      !regenerate && existing.tokenUploadExterno
        ? existing.tokenUploadExterno
        : localUploadToken(orderId)

    if (token !== existing.tokenUploadExterno) {
      const updated: ServiceOrder = {
        ...existing,
        tokenUploadExterno: token,
        atualizadoEm: new Date().toISOString(),
      }
      const next = [...current]
      next[index] = updated
      replace(next)
    }

    const link: UploadLink = { token, url: buildLocalUploadUrl(token) }
    return delay(link)
  },

  getUploadRequest(token: string) {
    const current = read()
    const index = findOrderIndexByUploadToken(current, token)
    if (index < 0) return Promise.reject(new Error('Link de upload inválido ou expirado.'))
    return delay(toUploadRequestView(current[index]))
  },

  uploadRequiredDocumentFileByToken(
    token: string,
    documentId: string,
    input: OrderAttachmentInput,
  ) {
    const current = read()
    const index = findOrderIndexByUploadToken(current, token)
    if (index < 0) return Promise.reject(new Error('Link de upload inválido ou expirado.'))

    const existing = current[index]
    if (existing.status === 'Concluída') {
      return Promise.reject(new Error('Esta OS já foi concluída e não aceita novos arquivos.'))
    }
    if (!input.nome.trim() || !input.conteudoBase64) {
      return Promise.reject(new Error('Arquivo inválido.'))
    }

    const documents = existing.documentosObrigatorios ?? []
    if (!documents.some((document) => document.id === documentId)) {
      return Promise.reject(new Error('Documento obrigatório não encontrado.'))
    }

    const now = new Date().toISOString()
    const tipo = input.tipo || 'application/octet-stream'
    const arquivo = {
      id: crypto.randomUUID(),
      nome: input.nome.trim(),
      tipo,
      tamanho: input.tamanho,
      url: `data:${tipo};base64,${input.conteudoBase64}`,
      criadoEm: now,
    }
    const updated: ServiceOrder = {
      ...existing,
      documentosObrigatorios: documents.map((document) =>
        document.id === documentId ? { ...document, arquivo } : document,
      ),
      atualizadoEm: now,
    }

    const next = [...current]
    next[index] = updated
    replace(next)
    return delay(toUploadRequestView(updated))
  },
}
