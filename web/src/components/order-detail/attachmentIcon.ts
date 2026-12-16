import { Document, DocumentPdf, Image as ImageIcon, Table as TableIcon } from '@carbon/icons-react'
import type { OrderAttachment } from '../../types'
import { attachmentExtension } from '../../lib/attachments'

export function attachmentIcon(attachment: OrderAttachment) {
  const extension = attachmentExtension(attachment.nome)
  if (extension === 'pdf' || attachment.tipo === 'application/pdf') return DocumentPdf
  if (attachment.tipo.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(extension)) {
    return ImageIcon
  }
  if (['xls', 'xlsx', 'csv'].includes(extension)) return TableIcon
  return Document
}
