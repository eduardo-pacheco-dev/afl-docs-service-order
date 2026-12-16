import { Button, Dropdown, Search } from '@carbon/react'
import { FilterReset } from '@carbon/icons-react'
import {
  ALL_PRIORITIES,
  ALL_STATUSES,
  PRIORITY_FILTER_ITEMS,
  STATUS_FILTER_ITEMS,
  type PriorityFilter,
  type StatusFilter,
} from '../../lib/orderList'

interface OrdersToolbarProps {
  query: string
  statusFilter: StatusFilter
  priorityFilter: PriorityFilter
  filtersActive: boolean
  onQueryChange: (value: string) => void
  onStatusChange: (value: StatusFilter) => void
  onPriorityChange: (value: PriorityFilter) => void
  onClear: () => void
}

export function OrdersToolbar({
  query,
  statusFilter,
  priorityFilter,
  filtersActive,
  onQueryChange,
  onStatusChange,
  onPriorityChange,
  onClear,
}: OrdersToolbarProps) {
  return (
    <div className="orders-toolbar" role="search" aria-label="Buscar e filtrar ordens de serviço">
      <Search
        size="lg"
        labelText="Buscar ordens de serviço"
        placeholder="Buscar por OS, cliente, vendor, responsável..."
        closeButtonLabelText="Limpar busca"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onClear={() => onQueryChange('')}
      />
      <Dropdown
        id="filter-status"
        className="orders-filter"
        size="lg"
        titleText="Status"
        label={ALL_STATUSES}
        items={STATUS_FILTER_ITEMS}
        selectedItem={statusFilter}
        onChange={({ selectedItem }) => {
          if (selectedItem) onStatusChange(selectedItem)
        }}
      />
      <Dropdown
        id="filter-priority"
        className="orders-filter"
        size="lg"
        titleText="Prioridade"
        label={ALL_PRIORITIES}
        items={PRIORITY_FILTER_ITEMS}
        selectedItem={priorityFilter}
        onChange={({ selectedItem }) => {
          if (selectedItem) onPriorityChange(selectedItem)
        }}
      />
      <Button
        kind="ghost"
        size="lg"
        className="orders-toolbar__clear"
        renderIcon={FilterReset}
        disabled={!filtersActive}
        onClick={onClear}
      >
        Limpar filtros
      </Button>
    </div>
  )
}
