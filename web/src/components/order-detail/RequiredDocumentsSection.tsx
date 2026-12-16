import { useEffect, useState, type FormEvent } from 'react'
import { Button, InlineLoading, InlineNotification, Link, TextInput, Tile } from '@carbon/react'
import { Add, Copy, Launch, Link as LinkIcon, Renew, TrashCan } from '@carbon/icons-react'
import type {
  OrderAttachmentInput,
  RequiredDocument,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderStatus,
  UploadLink,
} from '../../types'
import { errorMessage } from '../../format'
import { fileMimeType, readFileAsBase64, validateAttachmentFiles } from '../../lib/attachments'
import { RequiredDocumentUploadItem } from './RequiredDocumentUploadItem'

interface RequiredDocumentsSectionProps {
  orderId: string
  status: ServiceOrderStatus
  documents: RequiredDocument[]
  hasUploadLink: boolean
  onAdd: (orderId: string, input: RequiredDocumentInput) => Promise<ServiceOrder>
  onUploadFile: (
    orderId: string,
    documentId: string,
    input: OrderAttachmentInput,
  ) => Promise<ServiceOrder>
  onRemove: (orderId: string, documentId: string) => Promise<ServiceOrder>
  onGetUploadLink: (orderId: string, regenerate: boolean) => Promise<UploadLink>
}

