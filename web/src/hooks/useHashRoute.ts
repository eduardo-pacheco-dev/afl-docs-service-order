import { useCallback, useEffect, useState } from 'react'

export type Route =
  { name: 'list' } | { name: 'detail'; orderId: string } | { name: 'upload'; token: string }

const LIST_ROUTE: Route = { name: 'list' }

function parseRouteFromHash(hash: string): Route | null {
  if (hash === '#/ordens' || hash === '#/ordens/') return LIST_ROUTE

  const detailMatch = /^#\/ordens\/([^/?#]+)\/?$/.exec(hash)
  if (detailMatch) {
    try {
      return { name: 'detail', orderId: decodeURIComponent(detailMatch[1]) }
    } catch {
      return LIST_ROUTE
    }
  }

  const uploadMatch = /^#\/upload\/([^/?#]+)\/?$/.exec(hash)
  if (uploadMatch) {
    try {
      return { name: 'upload', token: decodeURIComponent(uploadMatch[1]) }
    } catch {
      return { name: 'upload', token: uploadMatch[1] }
    }
  }

  return null
}

function scrollAppToTop(): void {
  document.querySelector('.app-scroll')?.scrollTo({ top: 0 })
}

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(
    () => parseRouteFromHash(window.location.hash) ?? LIST_ROUTE,
  )

  useEffect(() => {
    function handleHashChange(): void {
      const hash = window.location.hash
      // O SkipToContent usa #main-content; não é uma rota da aplicação.
      if (hash === '#main-content') return
      setRoute(parseRouteFromHash(hash) ?? LIST_ROUTE)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    scrollAppToTop()
  }, [route])

  const navigateToList = useCallback(() => {
    const hash = window.location.hash
    if (hash === '#/ordens' || hash === '' || hash === '#/') {
      scrollAppToTop()
      return
    }
    setRoute(LIST_ROUTE)
    window.location.hash = '#/ordens'
  }, [])

  const navigateToDetail = useCallback((orderId: string) => {
    window.location.hash = `#/ordens/${encodeURIComponent(orderId)}`
  }, [])

  return { route, navigateToList, navigateToDetail }
}
