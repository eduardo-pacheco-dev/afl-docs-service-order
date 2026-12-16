import type { ReactNode } from 'react'
import { Button, Link, Tag } from '@carbon/react'
import { Download, Launch, Upload } from '@carbon/icons-react'
import type { RequiredDocument } from '../../types'
import { formatDateTime, formatFileSize } from '../../format'
import { ATTACHMENT_ACCEPT, attachmentTypeLabel, isLocalAttachment } from '../../lib/attachments'
import { attachmentIcon } from './attachmentIcon'

interface RequiredDocumentUploadItemProps {
  doc: RequiredDocument
  locked: boolean
  disabled: boolean
  onSelectFile: (doc: RequiredDocument, file: File) => void
  removeButton?: ReactNode
}

export function RequiredDocumentUploadItem({
  doc,
  locked,
  disabled,
  onSelectFile,
  removeButton,
}: RequiredDocumentUploadItemProps) {
  const file = doc.arquivo
  const local = file ? isLocalAttachment(file.url) : false
  const FileIcon = file ? attachmentIcon(file) : null
  const inputId = `required-document-file-${doc.id}`

  function openFilePicker(): void {
    document.getElementById(inputId)?.click()
  }

  return (
    <li className="required-document">
      <div className="required-document__header">
        <div className="required-document__title-wrap">
          <span className="required-document__title">{doc.titulo}</span>
          <Tag type={file ? 'green' : 'gray'} size="sm">
            {file ? 'Enviado' : 'Pendente'}
          </Tag>
        </div>
        {removeButton}
      </div>

      {file ? (
        <div className="required-document__file">
          <span className="required-document__file-info">
            {FileIcon && (
              <FileIcon size={20} className="required-document__file-icon" aria-hidden="true" />
            )}
            <span className="required-document__file-text">
              <span className="required-document__file-name">{file.nome}</span>
              <span className="required-document__file-meta">
                {attachmentTypeLabel(file.nome)} · {formatFileSize(file.tamanho)} · Enviado em{' '}
                {formatDateTime(file.criadoEm)}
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
              aria-label={local ? `Baixar ${file.nome}` : `Abrir ${file.nome} em nova aba`}
            >
              {local ? 'Baixar' : 'Abrir'}
            </Link>
            {!locked && (
              <Button
                kind="tertiary"
                size="sm"
                renderIcon={Upload}
                disabled={disabled}
                onClick={openFilePicker}
              >
                Substituir
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="required-document__pending">
          <span className="required-document__pending-text">Nenhum arquivo enviado.</span>
          {!locked && (
            <Button
              kind="tertiary"
              size="sm"
              renderIcon={Upload}
              disabled={disabled}
              onClick={openFilePicker}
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
            if (selected) onSelectFile(doc, selected)
          }}
        />
      )}
    </li>
  )
}
