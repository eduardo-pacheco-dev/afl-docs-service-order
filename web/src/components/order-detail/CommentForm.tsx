import { useState, type FormEvent } from 'react'
import { Button, InlineLoading, InlineNotification, TextArea } from '@carbon/react'
import { AddComment } from '@carbon/icons-react'
import type { OrderCommentInput } from '../../types'
import { useCurrentUserEmail } from '../../hooks/useCurrentUserEmail'

interface CommentFormProps {
  submitting: boolean
  onSubmit: (input: OrderCommentInput) => Promise<boolean>
}

export function CommentForm({ submitting, onSubmit }: CommentFormProps) {
  const { email, loading } = useCurrentUserEmail()
  const [text, setText] = useState('')
  const [attempted, setAttempted] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setAttempted(true)

    if (!text.trim()) {
      document.getElementById('comment-text')?.focus()
      return
    }

    const success = await onSubmit({ texto: text.trim() })
    if (success) {
      setText('')
      setAttempted(false)
    }
  }

  if (loading) {
    return (
      <div className="attachments-status">
        <InlineLoading description="Identificando usuário..." />
      </div>
    )
  }

  if (!email) {
    return (
      <InlineNotification
        kind="warning"
        lowContrast
        hideCloseButton
        title="E-mail não identificado"
        subtitle="Não foi possível obter o e-mail da conta Google logada. Verifique se a implantação exige login com conta Google."
        className="attachments-notification"
      />
    )
  }

  return (
    <form className="comment-form" noValidate onSubmit={(event) => void handleSubmit(event)}>
      <p className="comment-form__identity">
        Comentando como <span className="comment-form__identity-email">{email}</span>
      </p>
      <TextArea
        id="comment-text"
        labelText="Comentário"
        placeholder="Escreva um comentário sobre a ordem de serviço..."
        rows={3}
        value={text}
        maxLength={2000}
        required
        invalid={attempted && !text.trim()}
        invalidText="Escreva um comentário."
        onChange={(event) => setText(event.target.value)}
      />
      <div className="comment-form__actions">
        <Button type="submit" renderIcon={AddComment} disabled={submitting}>
          {submitting ? 'Adicionando...' : 'Adicionar comentário'}
        </Button>
      </div>
    </form>
  )
}
