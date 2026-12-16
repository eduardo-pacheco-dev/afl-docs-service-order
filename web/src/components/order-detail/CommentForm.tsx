import { useEffect, useState, type FormEvent } from 'react'
import { Button, TextArea, TextInput } from '@carbon/react'
import { AddComment } from '@carbon/icons-react'
import type { OrderCommentInput } from '../../types'

interface CommentFormProps {
  submitting: boolean
  onSubmit: (input: OrderCommentInput) => Promise<boolean>
}

export function CommentForm({ submitting, onSubmit }: CommentFormProps) {
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [attempted, setAttempted] = useState(false)

  // O TextInput do Carbon não aplica role="alert" à mensagem de erro (como o
  // TextArea faz). Marcamos a mensagem para que seja anunciada por leitores
  // de tela assim que aparecer.
  useEffect(() => {
    if (!attempted) return
    document.getElementById('comment-author-error-msg')?.setAttribute('role', 'alert')
  }, [attempted, author])

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setAttempted(true)

    if (!author.trim()) {
      document.getElementById('comment-author')?.focus()
      return
    }
    if (!text.trim()) {
      document.getElementById('comment-text')?.focus()
      return
    }

    const success = await onSubmit({ autor: author.trim(), texto: text.trim() })
    if (success) {
      setText('')
      setAttempted(false)
    }
  }

  return (
    <form className="comment-form" noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextInput
        id="comment-author"
        className="comment-form__author"
        labelText="Autor"
        placeholder="Seu nome"
        value={author}
        maxLength={120}
        required
        invalid={attempted && !author.trim()}
        invalidText="Informe seu nome."
        onChange={(event) => setAuthor(event.target.value)}
      />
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
