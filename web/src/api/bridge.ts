import type {
  OrderAttachmentInput,
  OrderCommentInput,
  OrdersApi,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderInput,
  UploadLink,
  UploadRequestView,
} from '../types'

interface ScriptRunner {
  withSuccessHandler(callback: (value: unknown) => void): ScriptRunner
  withFailureHandler(callback: (error: { message?: string }) => void): ScriptRunner
  [member: string]: unknown
}

declare global {
  interface Window {
    google?: {
      script?: {
        run?: ScriptRunner
      }
    }
  }
}

const SERVER_METHODS = {
  list: 'getServiceOrders',
  create: 'createServiceOrder',
  update: 'updateServiceOrder',
  remove: 'deleteServiceOrder',
  uploadAttachment: 'uploadServiceOrderAttachment',
  removeAttachment: 'deleteServiceOrderAttachment',
  currentUserEmail: 'getCurrentUserEmail',
  addComment: 'addServiceOrderComment',
  removeComment: 'deleteServiceOrderComment',
  addRequiredDocument: 'addServiceOrderRequiredDocument',
  uploadRequiredDocumentFile: 'uploadServiceOrderRequiredDocumentFile',
  removeRequiredDocument: 'deleteServiceOrderRequiredDocument',
  getUploadLink: 'getServiceOrderUploadLink',
  getUploadRequest: 'getServiceOrderUploadRequest',
  uploadRequiredDocumentFileByToken: 'uploadServiceOrderRequiredDocumentFileByToken',
} as const

function getRunner(): ScriptRunner | undefined {
  return window.google?.script?.run
}

export function isAppsScriptHost(): boolean {
  return Boolean(getRunner())
}

function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const runner = getRunner()

  if (!runner) {
    return Promise.reject(
      new Error(
        'A planilha está disponível somente quando a aplicação é aberta pela URL publicada do Apps Script.',
      ),
    )
  }

  return new Promise<T>((resolve, reject) => {
    const chained = runner
      .withSuccessHandler((value) => resolve(value as T))
      .withFailureHandler((error) =>
        reject(new Error(error?.message || 'Erro inesperado no servidor.')),
      )

    const serverFunction = chained[method]
    if (typeof serverFunction !== 'function') {
      reject(new Error(`Função do servidor não encontrada: ${method}.`))
      return
    }

    ;(serverFunction as (...params: unknown[]) => void).apply(chained, args)
  })
}

export const bridgeApi: OrdersApi = {
  mode: 'sheets',

  list() {
    return call<ServiceOrder[]>(SERVER_METHODS.list)
  },

  create(input: ServiceOrderInput) {
    return call<ServiceOrder>(SERVER_METHODS.create, input)
  },

  update(id: string, input: ServiceOrderInput) {
    return call<ServiceOrder>(SERVER_METHODS.update, id, input)
  },

  async remove(id: string) {
    await call<{ id: string }>(SERVER_METHODS.remove, id)
  },

  uploadAttachment(orderId: string, input: OrderAttachmentInput) {
    return call<ServiceOrder>(SERVER_METHODS.uploadAttachment, orderId, input)
  },

  removeAttachment(orderId: string, attachmentId: string) {
    return call<ServiceOrder>(SERVER_METHODS.removeAttachment, orderId, attachmentId)
  },

  getCurrentUserEmail() {
    return call<string>(SERVER_METHODS.currentUserEmail)
  },

  addComment(orderId: string, input: OrderCommentInput) {
    return call<ServiceOrder>(SERVER_METHODS.addComment, orderId, input)
  },

  removeComment(orderId: string, commentId: string) {
    return call<ServiceOrder>(SERVER_METHODS.removeComment, orderId, commentId)
  },

  addRequiredDocument(orderId: string, input: RequiredDocumentInput) {
    return call<ServiceOrder>(SERVER_METHODS.addRequiredDocument, orderId, input)
  },

  uploadRequiredDocumentFile(orderId: string, documentId: string, input: OrderAttachmentInput) {
    return call<ServiceOrder>(SERVER_METHODS.uploadRequiredDocumentFile, orderId, documentId, input)
  },

  removeRequiredDocument(orderId: string, documentId: string) {
    return call<ServiceOrder>(SERVER_METHODS.removeRequiredDocument, orderId, documentId)
  },

  getUploadLink(orderId: string, regenerate = false) {
    return call<UploadLink>(SERVER_METHODS.getUploadLink, orderId, regenerate)
  },

  getUploadRequest(token: string) {
    return call<UploadRequestView>(SERVER_METHODS.getUploadRequest, token)
  },

  uploadRequiredDocumentFileByToken(
    token: string,
    documentId: string,
    input: OrderAttachmentInput,
  ) {
    return call<UploadRequestView>(
      SERVER_METHODS.uploadRequiredDocumentFileByToken,
      token,
      documentId,
      input,
    )
  },
}
