const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatDate(value: string): string {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export function formatCurrency(value: string): string {
  const number = Number(String(value).replace(',', '.'))
  return Number.isFinite(number) && number > 0 ? currencyFormatter.format(number) : '—'
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function isOverdue(order: { dataPrevista: string; status: string }): boolean {
  if (!order.dataPrevista) return false
  if (order.status === 'Concluída' || order.status === 'Cancelada') return false
  return order.dataPrevista < todayIso()
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
}
