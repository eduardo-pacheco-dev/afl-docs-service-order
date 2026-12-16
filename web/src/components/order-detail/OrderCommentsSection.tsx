import { useEffect, useState } from 'react'
import { ContainedList, InlineNotification, Tile } from '@carbon/react'
import type { OrderComment, OrderCommentInput, ServiceOrder } from '../../types'
import { errorMessage } from '../../format'
import { newestCommentsFirst } from '../../lib/comments'
import { CommentForm } from './CommentForm'
import { CommentListItem } from './CommentListItem'

interface OrderCommentsSectionProps {
  orderId: string
  comments: OrderComment[]
  onAdd: (orderId: string, input: OrderCommentInput) => Promise<ServiceOrder>
  onRemove: (orderId: string, commentId: string) => Promise<ServiceOrder>
}

export function OrderCommentsSection({
  orderId,
  comments,
  onAdd,
  onRemove,
}: OrderCommentsSectionProps) {
  const [busy, setBusy] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setBusy(false)
    setDeletingId(null)
    setError(null)
  }, [orderId])

  async function handleAddComment(input: OrderCommentInput): Promise<boolean> {
    if (busy) return false

    setError(null)
    setBusy(true)
    try {
      await onAdd(orderId, input)
      return true
    } catch (addError) {
      setError(errorMessage(addError))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveComment(comment: OrderComment): Promise<void> {
    if (busy || deletingId) return

    setError(null)
    setDeletingId(comment.id)
    try {
      await onRemove(orderId, comment.id)
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section aria-labelledby="detail-comments-heading" className="detail-section detail-comments">
      <h2 id="detail-comments-heading" className="detail-section__title">
        Comentários <span className="detail-section__count">{comments.length}</span>
      </h2>

      <Tile className="comments-panel">
        <CommentForm key={orderId} submitting={busy} onSubmit={handleAddComment} />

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

        {comments.length === 0 ? (
          <p className="comments-empty">Nenhum comentário ainda. Seja o primeiro a comentar.</p>
        ) : (
          <ContainedList label="Histórico de comentários" kind="on-page" className="comments-list">
            {newestCommentsFirst(comments).map((comment) => (
              <CommentListItem
                key={comment.id}
                comment={comment}
                disabled={busy || deletingId === comment.id}
                onRemove={(item) => void handleRemoveComment(item)}
              />
            ))}
          </ContainedList>
        )}
      </Tile>
    </section>
  )
}
