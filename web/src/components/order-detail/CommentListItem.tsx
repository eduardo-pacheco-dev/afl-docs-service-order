import { Button, ContainedListItem } from '@carbon/react'
import { TrashCan } from '@carbon/icons-react'
import type { OrderComment } from '../../types'
import { formatDateTime } from '../../format'
import { commentInitials } from '../../lib/comments'

interface CommentListItemProps {
  comment: OrderComment
  disabled: boolean
  onRemove: (comment: OrderComment) => void
}

export function CommentListItem({ comment, disabled, onRemove }: CommentListItemProps) {
  return (
    <ContainedListItem
      action={
        <Button
          kind="ghost"
          size="sm"
          hasIconOnly
          renderIcon={TrashCan}
          iconDescription={`Remover comentário de ${comment.autor}`}
          tooltipPosition="left"
          disabled={disabled}
          onClick={() => onRemove(comment)}
        />
      }
    >
      <div className="comment-item">
        <span className="comment-avatar" aria-hidden="true">
          {commentInitials(comment.autor)}
        </span>
        <div className="comment-body">
          <div className="comment-header">
            <span className="comment-author">{comment.autor}</span>
            <span className="comment-date">{formatDateTime(comment.criadoEm)}</span>
          </div>
          <p className="comment-text">{comment.texto}</p>
        </div>
      </div>
    </ContainedListItem>
  )
}
