import { Header, HeaderName, SkipToContent } from '@carbon/react'

interface AppHeaderProps {
  onHome?: () => void
}

export function AppHeader({ onHome }: AppHeaderProps) {
  return (
    <>
      <SkipToContent />
      <Header aria-label="AFL Ordens de Serviço">
        <HeaderName
          href="#"
          prefix="AFL"
          onClick={(event) => {
            event.preventDefault()
            onHome?.()
          }}
        >
          Ordens de Serviço
        </HeaderName>
      </Header>
    </>
  )
}
