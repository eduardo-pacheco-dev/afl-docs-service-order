import { useCallback, useState } from 'react'
import { api } from './api'
import { errorMessage } from './format'
import { useHashRoute } from './hooks/useHashRoute'
import { useOrders } from './hooks/useOrders'
import { useToast } from './hooks/useToast'
import type {
  OrderAttachmentInput,
  OrderCommentInput,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderInput,
} from './types'
import { OrderDetailPage } from './components/order-detail/OrderDetailPage'
import { DeleteOrderModal } from './components/orders/DeleteOrderModal'
import { OrderFormModal } from './components/orders/OrderFormModal'
import { OrdersPage } from './components/orders/OrdersPage'
import { AppHeader } from './components/layout/AppHeader'
import { AppToast } from './components/layout/AppToast'
import { ExternalUploadPage } from './components/upload/ExternalUploadPage'

const LOCAL_MODE = api.mode === 'local'

function App() {
  const { route, navigateToList, navigateToDetail } = useHashRoute()
  const {
    orders,
    loading,
    loadError,
    dismissLoadError,
    loadOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    uploadAttachment,
    removeAttachment,
    addComment,
    removeComment,
    addRequiredDocument,
    uploadRequiredDocumentFile,
    removeRequiredDocument,
    getUploadLink,
  } = useOrders(route.name !== 'upload')
  const { toast, showToast, dismissToast } = useToast()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ServiceOrder | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState<ServiceOrder | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const handleRetry = useCallback(() => {
    void loadOrders()
  }, [loadOrders])

  const openCreate = useCallback(() => {
    setEditing(null)
    setFormOpen(true)
  }, [])

  const openEdit = useCallback((order: ServiceOrder) => {
    setEditing(order)
    setFormOpen(true)
  }, [])

  const openDetail = useCallback(
    (order: ServiceOrder) => {
      navigateToDetail(order.id)
    },
    [navigateToDetail],
  )

  const closeForm = useCallback(() => {
    if (!saving) setFormOpen(false)
  }, [saving])

  const handleSubmit = useCallback(
    async (input: ServiceOrderInput): Promise<void> => {
      if (saving) return

      setSaving(true)
      try {
        if (editing) {
          const updated = await updateOrder(editing.id, input)
          showToast({ kind: 'success', title: 'Ordem atualizada', subtitle: updated.numeroOS })
        } else {
          const created = await createOrder(input)
          showToast({ kind: 'success', title: 'Ordem criada', subtitle: created.numeroOS })
        }
        setFormOpen(false)
      } catch (error) {
        showToast({
          kind: 'error',
          title: 'Não foi possível salvar',
          subtitle: errorMessage(error),
        })
      } finally {
        setSaving(false)
      }
    },
    [saving, editing, updateOrder, createOrder, showToast],
  )

  const requestDelete = useCallback((order: ServiceOrder) => {
    setDeleting(order)
    setDeleteOpen(true)
  }, [])

  const closeDelete = useCallback(() => {
    if (!deletingBusy) setDeleteOpen(false)
  }, [deletingBusy])

  const confirmDelete = useCallback(async (): Promise<void> => {
    if (!deleting || deletingBusy) return

    const removed = deleting
    setDeletingBusy(true)
    try {
      await deleteOrder(removed.id)
      showToast({ kind: 'success', title: 'Ordem excluída', subtitle: removed.numeroOS })
      setDeleteOpen(false)
      if (route.name === 'detail' && route.orderId === removed.id) navigateToList()
    } catch (error) {
      showToast({
        kind: 'error',
        title: 'Não foi possível excluir',
        subtitle: errorMessage(error),
      })
    } finally {
      setDeletingBusy(false)
    }
  }, [deleting, deletingBusy, deleteOrder, route, navigateToList, showToast])

  const handleUploadAttachment = useCallback(
    async (orderId: string, input: OrderAttachmentInput): Promise<ServiceOrder> => {
      const updated = await uploadAttachment(orderId, input)
      showToast({ kind: 'success', title: 'Anexo enviado', subtitle: input.nome })
      return updated
    },
    [uploadAttachment, showToast],
  )

  const handleRemoveAttachment = useCallback(
    async (
      orderId: string,
      attachmentId: string,
      attachmentName: string,
    ): Promise<ServiceOrder> => {
      const updated = await removeAttachment(orderId, attachmentId)
      showToast({ kind: 'success', title: 'Anexo removido', subtitle: attachmentName })
      return updated
    },
    [removeAttachment, showToast],
  )

  const handleAddComment = useCallback(
    async (orderId: string, input: OrderCommentInput): Promise<ServiceOrder> => {
      const updated = await addComment(orderId, input)
      showToast({ kind: 'success', title: 'Comentário adicionado', subtitle: updated.numeroOS })
      return updated
    },
    [addComment, showToast],
  )

  const handleRemoveComment = useCallback(
    async (orderId: string, commentId: string): Promise<ServiceOrder> => {
      const updated = await removeComment(orderId, commentId)
      showToast({ kind: 'success', title: 'Comentário removido', subtitle: updated.numeroOS })
      return updated
    },
    [removeComment, showToast],
  )

  const handleAddRequiredDocument = useCallback(
    async (orderId: string, input: RequiredDocumentInput): Promise<ServiceOrder> => {
      const updated = await addRequiredDocument(orderId, input)
      showToast({
        kind: 'success',
        title: 'Documento obrigatório adicionado',
        subtitle: input.titulo,
      })
      return updated
    },
    [addRequiredDocument, showToast],
  )

  const handleUploadRequiredDocumentFile = useCallback(
    async (
      orderId: string,
      documentId: string,
      input: OrderAttachmentInput,
    ): Promise<ServiceOrder> => {
      const updated = await uploadRequiredDocumentFile(orderId, documentId, input)
      showToast({ kind: 'success', title: 'Arquivo enviado', subtitle: input.nome })
      return updated
    },
    [uploadRequiredDocumentFile, showToast],
  )

  const handleRemoveRequiredDocument = useCallback(
    async (orderId: string, documentId: string): Promise<ServiceOrder> => {
      const updated = await removeRequiredDocument(orderId, documentId)
      showToast({
        kind: 'success',
        title: 'Documento obrigatório removido',
        subtitle: updated.numeroOS,
      })
      return updated
    },
    [removeRequiredDocument, showToast],
  )

  const handleGetUploadLink = useCallback(
    (orderId: string, regenerate: boolean) => getUploadLink(orderId, regenerate),
    [getUploadLink],
  )

  const selectedOrder =
    route.name === 'detail' ? (orders.find((order) => order.id === route.orderId) ?? null) : null
  const isExternalUpload = route.name === 'upload'

  return (
    <>
      <AppHeader onHome={isExternalUpload ? undefined : navigateToList} />

      <div className="app-scroll">
        {route.name === 'upload' ? (
          <ExternalUploadPage token={route.token} />
        ) : route.name === 'detail' ? (
          <OrderDetailPage
            order={selectedOrder}
            loading={loading}
            localMode={LOCAL_MODE}
            loadError={loadError}
            onRetry={handleRetry}
            onDismissError={dismissLoadError}
            onBack={navigateToList}
            onEdit={openEdit}
            onDelete={requestDelete}
            onUploadAttachment={handleUploadAttachment}
            onRemoveAttachment={handleRemoveAttachment}
            onAddComment={handleAddComment}
            onRemoveComment={handleRemoveComment}
            onAddRequiredDocument={handleAddRequiredDocument}
            onUploadRequiredDocumentFile={handleUploadRequiredDocumentFile}
            onRemoveRequiredDocument={handleRemoveRequiredDocument}
            onGetUploadLink={handleGetUploadLink}
          />
        ) : (
          <OrdersPage
            orders={orders}
            loading={loading}
            loadError={loadError}
            localMode={LOCAL_MODE}
            onRetry={handleRetry}
            onDismissError={dismissLoadError}
            onCreate={openCreate}
            onView={openDetail}
            onEdit={openEdit}
            onDelete={requestDelete}
          />
        )}
      </div>

      {!isExternalUpload && (
        <>
          <OrderFormModal
            open={formOpen}
            order={editing}
            saving={saving}
            onClose={closeForm}
            onSubmit={(input) => void handleSubmit(input)}
          />

          <DeleteOrderModal
            open={deleteOpen}
            order={deleting}
            busy={deletingBusy}
            onClose={closeDelete}
            onConfirm={() => void confirmDelete()}
          />

          <AppToast toast={toast} onDismiss={dismissToast} />
        </>
      )}
    </>
  )
}

export default App