export function RequiredDocumentsSection({
  orderId,
  status,
  documents,
  hasUploadLink,
  onAdd,
  onUploadFile,
  onRemove,
  onGetUploadLink,
}: RequiredDocumentsSectionProps) {
  const [title, setTitle] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState<UploadLink | null>(null)
  const [linkBusy, setLinkBusy] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState('')

  useEffect(() => {
    setTitle('')
    setAttempted(false)
    setBusy(false)
    setStatusText('')
    setError(null)
    setLink(null)
    setLinkBusy(false)
    setCopyFeedback('')
  }, [orderId])

  const locked = status === 'Concluída'
  const uploaded = documents.filter((doc) => doc.arquivo !== null).length
  const countLabel = documents.length === 0 ? '0' : `${uploaded}/${documents.length}`
  const normalizedTitle = title.trim()
  const duplicateTitle =
    normalizedTitle.length > 0 &&
    documents.some((doc) => doc.titulo.trim().toLowerCase() === normalizedTitle.toLowerCase())
  const titleInvalid = attempted && (!normalizedTitle || duplicateTitle)
  const titleInvalidText = duplicateTitle
    ? 'Já existe um documento obrigatório com este título.'
    : 'Informe o título do documento.'

  // O TextInput do Carbon não aplica role="alert" à mensagem de erro.
  useEffect(() => {
    if (!titleInvalid) return
    document.getElementById('required-document-title-error-msg')?.setAttribute('role', 'alert')
  }, [titleInvalid, title])

  async function handleAdd(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (locked || busy) return

    setAttempted(true)
    setError(null)
    if (!normalizedTitle || duplicateTitle) {
      document.getElementById('required-document-title')?.focus()
      return
    }

    setBusy(true)
    setStatusText('Adicionando documento...')
    try {
      await onAdd(orderId, { titulo: normalizedTitle })
      setTitle('')
      setAttempted(false)
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setBusy(false)
      setStatusText('')
    }
  }

  async function handleFileSelected(doc: RequiredDocument, file: File): Promise<void> {
    if (locked || busy) return

    setError(null)
    const { validFiles, problems } = validateAttachmentFiles([file])
    if (validFiles.length === 0) {
      if (problems.length > 0) setError(problems.join(' '))
      return
    }

    setBusy(true)
    setStatusText(`Enviando arquivo de "${doc.titulo}"...`)
    try {
      const dataUrl = await readFileAsBase64(file)
      await onUploadFile(orderId, doc.id, {
        nome: file.name,
        tipo: fileMimeType(file),
        tamanho: file.size,
        conteudoBase64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      })
    } catch (uploadError) {
      setError(errorMessage(uploadError))
    } finally {
      setBusy(false)
      setStatusText('')
    }
  }

  async function handleRemove(doc: RequiredDocument): Promise<void> {
    if (locked || busy) return

    setError(null)
    setBusy(true)
    setStatusText(`Removendo "${doc.titulo}"...`)
    try {
      await onRemove(orderId, doc.id)
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setBusy(false)
      setStatusText('')
    }
  }

  async function handleGetLink(regenerate: boolean): Promise<void> {
    if (linkBusy) return

    setError(null)
    setCopyFeedback('')
    setLinkBusy(true)
    try {
      setLink(await onGetUploadLink(orderId, regenerate))
    } catch (linkError) {
      setError(errorMessage(linkError))
    } finally {
      setLinkBusy(false)
    }
  }

  async function handleCopyLink(): Promise<void> {
    if (!link) return

    try {
      await navigator.clipboard.writeText(link.url)
      setCopyFeedback('Link copiado!')
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o link e copie manualmente.')
    }
  }

  return (
    <section
      aria-labelledby="detail-required-documents-heading"
      className="detail-section detail-required-documents"
    >
      <h2 id="detail-required-documents-heading" className="detail-section__title">
        Documentos para conclusão <span className="detail-section__count">{countLabel}</span>
      </h2>

      <Tile className="required-documents-panel">
        <p className="required-documents-helper">
          {locked
            ? 'Documentos bloqueados após a conclusão da OS. Reabra a OS para alterar.'
            : 'Adicione os documentos obrigatórios com um título e envie um arquivo em cada um. A OS só pode ser concluída quando todos estiverem enviados.'}
        </p>

        {!locked && (
          <div className="upload-link-block">
            <div className="upload-link-block__header">
              <div>
                <h3 className="upload-link-block__title">Link externo para upload</h3>
                <p className="required-documents-helper">
                  Compartilhe com o responsável para enviar os arquivos sem acessar o restante do
                  app.
                </p>
              </div>
              {!link && (
                <Button
                  kind="tertiary"
                  renderIcon={LinkIcon}
                  disabled={linkBusy}
                  onClick={() => void handleGetLink(false)}
                >
                  {linkBusy
                    ? 'Gerando...'
                    : hasUploadLink
                      ? 'Exibir link externo'
                      : 'Gerar link externo'}
                </Button>
              )}
            </div>

            {link && (
              <div className="upload-link-block__content">
                <TextInput
                  id="upload-link-url"
                  labelText="Link externo"
                  value={link.url}
                  readOnly
                  onClick={(event) => (event.currentTarget as HTMLInputElement).select()}
                />
                <div className="upload-link-block__actions">
                  <Button
                    kind="primary"
                    size="sm"
                    renderIcon={Copy}
                    onClick={() => void handleCopyLink()}
                  >
                    Copiar link
                  </Button>
                  <Link
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    renderIcon={Launch}
                    className="upload-link-block__open"
                  >
                    Abrir link
                  </Link>
                  <Button
                    kind="ghost"
                    size="sm"
                    renderIcon={Renew}
                    disabled={linkBusy}
                    onClick={() => void handleGetLink(true)}
                  >
                    {linkBusy ? 'Gerando...' : 'Gerar novo link'}
                  </Button>
                  {copyFeedback && (
                    <span className="upload-link-block__feedback" role="status">
                      {copyFeedback}
                    </span>
                  )}
                </div>
                <p className="upload-link-block__hint">
                  Gerar um novo link invalida o link anterior.
                </p>
              </div>
            )}
          </div>
        )}

        {!locked && (
          <form
            className="required-document-form"
            noValidate
            onSubmit={(event) => void handleAdd(event)}
          >
            <TextInput
              id="required-document-title"
              className="required-document-form__title"
              labelText="Título do documento"
              placeholder="Ex.: Relatório técnico"
              value={title}
              maxLength={120}
              invalid={titleInvalid}
              invalidText={titleInvalidText}
              onChange={(event) => setTitle(event.target.value)}
            />
            <Button type="submit" renderIcon={Add} disabled={busy}>
              Adicionar documento
            </Button>
          </form>
        )}

        {error && (
          <InlineNotification
            kind="error"
            lowContrast
            title="Não foi possível concluir a ação"
            subtitle={error}
            className="attachments-notification"
            aria-label="Fechar notificação"
            onCloseButtonClick={() => setError(null)}
          />
        )}

        {busy && (
          <div className="attachments-status">
            <InlineLoading description={statusText || 'Processando...'} />
          </div>
        )}

        {documents.length === 0 ? (
          <p className="required-documents-empty">
            {locked
              ? 'Nenhum documento obrigatório registrado.'
              : 'Nenhum documento obrigatório adicionado. Adicione ao menos um para permitir a conclusão da OS.'}
          </p>
        ) : (
          <ul className="required-documents-list">
            {documents.map((doc) => (
              <RequiredDocumentUploadItem
                key={doc.id}
                doc={doc}
                locked={locked}
                disabled={busy}
                onSelectFile={(item, file) => void handleFileSelected(item, file)}
                removeButton={
                  !locked ? (
                    <Button
                      kind="ghost"
                      size="sm"
                      hasIconOnly
                      renderIcon={TrashCan}
                      iconDescription={`Remover documento ${doc.titulo}`}
                      tooltipPosition="left"
                      disabled={busy}
                      onClick={() => void handleRemove(doc)}
                    />
                  ) : undefined
                }
              />
            ))}
          </ul>
        )}
      </Tile>
    </section>
  )
}
