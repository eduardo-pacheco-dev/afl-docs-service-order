import { useEffect, useState } from 'react'
import {
  ContainedList,
  FileUploaderDropContainer,
  InlineLoading,
  InlineNotification,
  Tile,
} from '@carbon/react'
import type { OrderAttachment, OrderAttachmentInput, ServiceOrder } from '../../types'
import { errorMessage } from '../../format'
import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_BYTES,
  fileMimeType,
  readFileAsBase64,
  validateAttachmentFiles,
} from '../../lib/attachments'
import { AttachmentListItem } from './AttachmentListItem'

interface OrderAttachmentsSectionProps {
  orderId: string
  attachments: OrderAttachment[]
  onUpload: (orderId: string, input: OrderAttachmentInput) => Promise<ServiceOrder>
  onRemove: (orderId: string, attachmentId: string, attachmentName: string) => Promise<ServiceOrder>
}

export function OrderAttachmentsSection({
  orderId,
  attachments,
  onUpload,
  onRemove,
}: OrderAttachmentsSectionProps) {
  const [busy, setBusy] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setBusy(false)
    setUploadStatus('')
    setDeletingId(null)
    setError(null)
  }, [orderId])

  async function handleAddFiles(
    addedFiles: Array<File & { invalidFileType?: boolean }>,
  ): Promise<void> {
    if (busy) return

    setError(null)
    const { validFiles, problems } = validateAttachmentFiles(addedFiles)

    if (validFiles.length > 0) {
      setBusy(true)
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
            await onUpload(orderId, {
              nome: file.name,
              tipo: fileMimeType(file),
              tamanho: file.size,
              conteudoBase64: dataUrl.slice(dataUrl.indexOf(',') + 1),
            })
          } catch (uploadError) {
            problems.push(`"${file.name}": ${errorMessage(uploadError)}`)
          }
        }
      } finally {
        setBusy(false)
        setUploadStatus('')
      }
    }

    if (problems.length > 0) setError(problems.join(' '))
  }

  async function handleRemoveAttachment(attachment: OrderAttachment): Promise<void> {
    if (busy || deletingId) return

    setError(null)
    setDeletingId(attachment.id)
    try {
      await onRemove(orderId, attachment.id, attachment.nome)
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setDeletingId(null)
    }
  }

  return (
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
            disabled={busy || deletingId !== null}
            onAddFiles={(_event, { addedFiles }) => void handleAddFiles(addedFiles)}
          />
          <p className="attachments-helper">
            Arquivos complementares da OS. PDF, imagens, documentos do Office, CSV ou TXT, até 5 MB
            por arquivo.
          </p>
        </div>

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
            <InlineLoading description={uploadStatus || 'Enviando anexo...'} />
          </div>
        )}

        {attachments.length === 0 ? (
          <p className="attachments-empty">Nenhum anexo enviado ainda.</p>
        ) : (
          <ContainedList label="Arquivos enviados" kind="on-page" className="attachments-list">
            {attachments.map((attachment) => (
              <AttachmentListItem
                key={attachment.id}
                attachment={attachment}
                disabled={busy || deletingId === attachment.id}
                onRemove={(item) => void handleRemoveAttachment(item)}
              />
            ))}
          </ContainedList>
        )}
      </Tile>
    </section>
  )
}
