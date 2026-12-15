import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Column,
  ContainedList,
  ContainedListItem,
  FileUploaderDropContainer,
  Grid,
  InlineLoading,
  InlineNotification,
  Link,
  StructuredListBody,
  StructuredListCell,
  StructuredListHead,
  StructuredListRow,
  StructuredListWrapper,
  Tag,
  TextArea,
  TextInput,
  Tile,
} from '@carbon/react'
import {
  AddComment,
  Document,
  DocumentBlank,
  DocumentPdf,
  Download,
  Edit,
  Image as ImageIcon,
  Launch,
  Table as TableIcon,
  TrashCan,
  WarningFilled,
} from '@carbon/icons-react'
import type {
  OrderAttachment,
  OrderAttachmentInput,
  OrderComment,
  OrderCommentInput,
  ServiceOrder,
} from '../types'
import {
  errorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatFileSize,
  isOverdue,
} from '../format'
import { PRIORITY_TAG, STATUS_TAG } from '../orderTags'
import { AppFeedback } from './AppFeedback'
import { AppPageHeader, type AppPageAction, type AppPageBreadcrumb } from './AppPageHeader'

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024
const ACCEPTED_ATTACHMENT_EXTENSIONS = [
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
]
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
}
const ATTACHMENT_ACCEPT = [
  ...Object.values(MIME_BY_EXTENSION),
  ...ACCEPTED_ATTACHMENT_EXTENSIONS.map((extension) => `.${extension}`),
]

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
}

function commentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function attachmentExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

function attachmentIcon(attachment: OrderAttachment) {
  const extension = attachmentExtension(attachment.nome)
  if (extension === 'pdf' || attachment.tipo === 'application/pdf') return DocumentPdf
  if (attachment.tipo.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(extension)) {
    return ImageIcon
  }
  if (['xls', 'xlsx', 'csv'].includes(extension)) return TableIcon
  return Document
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}

function DetailText({ value, fallback = '—' }: { value: string; fallback?: string }) {
  if (!value) return <span className="detail-empty">{fallback}</span>
  return <span className="detail-text">{value}</span>
}

function DetailLongText({ value, fallback = '—' }: { value: string; fallback?: string }) {
  if (!value) return <span className="detail-empty">{fallback}</span>
  return <span className="detail-text detail-text--prewrap">{value}</span>
}

function DetailCode({ value }: { value: string }) {
  if (!value) return <span className="detail-empty">—</span>
  return <span className="cell-code detail-code">{value}</span>
}

