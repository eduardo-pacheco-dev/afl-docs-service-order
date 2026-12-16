export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

export const ACCEPTED_ATTACHMENT_EXTENSIONS = [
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

export const ATTACHMENT_ACCEPT = [
  ...Object.values(MIME_BY_EXTENSION),
  ...ACCEPTED_ATTACHMENT_EXTENSIONS.map((extension) => `.${extension}`),
]

export interface AttachmentValidationResult {
  validFiles: File[]
  problems: string[]
}

export function attachmentExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

export function attachmentTypeLabel(name: string): string {
  const extension = attachmentExtension(name)
  return extension ? extension.toUpperCase() : 'ARQUIVO'
}

export function isLocalAttachment(url: string): boolean {
  return url.startsWith('data:')
}

export function fileMimeType(file: File): string {
  return (
    file.type || MIME_BY_EXTENSION[attachmentExtension(file.name)] || 'application/octet-stream'
  )
}

export function validateAttachmentFiles(
  files: Array<File & { invalidFileType?: boolean }>,
): AttachmentValidationResult {
  const validFiles: File[] = []
  const problems: string[] = []

  for (const file of files) {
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

  return { validFiles, problems }
}

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}
