import { Button, ContainedListItem, Link } from '@carbon/react'
import {
  Document,
  DocumentPdf,
  Download,
  Image as ImageIcon,
  Launch,
  Table as TableIcon,
  TrashCan,
} from '@carbon/icons-react'
import type { OrderAttachment } from '../../types'
import { formatDateTime, formatFileSize } from '../../format'
import { attachmentExtension, attachmentTypeLabel, isLocalAttachment } from '../../lib/attachments'

interface AttachmentListItemProps {
  attachment: OrderAttachment
  disabled: boolean
  onRemove: (attachment: OrderAttachment) => void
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

export function AttachmentListItem({ attachment, disabled, onRemove }: AttachmentListItemProps) {
  const local = isLocalAttachment(attachment.url)
  const AttachmentIcon = attachmentIcon(attachment)

  return (
    <ContainedListItem
      renderIcon={AttachmentIcon}
      action={
        <div className="attachment-actions">
          <Link
            href={attachment.url}
            target={local ? undefined : '_blank'}
            rel={local ? undefined : 'noopener noreferrer'}
            download={local ? attachment.nome : undefined}
            renderIcon={local ? Download : Launch}
            className="attachment-open"
            aria-label={
              local ? `Baixar ${attachment.nome}` : `Abrir ${attachment.nome} em nova aba`
            }
          >
            {local ? 'Baixar' : 'Abrir'}
          </Link>
          <Button
            kind="ghost"
            size="sm"
            hasIconOnly
            renderIcon={TrashCan}
            iconDescription={`Remover ${attachment.nome}`}
            tooltipPosition="left"
            disabled={disabled}
            onClick={() => onRemove(attachment)}
          />
        </div>
      }
    >
      <span className="attachment-name">{attachment.nome}</span>
      <span className="attachment-meta">
        {attachmentTypeLabel(attachment.nome)} · {formatFileSize(attachment.tamanho)} · Enviado em{' '}
        {formatDateTime(attachment.criadoEm)}
      </span>
    </ContainedListItem>
  )
}
