import { TableHeader } from '@carbon/react'
import type { SortKey, SortState } from '../../lib/orderList'

interface SortableHeaderProps {
  sortKey: SortKey
  sort: SortState
  onSort: (key: SortKey) => void
  className?: string
  children: string
}

export function SortableHeader({
  sortKey,
  sort,
  onSort,
  className,
  children,
}: SortableHeaderProps) {
  const active = sort.key === sortKey && sort.direction !== 'NONE'

  return (
    <TableHeader
      className={className}
      isSortable
      isSortHeader={active}
      sortDirection={active ? sort.direction : 'NONE'}
      onClick={() => onSort(sortKey)}
      translateWithId={(_messageId, args) => {
        const header = String(args?.header ?? '')
        if (args?.isSortHeader) {
          if (args.sortDirection === 'ASC') {
            return `Ordenar por ${header} em ordem decrescente`
          }
          if (args.sortDirection === 'DESC') {
            return `Remover a ordenação de ${header}`
          }
        }
        return `Ordenar por ${header} em ordem crescente`
      }}
    >
      {children}
    </TableHeader>
  )
}
