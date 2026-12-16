import { useEffect, useState, type FormEvent } from 'react'
import {
  Button,
  InlineLoading,
  InlineNotification,
  Link,
  Tag,
  TextInput,
  Tile,
} from '@carbon/react'
import { Add, Download, Launch, TrashCan, Upload } from '@carbon/icons-react'
import type {
  OrderAttachmentInput,
  RequiredDocument,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderStatus,
} from '../../types'
import { errorMessage, formatDateTime, formatFileSize } from '../../format'
import {
  ATTACHMENT_ACCEPT,
  attachmentTypeLabel,
  fileMimeType,
  isLocalAttachment,
  readFileAsBase64,
  validateAttachmentFiles,
} from '../../lib/attachments'
import { attachmentIcon } from './attachmentIcon'

interface RequiredDocumentsSectionProps {
  orderId: string
  status: ServiceOrderStatus
  documents: RequiredDocument[]
  onAdd: (orderId: string, input: RequiredDocumentInput) => Promise<ServiceOrder>
  onUploadFile: (
    orderId: string,
    documentId: string,
    input: OrderAttachmentInput,
  ) => Promise<ServiceOrder>
  onRemove: (orderId: string, documentId: string) => Promise<ServiceOrder>
}

export function RequiredDocumentsSection({
  orderId,
  status,
  documents,
  onAdd,
  onUploadFile,
  onRemove,
}: RequiredDocumentsSectionProps) {
  const [title, setTitle] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [error, setError] = useState<string | null>(null)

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

  function openFilePicker(documentId: string): void {
    document.getElementById(`required-document-file-${documentId}`)?.click()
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
            {documents.map((doc) => {
              const file = doc.arquivo
              const local = file ? isLocalAttachment(file.url) : false
              const FileIcon = file ? attachmentIcon(file) : null
              const inputId = `required-document-file-${doc.id}`

              return (
                <li key={doc.id} className="required-document">
                  <div className="required-document__header">
                    <div className="required-document__title-wrap">
                      <span className="required-document__title">{doc.titulo}</span>
                      <Tag type={file ? 'green' : 'gray'} size="sm">
                        {file ? 'Enviado' : 'Pendente'}
                      </Tag>
                    </div>
                    {!locked && (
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
                    )}
                  </div>

                  {file ? (
                    <div className="required-document__file">
                      <span className="required-document__file-info">
                        {FileIcon && (
                          <FileIcon
                            size={20}
                            className="required-document__file-icon"
                            aria-hidden="true"
                          />
                        )}
                        <span className="required-document__file-text">
                          <span className="required-document__file-name">{file.nome}</span>
                          <span className="required-document__file-meta">
                            {attachmentTypeLabel(file.nome)} · {formatFileSize(file.tamanho)} ·
                            Enviado em {formatDateTime(file.criadoEm)}
                          </span>
                        </span>
                      </span>
                      <div className="required-document__actions">
                        <Link
                          href={file.url}
                          target={local ? undefined : '_blank'}
                          rel={local ? undefined : 'noopener noreferrer'}
                          download={local ? file.nome : undefined}
                          renderIcon={local ? Download : Launch}
                          className="attachment-open"
                          aria-label={
                            local ? `Baixar ${file.nome}` : `Abrir ${file.nome} em nova aba`
                          }
                        >
                          {local ? 'Baixar' : 'Abrir'}
                        </Link>
                        {!locked && (
                          <Button
                            kind="tertiary"
                            size="sm"
                            renderIcon={Upload}
                            disabled={busy}
                            onClick={() => openFilePicker(doc.id)}
                          >
                            Substituir
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="required-document__pending">
                      <span className="required-document__pending-text">
                        Nenhum arquivo enviado.
                      </span>
                      {!locked && (
                        <Button
                          kind="tertiary"
                          size="sm"
                          renderIcon={Upload}
                          disabled={busy}
                          onClick={() => openFilePicker(doc.id)}
                        >
                          Enviar arquivo
                        </Button>
                      )}
                    </div>
                  )}

                  {!locked && (
                    <input
                      id={inputId}
                      type="file"
                      tabIndex={-1}
                      aria-label={`Arquivo do documento ${doc.titulo}`}
                      className="cds--visually-hidden required-document__file-input"
                      accept={ATTACHMENT_ACCEPT.join(',')}
                      onChange={(event) => {
                        const selected = event.target.files?.[0]
                        event.target.value = ''
                        if (selected) void handleFileSelected(doc, selected)
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Tile>
    </section>
  )
}
