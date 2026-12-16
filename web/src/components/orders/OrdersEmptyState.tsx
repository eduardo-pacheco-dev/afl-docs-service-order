import { Button } from '@carbon/react'
import { Add, DocumentBlank, FilterReset, SearchLocate } from '@carbon/icons-react'

interface OrdersEmptyStateProps {
  hasOrders: boolean
  onCreate: () => void
  onClearFilters: () => void
}

export function OrdersEmptyState({ hasOrders, onCreate, onClearFilters }: OrdersEmptyStateProps) {
  return (
    <div className="empty-state">
      {hasOrders ? (
        <SearchLocate size={32} className="empty-state__icon" aria-hidden="true" />
      ) : (
        <DocumentBlank size={32} className="empty-state__icon" aria-hidden="true" />
      )}
      <p className="empty-state__title">
        {hasOrders ? 'Nenhuma ordem de serviço encontrada' : 'Nenhuma ordem de serviço cadastrada'}
      </p>
      <p className="empty-state__text">
        {hasOrders
          ? 'Ajuste a busca ou os filtros para encontrar a ordem desejada.'
          : 'Cadastre a primeira ordem para começar a acompanhar chamados, prazos e execução técnica.'}
      </p>
      {hasOrders ? (
        <Button renderIcon={FilterReset} onClick={onClearFilters}>
          Limpar filtros
        </Button>
      ) : (
        <Button renderIcon={Add} onClick={onCreate}>
          Nova ordem
        </Button>
      )}
    </div>
  )
}
