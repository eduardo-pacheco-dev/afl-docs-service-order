import { useCallback, useEffect, useState } from 'react'
import { Column, Grid, InlineLoading, InlineNotification, Tag, Tile } from '@carbon/react'
import { DocumentBlank } from '@carbon/icons-react'
import { api } from '../../api'
import type { RequiredDocument, UploadRequestView } from '../../types'
import { errorMessage } from '../../format'
import { fileMimeType, readFileAsBase64, validateAttachmentFiles } from '../../lib/attachments'
import { STATUS_TAG } from '../../orderTags'
import { AppPageHeader, type AppPageAction, type AppPageBreadcrumb } from '../layout/AppPageHeader'
import { RequiredDocumentUploadItem } from '../order-detail/RequiredDocumentUploadItem'

const BREADCRUMBS: AppPageBreadcrumb[] = [{ label: 'Upload de documentos', current: true }]
const NO_ACTIONS: AppPageAction[] = []

interface ExternalUploadPageProps {
  token: string
}

export function ExternalUploadPage({ token }: ExternalUploadPageProps) {
  const [request, setRequest] = useState<UploadRequestView | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadRequest = useCallback(async (): Promise<void> => {
    setLoading(true)
    setLoadError(null)
    try {
      setRequest(await api.getUploadRequest(token))
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    setActionError(null)
    setSuccess(null)
    setBusy(false)
    setStatusText('')
    void loadRequest()
  }, [loadRequest])

  async function handleSelectFile(doc: RequiredDocument, file: File): Promise<void> {
    if (!request || request.status === 'Concluída' || busy) return

    setActionError(null)
    setSuccess(null)
    const { validFiles, problems } = validateAttachmentFiles([file])
    if (validFiles.length === 0) {
      if (problems.length > 0) setActionError(problems.join(' '))
      return
    }

    setBusy(true)
    setStatusText(`Enviando arquivo de "${doc.titulo}"...`)
    try {
      const dataUrl = await readFileAsBase64(file)
      const updated = await api.uploadRequiredDocumentFileByToken(token, doc.id, {
        nome: file.name,
        tipo: fileMimeType(file),
        tamanho: file.size,
        conteudoBase64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      })
      setRequest(updated)
      setSuccess(`${file.name} enviado em "${doc.titulo}".`)
    } catch (uploadError) {
      setActionError(errorMessage(uploadError))
    } finally {
      setBusy(false)
      setStatusText('')
    }
  }

  const locked = request?.status === 'Concluída'
  const title = request ? request.numeroOS : loading ? 'Upload de documentos' : 'Link inválido'
  const subtitle = request
    ? `${request.cliente} · ${request.vendor}`
    : loading
      ? 'Carregando solicitação de upload...'
      : 'Não foi possível validar este link de upload.'

  const contextualActions = request ? (
    <Tag type={STATUS_TAG[request.status]} size="md">
      {request.status}
    </Tag>
  ) : undefined

  const documents = request?.documentosObrigatorios ?? []
  const uploadedCount = documents.filter((doc) => doc.arquivo !== null).length

  return (
    <>
      <AppPageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={BREADCRUMBS}
        actions={NO_ACTIONS}
        contextualActions={contextualActions}
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        {loading ? (
          <Grid>
            <Column sm={4} md={8} lg={12}>
              <Tile className="detail-loading">
                <InlineLoading description="Carregando solicitação de upload..." />
              </Tile>
            </Column>
          </Grid>
        ) : !request ? (
          <Grid>
            <Column sm={4} md={8} lg={12}>
              <Tile className="detail-empty-tile">
                <div className="empty-state">
                  <DocumentBlank size={32} className="empty-state__icon" aria-hidden="true" />
                  <p className="empty-state__title">Link inválido ou expirado</p>
                  <p className="empty-state__text">
                    {loadError ||
                      'Este link de upload não é válido ou foi substituído. Solicite um novo link ao responsável pela OS.'}
                  </p>
                </div>
              </Tile>
            </Column>
          </Grid>
        ) : (
          <Grid>
            <Column sm={4} md={8} lg={12}>
              <Tile className="external-upload-panel">
                <p className="required-documents-helper">
                  {locked
                    ? 'Esta OS já foi concluída e não aceita novos arquivos.'
                    : 'Envie os arquivos abaixo para concluir a OS. Todos os documentos precisam ter um arquivo.'}
                </p>

                {actionError && (
                  <InlineNotification
                    kind="error"
                    lowContrast
                    title="Não foi possível concluir a ação"
                    subtitle={actionError}
                    className="attachments-notification"
                    aria-label="Fechar notificação"
                    onCloseButtonClick={() => setActionError(null)}
                  />
                )}

                {success && (
                  <InlineNotification
                    kind="success"
                    lowContrast
                    role="status"
                    title="Arquivo enviado"
                    subtitle={success}
                    className="attachments-notification"
                    aria-label="Fechar notificação"
                    onCloseButtonClick={() => setSuccess(null)}
                  />
                )}

                {busy && (
                  <div className="attachments-status">
                    <InlineLoading description={statusText || 'Enviando arquivo...'} />
                  </div>
                )}

                {documents.length === 0 ? (
                  <p className="required-documents-empty">
                    Nenhum documento obrigatório foi solicitado para esta OS. Aguarde o responsável
                    adicionar os documentos e compartilhar um novo link.
                  </p>
                ) : (
                  <>
                    <h2 className="detail-section__title">
                      Documentos solicitados{' '}
                      <span className="detail-section__count">
                        {uploadedCount}/{documents.length}
                      </span>
                    </h2>
                    <ul className="required-documents-list">
                      {documents.map((doc) => (
                        <RequiredDocumentUploadItem
                          key={doc.id}
                          doc={doc}
                          locked={locked}
                          disabled={busy}
                          onSelectFile={(item, file) => void handleSelectFile(item, file)}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </Tile>
            </Column>
          </Grid>
        )}
      </main>
    </>
  )
}
