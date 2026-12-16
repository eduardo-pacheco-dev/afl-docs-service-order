import type { ServiceOrder, ServiceOrderInput } from '../types'
import { todayIso } from '../format'

export type RequiredFieldId = 'order-cliente' | 'order-vendor' | 'order-descricao'

export function createEmptyOrderForm(): ServiceOrderInput {
  return {
    numeroOS: '',
    aflCode: '',
    oc: '',
    os: '',
    osFamEntrega: '',
    osFamInstalacao: '',
    siteId: '',
    endId: '',
    cliente: '',
    vendor: '',
    descricao: '',
    status: 'Aberta',
    prioridade: 'Média',
    responsavel: '',
    dataAbertura: todayIso(),
    dataPrevista: '',
    dataConclusao: '',
    valor: '',
    observacoes: '',
  }
}

export function orderToForm(order: ServiceOrder): ServiceOrderInput {
  return {
    numeroOS: order.numeroOS,
    aflCode: order.aflCode ?? '',
    oc: order.oc ?? '',
    os: order.os ?? '',
    osFamEntrega: order.osFamEntrega ?? '',
    osFamInstalacao: order.osFamInstalacao ?? '',
    siteId: order.siteId ?? '',
    endId: order.endId ?? '',
    cliente: order.cliente,
    vendor: order.vendor,
    descricao: order.descricao,
    status: order.status,
    prioridade: order.prioridade,
    responsavel: order.responsavel,
    dataAbertura: order.dataAbertura,
    dataPrevista: order.dataPrevista,
    dataConclusao: order.dataConclusao,
    valor: order.valor,
    observacoes: order.observacoes,
  }
}

export function firstMissingRequiredField(form: ServiceOrderInput): RequiredFieldId | null {
  if (!form.cliente.trim()) return 'order-cliente'
  if (!form.vendor.trim()) return 'order-vendor'
  if (!form.descricao.trim()) return 'order-descricao'
  return null
}
