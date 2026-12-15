import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Column,
  Dropdown,
  Grid,
  Header,
  HeaderName,
  Modal,
  Search,
  SkipToContent,
  Tile,
  ToastNotification,
} from '@carbon/react'
import {
  Add,
  CheckmarkOutline,
  DocumentBlank,
  FilterReset,
  FolderOpen,
  InProgress,
  Renew,
} from '@carbon/icons-react'
import { api } from './api'
import { errorMessage } from './format'
import { AppFeedback } from './components/AppFeedback'
import {
  AppPageHeader,
  type AppPageAction,
  type AppPageBreadcrumb,
} from './components/AppPageHeader'
import { OrderDetailPage } from './components/OrderDetailPage'
import { OrderFormModal } from './components/OrderFormModal'
import { OrdersTable, type SortKey, type SortState } from './components/OrdersTable'
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type OrderAttachmentInput,
  type OrderCommentInput,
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

const ALL_STATUSES = 'Todos os status'
const ALL_PRIORITIES = 'Todas as prioridades'

type StatusFilter = typeof ALL_STATUSES | ServiceOrderStatus
type PriorityFilter = typeof ALL_PRIORITIES | ServiceOrderPriority

const STATUS_FILTER_ITEMS: StatusFilter[] = [ALL_STATUSES, ...STATUS_OPTIONS]
const PRIORITY_FILTER_ITEMS: PriorityFilter[] = [ALL_PRIORITIES, ...PRIORITY_OPTIONS]

const LIST_BREADCRUMBS: AppPageBreadcrumb[] = [
  { label: 'Início', href: '#/ordens' },
  { label: 'Ordens de serviço', current: true },
]

type ToastState = {
  kind: 'success' | 'error'
  title: string
  subtitle?: string
}

type Route = { name: 'list' } | { name: 'detail'; orderId: string }

function parseRouteFromHash(hash: string): Route | null {
  if (hash === '#/ordens' || hash === '#/ordens/') return { name: 'list' }

  const match = /^#\/ordens\/([^/?#]+)\/?$/.exec(hash)
  if (!match) return null

  try {
    return { name: 'detail', orderId: decodeURIComponent(match[1]) }
  } catch {
    return { name: 'list' }
  }
}

