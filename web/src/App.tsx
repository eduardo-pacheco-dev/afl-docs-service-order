import { useEffect, useMemo, useState, type ComponentProps } from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Dropdown,
  Grid,
  Header,
  HeaderName,
  InlineNotification,
  Modal,
  PageHeader,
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

const ALL_STATUSES = 'Todos os status'
const ALL_PRIORITIES = 'Todas as prioridades'

type StatusFilter = typeof ALL_STATUSES | ServiceOrderStatus
type PriorityFilter = typeof ALL_PRIORITIES | ServiceOrderPriority
type PageHeaderActions = NonNullable<
  ComponentProps<typeof PageHeader.ContentPageActions>['actions']
>

const STATUS_FILTER_ITEMS: StatusFilter[] = [ALL_STATUSES, ...STATUS_OPTIONS]
const PRIORITY_FILTER_ITEMS: PriorityFilter[] = [ALL_PRIORITIES, ...PRIORITY_OPTIONS]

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
  const [headerActionsClipped, setHeaderActionsClipped] = useState(false)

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

  function closeDelete(): void {
    if (deletingBusy) return
    setDeleteOpen(false)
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

  const pageActions = useMemo<PageHeaderActions>(
    () => [
      {
        id: 'refresh',
        onClick: () => void loadOrders(),
        body: (
          <Button kind="ghost" size="lg" renderIcon={Renew} disabled={loading}>
            Atualizar
          </Button>
        ),
        menuItem: { label: 'Atualizar ordens', disabled: loading },
      },
      {
        id: 'create',
        onClick: openCreate,
        body: (
          <Button size="lg" renderIcon={Add}>
            Nova ordem
          </Button>
        ),
        menuItem: { label: 'Nova ordem' },
      },
    ],
    [loading],
  )

  const hasFeedback = api.mode === 'local' || loadError !== null

  return (
    <>
      <SkipToContent />
      <Header aria-label="AFL Ordens de Serviço">
        <HeaderName
          href="#"
          prefix="AFL"
          onClick={(event) => {
            event.preventDefault()
            document.querySelector('.app-scroll')?.scrollTo({ top: 0 })
          }}
        >
          Ordens de Serviço
        </HeaderName>
      </Header>

      <div className="app-scroll">
        <PageHeader.Root
          role="region"
          aria-label="Cabeçalho da página"
          onContentActionsClipped={setHeaderActionsClipped}
        >
          <PageHeader.BreadcrumbBar
            contentActions={
              headerActionsClipped ? (
                <PageHeader.ContentPageActions menuButtonLabel="Mais ações" actions={pageActions} />
              ) : undefined
            }
          >
            <Breadcrumb noTrailingSlash>
              <BreadcrumbItem href="#main-content">Início</BreadcrumbItem>
              <BreadcrumbItem isCurrentPage>Ordens de serviço</BreadcrumbItem>
            </Breadcrumb>
          </PageHeader.BreadcrumbBar>
          <PageHeader.Content
            title="Ordens de serviço"
            pageActions={
              <PageHeader.ContentPageActions menuButtonLabel="Mais ações" actions={pageActions} />
            }
          >
            <PageHeader.ContentText subtitle="Acompanhe chamados, prazos e execução técnica em um só lugar." />
          </PageHeader.Content>
        </PageHeader.Root>

        <main id="main-content" className="app-main" tabIndex={-1}>
          {hasFeedback && (
            <Grid className="app-feedback">
              <Column sm={4} md={8} lg={16}>
                <div className="feedback-stack">
                  {api.mode === 'local' && (
                    <InlineNotification
                      kind="info"
                      lowContrast
                      hideCloseButton
                      title="Modo local de desenvolvimento"
                      subtitle="Rodando fora do Google Apps Script: os dados de exemplo ficam apenas em memória. Publique no Apps Script para usar a planilha."
                    />
                  )}
                  {loadError && (
                    <div className="load-error">
                      <InlineNotification
                        kind="error"
                        lowContrast
                        title="Não foi possível carregar as ordens"
                        subtitle={loadError}
                        aria-label="Fechar notificação"
                        onCloseButtonClick={() => setLoadError(null)}
                      />
                      <Button
                        kind="tertiary"
                        renderIcon={Renew}
                        disabled={loading}
                        onClick={() => void loadOrders()}
                      >
                        Tentar novamente
                      </Button>
                    </div>
                  )}
                </div>
              </Column>
            </Grid>
          )}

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
                onEdit={openEdit}
                onDelete={requestDelete}
                onClearFilters={clearFilters}
              />
            </Column>
          </Grid>
        </main>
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
