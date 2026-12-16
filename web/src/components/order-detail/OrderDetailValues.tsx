import { WarningFilled } from '@carbon/icons-react'
import type { ServiceOrder } from '../../types'
import { formatDate, isOverdue } from '../../format'

export function DetailText({ value, fallback = '—' }: { value: string; fallback?: string }) {
  if (!value) return <span className="detail-empty">{fallback}</span>
  return <span className="detail-text">{value}</span>
}

export function DetailLongText({ value, fallback = '—' }: { value: string; fallback?: string }) {
  if (!value) return <span className="detail-empty">{fallback}</span>
  return <span className="detail-text detail-text--prewrap">{value}</span>
}

export function DetailCode({ value }: { value: string }) {
  if (!value) return <span className="detail-empty">—</span>
  return <span className="cell-code detail-code">{value}</span>
}

export function DeadlineValue({ order }: { order: ServiceOrder }) {
  if (!order.dataPrevista) {
    return <span className="detail-empty">Não informada</span>
  }

  if (isOverdue(order)) {
    return (
      <span className="deadline-late">
        <WarningFilled size={16} aria-hidden="true" />
        <span className="cds--visually-hidden">Em atraso: </span>
        {formatDate(order.dataPrevista)}
      </span>
    )
  }

  return <>{formatDate(order.dataPrevista)}</>
}