function App() {
  const [orders, setOrders] = useState<ServiceOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [route, setRoute] = useState<Route>(
    () => parseRouteFromHash(window.location.hash) ?? { name: 'list' },
  )

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(ALL_STATUSES)
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>(ALL_PRIORITIES)
  const [sort, setSort] = useState<SortState>({ key: 'dataAbertura', direction: 'DESC' })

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
    function handleHashChange(): void {
      const hash = window.location.hash
      // O SkipToContent usa #main-content; não é uma rota da aplicação.
      if (hash === '#main-content') return
      setRoute(parseRouteFromHash(hash) ?? { name: 'list' })
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.querySelector('.app-scroll')?.scrollTo({ top: 0 })
  }, [route])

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

  function goToList(): void {
    const hash = window.location.hash
    if (hash === '#/ordens' || hash === '' || hash === '#/') {
      document.querySelector('.app-scroll')?.scrollTo({ top: 0 })
      return
    }
    window.location.hash = '#/ordens'
  }

  function openDetail(order: ServiceOrder): void {
    window.location.hash = `#/ordens/${encodeURIComponent(order.id)}`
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

  async function handleUploadAttachment(
    orderId: string,
    input: OrderAttachmentInput,
  ): Promise<ServiceOrder> {
    const updated = await api.uploadAttachment(orderId, input)
    setOrders((previous) => previous.map((order) => (order.id === updated.id ? updated : order)))
    setToast({ kind: 'success', title: 'Anexo enviado', subtitle: input.nome })
    return updated
  }

  async function handleRemoveAttachment(
    orderId: string,
    attachmentId: string,
    attachmentName: string,
  ): Promise<ServiceOrder> {
    const updated = await api.removeAttachment(orderId, attachmentId)
    setOrders((previous) => previous.map((order) => (order.id === updated.id ? updated : order)))
    setToast({ kind: 'success', title: 'Anexo removido', subtitle: attachmentName })
    return updated
  }

  async function handleAddComment(
    orderId: string,
    input: OrderCommentInput,
  ): Promise<ServiceOrder> {
    const updated = await api.addComment(orderId, input)
    setOrders((previous) => previous.map((order) => (order.id === updated.id ? updated : order)))
    setToast({ kind: 'success', title: 'Comentário adicionado', subtitle: updated.numeroOS })
    return updated
  }

  async function handleRemoveComment(orderId: string, commentId: string): Promise<ServiceOrder> {
    const updated = await api.removeComment(orderId, commentId)
    setOrders((previous) => previous.map((order) => (order.id === updated.id ? updated : order)))
    setToast({ kind: 'success', title: 'Comentário removido', subtitle: updated.numeroOS })
    return updated
  }

  function requestDelete(order: ServiceOrder): void {
    setDeleting(order)
    setDeleteOpen(true)
  }

  function closeDelete(): void {
    if (deletingBusy) return
    setDeleteOpen(false)
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return
    const removed = deleting
    setDeletingBusy(true)
    try {
      await api.remove(removed.id)
      setOrders((previous) => previous.filter((order) => order.id !== removed.id))
      setToast({ kind: 'success', title: 'Ordem excluída', subtitle: removed.numeroOS })
      setDeleteOpen(false)
      if (route.name === 'detail' && route.orderId === removed.id) {
        setRoute({ name: 'list' })
        window.location.hash = '#/ordens'
      }
    } catch (error) {
      setToast({ kind: 'error', title: 'Não foi possível excluir', subtitle: errorMessage(error) })
    } finally {
      setDeletingBusy(false)
    }
  }

  function toggleSort(key: SortKey): void {
    setSort((previous) => {
      if (previous.key !== key) return { key, direction: 'ASC' }
      if (previous.direction === 'ASC') return { key, direction: 'DESC' }
      if (previous.direction === 'DESC') return { key, direction: 'NONE' }
      return { key, direction: 'ASC' }
    })
  }

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()

    return orders.filter((order) => {
      if (statusFilter !== ALL_STATUSES && order.status !== statusFilter) return false
      if (priorityFilter !== ALL_PRIORITIES && order.prioridade !== priorityFilter) return false
      if (!term) return true

      return [order.numeroOS, order.cliente, order.vendor, order.descricao, order.responsavel]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [orders, query, statusFilter, priorityFilter])

  const sorted = useMemo(() => {
    if (sort.direction === 'NONE') return filtered

    const factor = sort.direction === 'ASC' ? 1 : -1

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
    query.trim().length > 0 || statusFilter !== ALL_STATUSES || priorityFilter !== ALL_PRIORITIES

  function clearFilters(): void {
    setQuery('')
    setStatusFilter(ALL_STATUSES)
    setPriorityFilter(ALL_PRIORITIES)
  }

  const listActions = useMemo<AppPageAction[]>(
    () => [
      {
        id: 'refresh',
        label: 'Atualizar',
        icon: Renew,
        kind: 'ghost',
        disabled: loading,
        overflowLabel: 'Atualizar ordens',
        onClick: () => void loadOrders(),
      },
      {
        id: 'create',
        label: 'Nova ordem',
        icon: Add,
        kind: 'primary',
        onClick: openCreate,
      },
    ],
    [loading],
  )

  const selectedOrder =
    route.name === 'detail' ? (orders.find((order) => order.id === route.orderId) ?? null) : null

  return (
    <>
      <SkipToContent />
      <Header aria-label="AFL Ordens de Serviço">
        <HeaderName
          href="#"
          prefix="AFL"
          onClick={(event) => {
            event.preventDefault()
            goToList()
          }}
        >
          Ordens de Serviço
        </HeaderName>
      </Header>

      <div className="app-scroll">
        {route.name === 'detail' ? (
          <OrderDetailPage
            order={selectedOrder}
            loading={loading}
            localMode={api.mode === 'local'}
            loadError={loadError}
            onRetry={() => void loadOrders()}
            onDismissError={() => setLoadError(null)}
            onBack={goToList}
            onEdit={openEdit}
            onDelete={requestDelete}
            onUploadAttachment={handleUploadAttachment}
            onRemoveAttachment={handleRemoveAttachment}
            onAddComment={handleAddComment}
            onRemoveComment={handleRemoveComment}
          />
        ) : (
          <>
            <AppPageHeader
              title="Ordens de serviço"
              subtitle="Acompanhe chamados, prazos e execução técnica em um só lugar."
              breadcrumbs={LIST_BREADCRUMBS}
              actions={listActions}
            />

            <main id="main-content" className="app-main" tabIndex={-1}>
              <AppFeedback
                localMode={api.mode === 'local'}
                loadError={loadError}
                retrying={loading}
                onRetry={() => void loadOrders()}
                onDismissError={() => setLoadError(null)}
              />

              <section aria-label="Resumo das ordens">
                <Grid className="metrics-grid">
                  <Column sm={2} md={2} lg={4}>
                    <Tile className="metric-tile">
                      <span className="metric-tile__label">Total de ordens</span>
                      <span className="metric-tile__value">{stats.total}</span>
                      <DocumentBlank size={20} className="metric-tile__icon" aria-hidden="true" />
                    </Tile>
                  </Column>
                  <Column sm={2} md={2} lg={4}>
                    <Tile className="metric-tile">
                      <span className="metric-tile__label">Em aberto</span>
                      <span className="metric-tile__value">{stats.open}</span>
                      <FolderOpen
                        size={20}
                        className="metric-tile__icon metric-tile__icon--info"
                        aria-hidden="true"
                      />
                    </Tile>
                  </Column>
                  <Column sm={2} md={2} lg={4}>
                    <Tile className="metric-tile">
                      <span className="metric-tile__label">Em andamento</span>
                      <span className="metric-tile__value">{stats.inProgress}</span>
                      <InProgress
                        size={20}
                        className="metric-tile__icon metric-tile__icon--inverse"
                        aria-hidden="true"
                      />
                    </Tile>
                  </Column>
                  <Column sm={2} md={2} lg={4}>
                    <Tile className="metric-tile">
                      <span className="metric-tile__label">Concluídas</span>
                      <span className="metric-tile__value">{stats.done}</span>
                      <CheckmarkOutline
                        size={20}
                        className="metric-tile__icon metric-tile__icon--success"
                        aria-hidden="true"
                      />
                    </Tile>
                  </Column>
                </Grid>
              </section>

              <Grid>
                <Column sm={4} md={8} lg={16}>
                  <div
                    className="orders-toolbar"
                    role="search"
                    aria-label="Buscar e filtrar ordens de serviço"
                  >
                    <Search
                      size="lg"
                      labelText="Buscar ordens de serviço"
                      placeholder="Buscar por OS, cliente, vendor, responsável..."
                      closeButtonLabelText="Limpar busca"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      onClear={() => setQuery('')}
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
                        if (selectedItem) setStatusFilter(selectedItem)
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
                        if (selectedItem) setPriorityFilter(selectedItem)
                      }}
                    />
                    <Button
                      kind="ghost"
                      size="lg"
                      className="orders-toolbar__clear"
                      renderIcon={FilterReset}
                      disabled={!filtersActive}
                      onClick={clearFilters}
                    >
                      Limpar filtros
                    </Button>
                  </div>

                  <OrdersTable
                    orders={sorted}
                    totalCount={orders.length}
                    loading={loading}
                    sort={sort}
                    onSort={toggleSort}
                    onCreate={openCreate}
                    onView={openDetail}
                    onEdit={openEdit}
                    onDelete={requestDelete}
                    onClearFilters={clearFilters}
                  />
                </Column>
              </Grid>
            </main>
          </>
        )}
      </div>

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
        size="sm"
        aria-label="Excluir ordem de serviço"
        modalLabel="Excluir ordem de serviço"
        modalHeading="Confirmar exclusão"
        primaryButtonText="Excluir"
        secondaryButtonText="Cancelar"
        dangerDescription="A ordem de serviço será excluída permanentemente."
        closeButtonLabel="Fechar"
        loadingStatus={deletingBusy ? 'active' : 'inactive'}
        loadingDescription="Excluindo ordem..."
        onRequestSubmit={() => void confirmDelete()}
        onRequestClose={closeDelete}
      >
        <p>
          Tem certeza de que deseja excluir a ordem <strong>{deleting?.numeroOS}</strong> de{' '}
          <strong>{deleting?.cliente}</strong>? Essa ação não pode ser desfeita.
          {(deleting?.anexos?.length ?? 0) > 0 && (
            <>
              {' '}
              {deleting?.anexos.length === 1
                ? 'O anexo vinculado também será excluído.'
                : `Os ${deleting?.anexos.length} anexos vinculados também serão excluídos.`}
            </>
          )}
        </p>
      </Modal>

      {toast && (
        <div className="toast-container">
          <ToastNotification
            kind={toast.kind}
            lowContrast
            role={toast.kind === 'error' ? 'alert' : 'status'}
            title={toast.title}
            subtitle={toast.subtitle}
            aria-label="Fechar notificação"
            onCloseButtonClick={() => setToast(null)}
          />
        </div>
      )}
    </>
  )
}

export default App
