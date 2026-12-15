import type {
  OrderAttachmentInput,
  OrderCommentInput,
  OrdersApi,
  ServiceOrder,
  ServiceOrderInput,
} from '../types'

/**
 * Modo de desenvolvimento: dados de exemplo apenas em memória.
 * Nenhum dado é gravado no navegador/celular.
 * Em produção o adaptador é o bridge.ts, que persiste na planilha.
 */

function todayIso(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

function seedOrders(): ServiceOrder[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'seed-1',
      numeroOS: 'OS-2026-0001',
      aflCode: 'AFL-1024',
      oc: 'OC-88421',
      os: 'OS-CLI-5521',
      osFamEntrega: 'FAM-E-7781',
      osFamInstalacao: '',
      siteId: 'SITE-SP-014',
      endId: 'END-2201',
      cliente: 'Padaria Pão Quente',
      vendor: 'Forno elétrico Turbo 240L',
      descricao: 'Substituição da resistência inferior e revisão do termostato.',
      status: 'Em andamento',
      prioridade: 'Alta',
      responsavel: 'Carlos Mendes',
      dataAbertura: todayIso(-2),
      dataPrevista: todayIso(1),
      dataConclusao: '',
      valor: '480.00',
      observacoes: 'Cliente pediu retorno até sexta pela manhã.',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
    {
      id: 'seed-2',
      numeroOS: 'OS-2026-0002',
      aflCode: 'AFL-2088',
      oc: 'OC-99310',
      os: 'OS-CLI-5688',
      osFamEntrega: '',
      osFamInstalacao: 'FAM-I-4120',
      siteId: 'SITE-RJ-007',
      endId: 'END-3310',
      cliente: 'Mercado Central',
      vendor: 'Câmara fria 8m³',
      descricao: 'Verificação de vazamento no circuito de refrigeração.',
      status: 'Aberta',
      prioridade: 'Urgente',
      responsavel: 'Juliana Souza',
      dataAbertura: todayIso(-1),
      dataPrevista: todayIso(-1),
      dataConclusao: '',
      valor: '950.00',
      observacoes: '',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
    {
      id: 'seed-3',
      numeroOS: 'OS-2026-0003',
      aflCode: 'AFL-3310',
      oc: 'OC-77120',
      os: 'OS-CLI-5702',
      osFamEntrega: 'FAM-E-7902',
      osFamInstalacao: 'FAM-I-4201',
      siteId: 'SITE-MG-003',
      endId: 'END-1180',
      cliente: 'Condomínio Vila Verde',
      vendor: 'Portão eletrônico PPA',
      descricao: 'Troca da placa de comando e ajuste dos fins de curso.',
      status: 'Concluída',
      prioridade: 'Média',
      responsavel: 'Carlos Mendes',
      dataAbertura: todayIso(-6),
      dataPrevista: todayIso(-3),
      dataConclusao: todayIso(-3),
      valor: '320.00',
      observacoes: 'Serviço aprovado pelo síndico.',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
  ]
}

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

  addComment(orderId: string, input: OrderCommentInput) {
    const current = read()
    const index = current.findIndex((order) => order.id === orderId)
    if (index < 0) return Promise.reject(new Error('Ordem de serviço não encontrada.'))

    const autor = input.autor.trim()
    const texto = input.texto.trim()
    if (!autor) return Promise.reject(new Error('Informe o autor do comentário.'))
    if (!texto) return Promise.reject(new Error('Escreva um comentário.'))

    const existing = current[index]
    const now = new Date().toISOString()
    const updated: ServiceOrder = {
      ...existing,
      comentarios: [
        ...(existing.comentarios ?? []),
        {
          id: crypto.randomUUID(),
          autor,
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
