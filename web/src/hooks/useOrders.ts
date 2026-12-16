import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { errorMessage } from '../format'
import type {
  OrderAttachmentInput,
  OrderCommentInput,
  RequiredDocumentInput,
  ServiceOrder,
  ServiceOrderInput,
  UploadLink,
} from '../types'

export function useOrders(autoLoad = true) {
  const [orders, setOrders] = useState<ServiceOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadOrders = useCallback(async (): Promise<void> => {
    setLoading(true)
    setLoadError(null)
    try {
      setOrders(await api.list())
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!autoLoad) return
    void loadOrders()
  }, [autoLoad, loadOrders])

  const replaceOrder = useCallback((updated: ServiceOrder) => {
    setOrders((previous) => previous.map((order) => (order.id === updated.id ? updated : order)))
  }, [])

  const createOrder = useCallback(async (input: ServiceOrderInput): Promise<ServiceOrder> => {
    const created = await api.create(input)
    setOrders((previous) => [created, ...previous])
    return created
  }, [])

  const updateOrder = useCallback(
    async (id: string, input: ServiceOrderInput): Promise<ServiceOrder> => {
      const updated = await api.update(id, input)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const deleteOrder = useCallback(async (id: string): Promise<void> => {
    await api.remove(id)
    setOrders((previous) => previous.filter((order) => order.id !== id))
  }, [])

  const uploadAttachment = useCallback(
    async (orderId: string, input: OrderAttachmentInput): Promise<ServiceOrder> => {
      const updated = await api.uploadAttachment(orderId, input)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const removeAttachment = useCallback(
    async (orderId: string, attachmentId: string): Promise<ServiceOrder> => {
      const updated = await api.removeAttachment(orderId, attachmentId)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const addComment = useCallback(
    async (orderId: string, input: OrderCommentInput): Promise<ServiceOrder> => {
      const updated = await api.addComment(orderId, input)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const removeComment = useCallback(
    async (orderId: string, commentId: string): Promise<ServiceOrder> => {
      const updated = await api.removeComment(orderId, commentId)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const addRequiredDocument = useCallback(
    async (orderId: string, input: RequiredDocumentInput): Promise<ServiceOrder> => {
      const updated = await api.addRequiredDocument(orderId, input)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const uploadRequiredDocumentFile = useCallback(
    async (
      orderId: string,
      documentId: string,
      input: OrderAttachmentInput,
    ): Promise<ServiceOrder> => {
      const updated = await api.uploadRequiredDocumentFile(orderId, documentId, input)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const removeRequiredDocument = useCallback(
    async (orderId: string, documentId: string): Promise<ServiceOrder> => {
      const updated = await api.removeRequiredDocument(orderId, documentId)
      replaceOrder(updated)
      return updated
    },
    [replaceOrder],
  )

  const getUploadLink = useCallback(
    (orderId: string, regenerate = false): Promise<UploadLink> =>
      api.getUploadLink(orderId, regenerate),
    [],
  )

  const dismissLoadError = useCallback(() => setLoadError(null), [])

  return {
    orders,
    loading,
    loadError,
    dismissLoadError,
    loadOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    uploadAttachment,
    removeAttachment,
    addComment,
    removeComment,
    addRequiredDocument,
    uploadRequiredDocumentFile,
    removeRequiredDocument,
    getUploadLink,
  }
}
