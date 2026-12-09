import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderName,
  InlineNotification,
  Modal,
  Search,
  Select,
  Tile,
  ToastNotification,
} from '@carbon/react'
import { Add, Renew } from '@carbon/icons-react'
import { api } from './api'
import { errorMessage } from './format'
import { OrderFormModal } from './components/OrderFormModal'
import { OrdersTable, type SortKey, type SortState } from './components/OrdersTable'
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type ServiceOrder,
  type ServiceOrderInput,
  type ServiceOrderPriority,
  type ServiceOrderStatus,
} from './types'

const PRIORITY_ORDER: Record<ServiceOrderPriority, number> = {
  Baixa: 0,
  Média: 1,
  Alta: 2,
  Urgente: 3,
}

const STATUS_ORDER: Record<ServiceOrderStatus, number> = {
  Aberta: 0,
  'Em andamento': 1,
  'Aguardando peças': 2,
  Concluída: 3,
  Cancelada: 4,
}

type ToastState = {
  kind: 'success' | 'error'
  title: string
  subtitle?: string
}

function App() {
  const [orders, setOrders] = useState<ServiceOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'Todos' | ServiceOrderStatus>('Todos')
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | ServiceOrderPriority>('Todas')
  const [sort, setSort] = useState<SortState>({ key: 'dataAbertura', direction: 'desc' })

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ServiceOrder | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState<ServiceOrder | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    void loadOrders()
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  async function loadOrders(): Promise<void> {
    setLoading(true)
    setLoadError(null)
    try {
      setOrders(await api.list())
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  function openCreate(): void {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(order: ServiceOrder): void {
    setEditing(order)
    setFormOpen(true)
  }

  function closeForm(): void {
    if (saving) return
    setFormOpen(false)
  }

  async function handleSubmit(input: ServiceOrderInput): Promise<void> {
    setSaving(true)
    try {
      if (editing) {
        const updated = await api.update(editing.id, input)
        setOrders((previous) =>
          previous.map((order) => (order.id === updated.id ? updated : order)),
        )
        setToast({ kind: 'success', title: 'Ordem atualizada', subtitle: updated.numeroOS })
      } else {
        const created = await api.create(input)
        setOrders((previous) => [created, ...previous])
        setToast({ kind: 'success', title: 'Ordem criada', subtitle: created.numeroOS })
      }
      setFormOpen(false)
    } catch (error) {
      setToast({ kind: 'error', title: 'Não foi possível salvar', subtitle: errorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  function requestDelete(order: ServiceOrder): void {
    setDeleting(order)
    setDeleteOpen(true)
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await api.remove(deleting.id)
      setOrders((previous) => previous.filter((order) => order.id !== deleting.id))
      setToast({ kind: 'success', title: 'Ordem excluída', subtitle: deleting.numeroOS })
      setDeleteOpen(false)
    } catch (error) {
      setToast({ kind: 'error', title: 'Não foi possível excluir', subtitle: errorMessage(error) })
    } finally {
      setDeletingBusy(false)
    }
  }

  function toggleSort(key: SortKey): void {
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    )
  }

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()

    return orders.filter((order) => {
      if (statusFilter !== 'Todos' && order.status !== statusFilter) return false
      if (priorityFilter !== 'Todas' && order.prioridade !== priorityFilter) return false
      if (!term) return true

      return [order.numeroOS, order.cliente, order.vendor, order.descricao, order.responsavel]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [orders, query, statusFilter, priorityFilter])

  const sorted = useMemo(() => {
    const factor = sort.direction === 'asc' ? 1 : -1

    return [...filtered].sort((a, b) => {
      let comparison = 0

      switch (sort.key) {
        case 'valor':
          comparison = Number(a.valor || 0) - Number(b.valor || 0)
          break
        case 'prioridade':
          comparison = PRIORITY_ORDER[a.prioridade] - PRIORITY_ORDER[b.prioridade]
          break
        case 'status':
          comparison = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
          break
        default:
          comparison = String(a[sort.key]).localeCompare(String(b[sort.key]), 'pt-BR', {
            numeric: true,
          })
      }

      return comparison * factor
    })
  }, [filtered, sort])

  const stats = useMemo(() => {
    const finished = orders.filter((order) => order.status === 'Concluída').length
    const canceled = orders.filter((order) => order.status === 'Cancelada').length
    return {
      total: orders.length,
      open: orders.length - finished - canceled,
      inProgress: orders.filter((order) => order.status === 'Em andamento').length,
      done: finished,
    }
  }, [orders])

  const filtersActive =
    query.trim().length > 0 || statusFilter !== 'Todos' || priorityFilter !== 'Todas'

  function clearFilters(): void {
    setQuery('')
    setStatusFilter('Todos')
    setPriorityFilter('Todas')
  }

  return (
    <>
      <Header aria-label="AFL Ordens de Serviço">
        <HeaderName href="/" prefix="AFL">
          Ordens de Serviço
        </HeaderName>
        <HeaderGlobalBar>
          <HeaderGlobalAction
            aria-label="Nova ordem de serviço"
            tooltipAlignment="end"
            onClick={openCreate}
          >
            <Add size={20} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>

      <main className="app-main">
        <div className="app-heading">
          <div>
            <h1>Ordens de serviço</h1>
            <p className="app-subtitle">
              Acompanhe chamados, prazos e execução técnica em um só lugar.
            </p>
          </div>
          <Button renderIcon={Add} onClick={openCreate}>
            Nova ordem
          </Button>
        </div>

        {api.mode === 'local' && (
          <InlineNotification
            className="app-notification"
            kind="info"
            lowContrast
            hideCloseButton
            title="Modo local de desenvolvimento"
            subtitle="Rodando fora do Google Apps Script: dados de exemplo apenas em memória, sem gravar nada no dispositivo. Publique no Apps Script para usar a planilha."
          />
        )}

        <section className="stats" aria-label="Resumo das ordens">
          <Tile className="stat-tile">
            <span className="stat-label">Total de ordens</span>
            <span className="stat-value">{stats.total}</span>
          </Tile>
          <Tile className="stat-tile">
            <span className="stat-label">Em aberto</span>
            <span className="stat-value stat-value--blue">{stats.open}</span>
          </Tile>
          <Tile className="stat-tile">
            <span className="stat-label">Em andamento</span>
            <span className="stat-value stat-value--purple">{stats.inProgress}</span>
          </Tile>
          <Tile className="stat-tile">
            <span className="stat-label">Concluídas</span>
            <span className="stat-value stat-value--green">{stats.done}</span>
          </Tile>
        </section>

        <div className="toolbar">
          <Search
            size="lg"
            labelText="Buscar ordens de serviço"
            placeholder="Buscar por OS, cliente, vendor..."
            closeButtonLabelText="Limpar busca"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery('')}
          />
          <div className="toolbar-filters">
            <Select
              id="filter-status"
              size="lg"
              labelText="Status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'Todos' | ServiceOrderStatus)
              }
            >
              <option value="Todos">Todos os status</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
            <Select
              id="filter-priority"
              size="lg"
              labelText="Prioridade"
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as 'Todas' | ServiceOrderPriority)
              }
            >
              <option value="Todas">Todas as prioridades</option>
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </Select>
            {filtersActive && (
              <Button kind="ghost" size="lg" onClick={clearFilters}>
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        {loadError && (
          <div className="load-error">
            <InlineNotification
              className="app-notification"
              kind="error"
              lowContrast
              title="Não foi possível carregar as ordens"
              subtitle={loadError}
              onCloseButtonClick={() => setLoadError(null)}
            />
            <Button kind="ghost" size="sm" renderIcon={Renew} onClick={() => void loadOrders()}>
              Tentar novamente
            </Button>
          </div>
        )}

        <OrdersTable
          orders={sorted}
          totalCount={orders.length}
          loading={loading}
          sort={sort}
          onSort={toggleSort}
          onCreate={openCreate}
          onEdit={openEdit}
          onDelete={requestDelete}
        />
      </main>

      <OrderFormModal
        open={formOpen}
        order={editing}
        saving={saving}
        onClose={closeForm}
        onSubmit={(input) => void handleSubmit(input)}
      />

      <Modal
        open={deleteOpen}
        danger
        modalLabel="Ordens de serviço"
        modalHeading="Excluir ordem de serviço"
        primaryButtonText={deletingBusy ? 'Excluindo...' : 'Excluir'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={deletingBusy}
        onRequestSubmit={() => void confirmDelete()}
        onRequestClose={() => setDeleteOpen(false)}
      >
        <p>
          Tem certeza de que deseja excluir a ordem <strong>{deleting?.numeroOS}</strong> de{' '}
          <strong>{deleting?.cliente}</strong>? Essa ação não pode ser desfeita.
        </p>
      </Modal>

      {toast && (
        <div className="toast-container">
          <ToastNotification
            kind={toast.kind}
            lowContrast
            title={toast.title}
            subtitle={toast.subtitle}
            onCloseButtonClick={() => setToast(null)}
          />
        </div>
      )}
    </>
  )
}

export default App
