import type { SortKey } from '../../lib/orderList'

export interface OrderColumn {
  key: SortKey
  label: string
  className?: string
}

export const ORDER_COLUMNS: OrderColumn[] = [
  { key: 'numeroOS', label: 'Nº OS' },
  { key: 'aflCode', label: 'AFL Code' },
  { key: 'oc', label: 'OC' },
  { key: 'os', label: 'OS' },
  { key: 'cliente', label: 'Cliente', className: 'col-cliente' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'status', label: 'Status' },
  { key: 'prioridade', label: 'Prioridade' },
  { key: 'dataAbertura', label: 'Abertura' },
  { key: 'dataPrevista', label: 'Previsão' },
  { key: 'siteId', label: 'Site ID' },
  { key: 'endId', label: 'End ID' },
  { key: 'valor', label: 'Valor' },
]

export const TABLE_SKELETON_HEADERS = [...ORDER_COLUMNS, { key: 'acoes', label: 'Ações' }].map(
  ({ key, label }) => ({
    key,
    header: label,
  }),
)
