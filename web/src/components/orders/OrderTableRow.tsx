import { Button, Link, TableCell, TableRow, Tag } from '@carbon/react'
import { Edit, TrashCan, View, WarningFilled } from '@carbon/icons-react'
import type { ServiceOrder } from '../../types'
import { formatCurrency, formatDate, isOverdue } from '../../format'
import { PRIORITY_TAG, STATUS_TAG } from '../../orderTags'

interface OrderTableRowProps {
  order: ServiceOrder
  onView: (order: ServiceOrder) => void
  onEdit: (order: ServiceOrder) => void
  onDelete: (order: ServiceOrder) => void
}

export function OrderTableRow({ order, onView, onEdit, onDelete }: OrderTableRowProps) {
  const overdue = isOverdue(order)

  return (
    <TableRow>
      <TableCell>
        <Link
          href={`#/ordens/${encodeURIComponent(order.id)}`}
          className="os-number os-link"
          aria-label={`Ver detalhes da ordem ${order.numeroOS}`}
        >
          {order.numeroOS}
        </Link>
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
      <TableCell className="col-cliente">
        <span className="cell-strong">{order.cliente}</span>
        {order.responsavel && <span className="cell-muted cell-block">{order.responsavel}</span>}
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
          <span className="deadline-late" title="Previsão em atraso">
            <WarningFilled size={16} aria-hidden="true" />
            <span className="cds--visually-hidden">Em atraso: </span>
            {formatDate(order.dataPrevista)}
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
            renderIcon={View}
            iconDescription={`Ver detalhes de ${order.numeroOS}`}
            tooltipPosition="left"
            onClick={() => onView(order)}
          />
          <Button
            kind="ghost"
            size="sm"
            hasIconOnly
            renderIcon={Edit}
            iconDescription={`Editar ${order.numeroOS}`}
            tooltipPosition="left"
            onClick={() => onEdit(order)}
          />
          <Button
            kind="ghost"
            size="sm"
            hasIconOnly
            renderIcon={TrashCan}
            iconDescription={`Excluir ${order.numeroOS}`}
            tooltipPosition="left"
            onClick={() => onDelete(order)}
          />
        </div>
      </TableCell>
    </TableRow>
  )
}