function DeadlineValue({ order }: { order: ServiceOrder }) {
  if (!order.dataPrevista) {
    return <span className="detail-empty">Não informada</span>
  }

  if (isOverdue(order)) {
    return (
      <span className="deadline-late">
        <WarningFilled size={16} aria-hidden="true" />
        <span className="cds--visually-hidden">Em atraso: </span>
        {formatDate(order.dataPrevista)}
      </span>
    )
  }

  return <>{formatDate(order.dataPrevista)}</>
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
}: OrderDetailPageProps) {
  const [attachmentsBusy, setAttachmentsBusy] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null)
  const [attachmentError, setAttachmentError] = useState<string | null>(null)

  const [commentAuthor, setCommentAuthor] = useState('')
  const [commentText, setCommentText] = useState('')
  const [commentAttempted, setCommentAttempted] = useState(false)
  const [commentBusy, setCommentBusy] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)
  const [commentError, setCommentError] = useState<string | null>(null)

  useEffect(() => {
    setAttachmentError(null)
    setUploadStatus('')
    setAttachmentsBusy(false)
    setDeletingAttachmentId(null)
    setCommentAuthor('')
    setCommentText('')
    setCommentAttempted(false)
    setCommentBusy(false)
    setDeletingCommentId(null)
    setCommentError(null)
  }, [order?.id])

  // O TextInput do Carbon não aplica role="alert" à mensagem de erro (como o
  // TextArea faz). Marcamos a mensagem para que seja anunciada por leitores
  // de tela assim que aparecer.
  useEffect(() => {
    if (!commentAttempted) return
    document.getElementById('comment-author-error-msg')?.setAttribute('role', 'alert')
  }, [commentAttempted, commentAuthor])

  async function handleAddFiles(
    addedFiles: Array<File & { invalidFileType?: boolean }>,
  ): Promise<void> {
    if (!order || attachmentsBusy) return

    setAttachmentError(null)
    const problems: string[] = []
    const validFiles: File[] = []

    for (const file of addedFiles) {
      const extension = attachmentExtension(file.name)

      if (file.size > MAX_ATTACHMENT_BYTES) {
        problems.push(`"${file.name}": excede o limite de 5 MB.`)
        continue
      }
      if (file.size <= 0) {
        problems.push(`"${file.name}": arquivo vazio.`)
        continue
      }
      if (file.invalidFileType || !ACCEPTED_ATTACHMENT_EXTENSIONS.includes(extension)) {
        problems.push(`"${file.name}": tipo de arquivo não permitido.`)
        continue
      }

      validFiles.push(file)
    }

    if (validFiles.length > 0) {
      setAttachmentsBusy(true)
      try {
        for (let index = 0; index < validFiles.length; index++) {
          const file = validFiles[index]
          setUploadStatus(
            validFiles.length > 1
              ? `Enviando ${index + 1} de ${validFiles.length}: ${file.name}`
              : `Enviando ${file.name}...`,
          )

          try {
            const dataUrl = await readFileAsBase64(file)
            const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
            const extension = attachmentExtension(file.name)

            await onUploadAttachment(order.id, {
              nome: file.name,
              tipo: file.type || MIME_BY_EXTENSION[extension] || 'application/octet-stream',
              tamanho: file.size,
              conteudoBase64: base64,
            })
          } catch (error) {
            problems.push(`"${file.name}": ${errorMessage(error)}`)
          }
        }
      } finally {
        setAttachmentsBusy(false)
        setUploadStatus('')
      }
    }

    if (problems.length > 0) setAttachmentError(problems.join(' '))
  }

  async function handleRemoveAttachment(attachment: OrderAttachment): Promise<void> {
    if (!order || attachmentsBusy || deletingAttachmentId) return

    setAttachmentError(null)
    setDeletingAttachmentId(attachment.id)
    try {
      await onRemoveAttachment(order.id, attachment.id, attachment.nome)
    } catch (error) {
      setAttachmentError(errorMessage(error))
    } finally {
      setDeletingAttachmentId(null)
    }
  }

  async function handleAddComment(): Promise<void> {
    if (!order || commentBusy) return

    setCommentAttempted(true)
    setCommentError(null)

    if (!commentAuthor.trim()) {
      document.getElementById('comment-author')?.focus()
      return
    }
    if (!commentText.trim()) {
      document.getElementById('comment-text')?.focus()
      return
    }

    setCommentBusy(true)
    try {
      await onAddComment(order.id, {
        autor: commentAuthor.trim(),
        texto: commentText.trim(),
      })
      setCommentText('')
      setCommentAttempted(false)
    } catch (error) {
      setCommentError(errorMessage(error))
    } finally {
      setCommentBusy(false)
    }
  }

  async function handleRemoveComment(comment: OrderComment): Promise<void> {
    if (!order || commentBusy || deletingCommentId) return

    setCommentError(null)
    setDeletingCommentId(comment.id)
    try {
      await onRemoveComment(order.id, comment.id)
    } catch (error) {
      setCommentError(errorMessage(error))
    } finally {
      setDeletingCommentId(null)
    }
  }

  const overdue = order ? isOverdue(order) : false
  const attachments = order?.anexos ?? []
  const comments = order?.comentarios ?? []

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
  }, [order])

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

  const formattedValue = order ? formatCurrency(order.valor) : '—'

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
          loading ? (
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <Tile className="detail-loading">
                  <InlineLoading description="Carregando ordem de serviço..." />
                </Tile>
              </Column>
            </Grid>
          ) : (
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <Tile className="detail-empty-tile">
                  <div className="empty-state">
                    <DocumentBlank size={32} className="empty-state__icon" aria-hidden="true" />
                    <p className="empty-state__title">Ordem não encontrada</p>
                    <p className="empty-state__text">
                      A ordem que você procura não existe ou foi excluída. Volte para a lista para
                      escolher outra ordem.
                    </p>
                    <Button onClick={onBack}>Voltar para ordens</Button>
                  </div>
                </Tile>
              </Column>
            </Grid>
          )
        ) : (
          <>
            <Grid className="detail-summary-grid">
              <Column sm={2} md={4} lg={4}>
                <Tile className="detail-tile">
                  <span className="detail-tile__label">Status atual</span>
                  <div className="detail-tile__body">
                    <Tag type={STATUS_TAG[order.status]} size="md">
                      {order.status}
                    </Tag>
                  </div>
                </Tile>
              </Column>
              <Column sm={2} md={4} lg={4}>
                <Tile className="detail-tile">
                  <span className="detail-tile__label">Prioridade</span>
                  <div className="detail-tile__body">
                    <Tag type={PRIORITY_TAG[order.prioridade]} size="md">
                      {order.prioridade}
                    </Tag>
                  </div>
                </Tile>
              </Column>
              <Column sm={2} md={4} lg={4}>
                <Tile className="detail-tile">
                  <span className="detail-tile__label">Previsão de conclusão</span>
                  <div className="detail-tile__body">
                    {order.dataPrevista ? (
                      <>
                        <span
                          className={
                            overdue
                              ? 'detail-tile__value detail-tile__value--error'
                              : 'detail-tile__value'
                          }
                        >
                          {formatDate(order.dataPrevista)}
                        </span>
                        {overdue && (
                          <span className="deadline-late detail-tile__flag">
                            <WarningFilled size={16} aria-hidden="true" />
                            Em atraso
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="detail-tile__empty">Não informada</span>
                    )}
                  </div>
                </Tile>
              </Column>
              <Column sm={2} md={4} lg={4}>
                <Tile className="detail-tile">
                  <span className="detail-tile__label">Valor estimado</span>
                  <div className="detail-tile__body">
                    {formattedValue === '—' ? (
                      <span className="detail-tile__empty">Não informado</span>
                    ) : (
                      <span className="detail-tile__value">{formattedValue}</span>
                    )}
                  </div>
                </Tile>
              </Column>
            </Grid>

            <Grid className="detail-lists-grid">
              <Column sm={4} md={8} lg={10}>
                <section aria-labelledby="detail-info-heading" className="detail-section">
                  <h2 id="detail-info-heading" className="detail-section__title">
                    Informações do serviço
                  </h2>
                  <StructuredListWrapper
                    aria-label="Informações do serviço"
                    className="detail-list"
                  >
                    <StructuredListHead>
                      <StructuredListRow head>
                        <StructuredListCell head>Campo</StructuredListCell>
                        <StructuredListCell head>Detalhe</StructuredListCell>
                      </StructuredListRow>
                    </StructuredListHead>
                    <StructuredListBody>
                      <StructuredListRow>
                        <StructuredListCell>Cliente</StructuredListCell>
                        <StructuredListCell>
                          <DetailText value={order.cliente} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Vendor</StructuredListCell>
                        <StructuredListCell>
                          <DetailText value={order.vendor} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Descrição do serviço</StructuredListCell>
                        <StructuredListCell>
                          <DetailLongText value={order.descricao} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Observações</StructuredListCell>
                        <StructuredListCell>
                          <DetailLongText
                            value={order.observacoes}
                            fallback="Nenhuma observação registrada."
                          />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Responsável técnico</StructuredListCell>
                        <StructuredListCell>
                          <DetailText value={order.responsavel} fallback="Não atribuído" />
                        </StructuredListCell>
                      </StructuredListRow>
                    </StructuredListBody>
                  </StructuredListWrapper>

                  <p className="detail-meta">
                    {order.criadoEm && (
                      <>
                        Criada em{' '}
                        <span className="detail-meta__value">{formatDateTime(order.criadoEm)}</span>
                      </>
                    )}
                    {order.criadoEm && order.atualizadoEm && <span aria-hidden="true"> · </span>}
                    {order.atualizadoEm && (
                      <>
                        Última atualização em{' '}
                        <span className="detail-meta__value">
                          {formatDateTime(order.atualizadoEm)}
                        </span>
                      </>
                    )}
                  </p>
                </section>

                <section
                  aria-labelledby="detail-attachments-heading"
                  className="detail-section detail-attachments"
                >
                  <h2 id="detail-attachments-heading" className="detail-section__title">
                    Anexos <span className="detail-section__count">{attachments.length}</span>
                  </h2>

                  <Tile className="attachments-panel">
                    <div className="attachments-upload">
                      <FileUploaderDropContainer
                        id="order-attachments"
                        labelText="Arraste arquivos aqui ou clique para enviar"
                        multiple
                        accept={ATTACHMENT_ACCEPT}
                        maxFileSize={MAX_ATTACHMENT_BYTES}
                        disabled={attachmentsBusy || deletingAttachmentId !== null}
                        onAddFiles={(_event, { addedFiles }) => void handleAddFiles(addedFiles)}
                      />
                      <p className="attachments-helper">
                        PDF, imagens, documentos do Office, CSV ou TXT, até 5 MB por arquivo.
                      </p>
                    </div>

                    {attachmentError && (
                      <InlineNotification
                        kind="error"
                        lowContrast
                        title="Não foi possível concluir a ação"
                        subtitle={attachmentError}
                        className="attachments-notification"
                        aria-label="Fechar notificação"
                        onCloseButtonClick={() => setAttachmentError(null)}
                      />
                    )}

                    {attachmentsBusy && (
                      <div className="attachments-status">
                        <InlineLoading description={uploadStatus || 'Enviando anexo...'} />
                      </div>
                    )}

                    {attachments.length === 0 ? (
                      <p className="attachments-empty">Nenhum anexo enviado ainda.</p>
                    ) : (
                      <ContainedList
                        label="Arquivos enviados"
                        kind="on-page"
                        className="attachments-list"
                      >
                        {attachments.map((attachment) => {
                          const isLocal = attachment.url.startsWith('data:')
                          const AttachmentIcon = attachmentIcon(attachment)
                          const extension = attachmentExtension(attachment.nome)

                          return (
                            <ContainedListItem
                              key={attachment.id}
                              renderIcon={AttachmentIcon}
                              action={
                                <div className="attachment-actions">
                                  <Link
                                    href={attachment.url}
                                    target={isLocal ? undefined : '_blank'}
                                    rel={isLocal ? undefined : 'noopener noreferrer'}
                                    download={isLocal ? attachment.nome : undefined}
                                    renderIcon={isLocal ? Download : Launch}
                                    className="attachment-open"
                                    aria-label={
                                      isLocal
                                        ? `Baixar ${attachment.nome}`
                                        : `Abrir ${attachment.nome} em nova aba`
                                    }
                                  >
                                    {isLocal ? 'Baixar' : 'Abrir'}
                                  </Link>
                                  <Button
                                    kind="ghost"
                                    size="sm"
                                    hasIconOnly
                                    renderIcon={TrashCan}
                                    iconDescription={`Remover ${attachment.nome}`}
                                    tooltipPosition="left"
                                    disabled={
                                      attachmentsBusy || deletingAttachmentId === attachment.id
                                    }
                                    onClick={() => void handleRemoveAttachment(attachment)}
                                  />
                                </div>
                              }
                            >
                              <span className="attachment-name">{attachment.nome}</span>
                              <span className="attachment-meta">
                                {extension ? extension.toUpperCase() : 'ARQUIVO'} ·{' '}
                                {formatFileSize(attachment.tamanho)} · Enviado em{' '}
                                {formatDateTime(attachment.criadoEm)}
                              </span>
                            </ContainedListItem>
                          )
                        })}
                      </ContainedList>
                    )}
                  </Tile>
                </section>

                <section
                  aria-labelledby="detail-comments-heading"
                  className="detail-section detail-comments"
                >
                  <h2 id="detail-comments-heading" className="detail-section__title">
                    Comentários <span className="detail-section__count">{comments.length}</span>
                  </h2>

                  <Tile className="comments-panel">
                    <form
                      className="comment-form"
                      noValidate
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleAddComment()
                      }}
                    >
                      <TextInput
                        id="comment-author"
                        className="comment-form__author"
                        labelText="Autor"
                        placeholder="Seu nome"
                        value={commentAuthor}
                        maxLength={120}
                        required
                        invalid={commentAttempted && !commentAuthor.trim()}
                        invalidText="Informe seu nome."
                        onChange={(event) => setCommentAuthor(event.target.value)}
                      />
                      <TextArea
                        id="comment-text"
                        labelText="Comentário"
                        placeholder="Escreva um comentário sobre a ordem de serviço..."
                        rows={3}
                        value={commentText}
                        maxLength={2000}
                        required
                        invalid={commentAttempted && !commentText.trim()}
                        invalidText="Escreva um comentário."
                        onChange={(event) => setCommentText(event.target.value)}
                      />
                      <div className="comment-form__actions">
                        <Button type="submit" renderIcon={AddComment} disabled={commentBusy}>
                          {commentBusy ? 'Adicionando...' : 'Adicionar comentário'}
                        </Button>
                      </div>
                    </form>

                    {commentError && (
                      <InlineNotification
                        kind="error"
                        lowContrast
                        title="Não foi possível concluir a ação"
                        subtitle={commentError}
                        className="attachments-notification"
                        aria-label="Fechar notificação"
                        onCloseButtonClick={() => setCommentError(null)}
                      />
                    )}

                    {comments.length === 0 ? (
                      <p className="comments-empty">
                        Nenhum comentário ainda. Seja o primeiro a comentar.
                      </p>
                    ) : (
                      <ContainedList
                        label="Histórico de comentários"
                        kind="on-page"
                        className="comments-list"
                      >
                        {[...comments].reverse().map((comment) => (
                          <ContainedListItem
                            key={comment.id}
                            action={
                              <Button
                                kind="ghost"
                                size="sm"
                                hasIconOnly
                                renderIcon={TrashCan}
                                iconDescription={`Remover comentário de ${comment.autor}`}
                                tooltipPosition="left"
                                disabled={commentBusy || deletingCommentId === comment.id}
                                onClick={() => void handleRemoveComment(comment)}
                              />
                            }
                          >
                            <div className="comment-item">
                              <span className="comment-avatar" aria-hidden="true">
                                {commentInitials(comment.autor)}
                              </span>
                              <div className="comment-body">
                                <div className="comment-header">
                                  <span className="comment-author">{comment.autor}</span>
                                  <span className="comment-date">
                                    {formatDateTime(comment.criadoEm)}
                                  </span>
                                </div>
                                <p className="comment-text">{comment.texto}</p>
                              </div>
                            </div>
                          </ContainedListItem>
                        ))}
                      </ContainedList>
                    )}
                  </Tile>
                </section>
              </Column>

              <Column sm={4} md={8} lg={6} className="detail-side-column">
                <section aria-labelledby="detail-deadlines-heading" className="detail-section">
                  <h2 id="detail-deadlines-heading" className="detail-section__title">
                    Prazos
                  </h2>
                  <StructuredListWrapper aria-label="Prazos da ordem" className="detail-list">
                    <StructuredListHead>
                      <StructuredListRow head>
                        <StructuredListCell head>Etapa</StructuredListCell>
                        <StructuredListCell head>Data</StructuredListCell>
                      </StructuredListRow>
                    </StructuredListHead>
                    <StructuredListBody>
                      <StructuredListRow>
                        <StructuredListCell>Abertura</StructuredListCell>
                        <StructuredListCell>
                          {order.dataAbertura ? formatDate(order.dataAbertura) : '—'}
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Previsão de conclusão</StructuredListCell>
                        <StructuredListCell>
                          <DeadlineValue order={order} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Data de conclusão</StructuredListCell>
                        <StructuredListCell>
                          {order.dataConclusao ? (
                            formatDate(order.dataConclusao)
                          ) : (
                            <span className="detail-empty">
                              {order.status === 'Concluída' ? '—' : 'Não concluída'}
                            </span>
                          )}
                        </StructuredListCell>
                      </StructuredListRow>
                    </StructuredListBody>
                  </StructuredListWrapper>
                </section>

                <section aria-labelledby="detail-identifiers-heading" className="detail-section">
                  <h2 id="detail-identifiers-heading" className="detail-section__title">
                    Identificadores
                  </h2>
                  <StructuredListWrapper
                    aria-label="Identificadores da ordem"
                    className="detail-list"
                  >
                    <StructuredListHead>
                      <StructuredListRow head>
                        <StructuredListCell head>Identificador</StructuredListCell>
                        <StructuredListCell head>Valor</StructuredListCell>
                      </StructuredListRow>
                    </StructuredListHead>
                    <StructuredListBody>
                      <StructuredListRow>
                        <StructuredListCell>Nº OS</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.numeroOS} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>AFL Code</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.aflCode} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>OC</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.oc} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>OS</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.os} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>OS FAM entrega</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.osFamEntrega} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>OS FAM instalação</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.osFamInstalacao} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>Site ID</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.siteId} />
                        </StructuredListCell>
                      </StructuredListRow>
                      <StructuredListRow>
                        <StructuredListCell>End ID</StructuredListCell>
                        <StructuredListCell>
                          <DetailCode value={order.endId} />
                        </StructuredListCell>
                      </StructuredListRow>
                    </StructuredListBody>
                  </StructuredListWrapper>
                </section>
              </Column>
            </Grid>
          </>
        )}
      </main>
    </>
  )
}
