import { useMemo } from 'react'
import { Column, Grid, Tag } from '@carbon/react'
import { Edit, TrashCan, WarningFilled } from '@carbon/icons-react'
import type {
  OrderAttachmentInput,
  OrderCommentInput,
  RequiredDocumentInput,
  ServiceOrder,
  UploadLink,
} from '../../types'
import { isOverdue } from '../../format'
import { PRIORITY_TAG, STATUS_TAG } from '../../orderTags'
import { AppFeedback } from '../layout/AppFeedback'
import { AppPageHeader, type AppPageAction, type AppPageBreadcrumb } from '../layout/AppPageHeader'
import { OrderAttachmentsSection } from './OrderAttachmentsSection'
import { OrderCommentsSection } from './OrderCommentsSection'
import { OrderDeadlinesSection } from './OrderDeadlinesSection'
import { OrderDetailState } from './OrderDetailState'
import { OrderDetailSummary } from './OrderDetailSummary'
import { OrderIdentifiersSection } from './OrderIdentifiersSection'
import { OrderInfoSection } from './OrderInfoSection'
import { RequiredDocumentsSection } from './RequiredDocumentsSection'

interface OrderDetailPageProps {
  order: ServiceOrder | null
  loading: boolean
  localMode: boolean
  loadError: string | null
  onRetry: () => void
  onDismissError: () => void
  onBack: () => void
  onEdit: (order: ServiceOrder) => void
  onDelete: (order: ServiceOrder) => void
  onUploadAttachment: (orderId: string, input: OrderAttachmentInput) => Promise<ServiceOrder>
  onRemoveAttachment: (
    orderId: string,
    attachmentId: string,
    attachmentName: string,
  ) => Promise<ServiceOrder>
  onAddComment: (orderId: string, input: OrderCommentInput) => Promise<ServiceOrder>
  onRemoveComment: (orderId: string, commentId: string) => Promise<ServiceOrder>
  onAddRequiredDocument: (orderId: string, input: RequiredDocumentInput) => Promise<ServiceOrder>
  onUploadRequiredDocumentFile: (
    orderId: string,
    documentId: string,
    input: OrderAttachmentInput,
  ) => Promise<ServiceOrder>
  onRemoveRequiredDocument: (orderId: string, documentId: string) => Promise<ServiceOrder>
  onGetUploadLink: (orderId: string, regenerate: boolean) => Promise<UploadLink>
}

export function OrderDetailPage({
  order,
  loading,
  localMode,
  loadError,
  onRetry,
  onDismissError,
  onBack,
  onEdit,
  onDelete,
  onUploadAttachment,
  onRemoveAttachment,
  onAddComment,
  onRemoveComment,
  onAddRequiredDocument,
  onUploadRequiredDocumentFile,
  onRemoveRequiredDocument,
  onGetUploadLink,
}: OrderDetailPageProps) {
  const overdue = order ? isOverdue(order) : false

  const actions = useMemo<AppPageAction[]>(() => {
    const items: AppPageAction[] = [
      {
        id: 'back',
        label: 'Voltar',
        kind: 'ghost',
        overflowLabel: 'Voltar para ordens',
        onClick: onBack,
      },
    ]

    if (order) {
      items.push(
        {
          id: 'delete',
          label: 'Excluir',
          icon: TrashCan,
          kind: 'danger--tertiary',
          overflowKind: 'danger',
          onClick: () => onDelete(order),
        },
        {
          id: 'edit',
          label: 'Editar',
          icon: Edit,
          kind: 'primary',
          onClick: () => onEdit(order),
        },
      )
    }

    return items
  }, [order, onBack, onEdit, onDelete])

  const breadcrumbs: AppPageBreadcrumb[] = [
    { label: 'Início', href: '#/ordens' },
    { label: 'Ordens de serviço', href: '#/ordens' },
    order
      ? { label: order.numeroOS, current: true }
      : { label: loading ? 'Detalhes da ordem' : 'Ordem não encontrada', current: true },
  ]

  const title = order ? order.numeroOS : loading ? 'Detalhes da ordem' : 'Ordem não encontrada'
  const subtitle = order
    ? `${order.cliente} · ${order.vendor}`
    : loading
      ? 'Carregando os dados da ordem de serviço...'
      : 'A ordem que você procura não existe ou foi excluída.'

  const contextualActions = order ? (
    <>
      <Tag type={STATUS_TAG[order.status]} size="md">
        {order.status}
      </Tag>
      <Tag type={PRIORITY_TAG[order.prioridade]} size="md">
        {order.prioridade}
      </Tag>
      {overdue && (
        <Tag type="red" size="md" renderIcon={WarningFilled}>
          Atrasada
        </Tag>
      )}
    </>
  ) : undefined

  return (
    <>
      <AppPageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={breadcrumbs}
        actions={actions}
        contextualActions={contextualActions}
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        <AppFeedback
          localMode={localMode}
          loadError={loadError}
          retrying={loading}
          onRetry={onRetry}
          onDismissError={onDismissError}
        />

        {!order ? (
          <OrderDetailState loading={loading} onBack={onBack} />
        ) : (
          <>
            <OrderDetailSummary order={order} />

            <Grid className="detail-lists-grid">
              <Column sm={4} md={8} lg={10}>
                <OrderInfoSection order={order} />
                <RequiredDocumentsSection
                  orderId={order.id}
                  status={order.status}
                  documents={order.documentosObrigatorios ?? []}
                  hasUploadLink={Boolean(order.tokenUploadExterno)}
                  onAdd={onAddRequiredDocument}
                  onUploadFile={onUploadRequiredDocumentFile}
                  onRemove={onRemoveRequiredDocument}
                  onGetUploadLink={onGetUploadLink}
                />
                <OrderAttachmentsSection
                  orderId={order.id}
                  attachments={order.anexos ?? []}
                  onUpload={onUploadAttachment}
                  onRemove={onRemoveAttachment}
                />
                <OrderCommentsSection
                  orderId={order.id}
                  comments={order.comentarios ?? []}
                  onAdd={onAddComment}
                  onRemove={onRemoveComment}
                />
              </Column>

              <Column sm={4} md={8} lg={6} className="detail-side-column">
                <OrderDeadlinesSection order={order} />
                <OrderIdentifiersSection order={order} />
              </Column>
            </Grid>
          </>
        )}
      </main>
    </>
  )
}
