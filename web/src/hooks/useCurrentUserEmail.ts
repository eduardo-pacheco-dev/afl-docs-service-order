import { useEffect, useState } from 'react'
import { api } from '../api'

let cachedEmail: string | null = null

async function resolveCurrentUserEmail(): Promise<string> {
  if (cachedEmail !== null) return cachedEmail

  try {
    cachedEmail = (await api.getCurrentUserEmail()).trim().toLowerCase()
    return cachedEmail
  } catch {
    return ''
  }
}

export function useCurrentUserEmail() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    void resolveCurrentUserEmail().then((resolvedEmail) => {
      if (!active) return
      setEmail(resolvedEmail)
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  return { email, loading }
}
