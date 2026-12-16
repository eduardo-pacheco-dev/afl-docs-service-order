import { Button, Column, Grid, InlineNotification } from '@carbon/react'
import { Renew } from '@carbon/icons-react'

interface AppFeedbackProps {
  localMode: boolean
  loadError: string | null
  retrying: boolean
  onRetry: () => void
  onDismissError: () => void
}

export function AppFeedback({
  localMode,
  loadError,
  retrying,
  onRetry,
  onDismissError,
}: AppFeedbackProps) {
  if (!localMode && !loadError) return null

  return (
    <Grid className="app-feedback">
      <Column sm={4} md={8} lg={16}>
        <div className="feedback-stack">
          {localMode && (
            <InlineNotification
              kind="info"
              lowContrast
              hideCloseButton
              title="Modo local de desenvolvimento"
              subtitle="Rodando fora do Google Apps Script: os dados de exemplo ficam apenas em memória. Publique no Apps Script para usar a planilha."
            />
          )}
          {loadError && (
            <div className="load-error">
              <InlineNotification
                kind="error"
                lowContrast
                title="Não foi possível carregar as ordens"
                subtitle={loadError}
                aria-label="Fechar notificação"
                onCloseButtonClick={onDismissError}
              />
              <Button kind="tertiary" renderIcon={Renew} disabled={retrying} onClick={onRetry}>
                Tentar novamente
              </Button>
            </div>
          )}
        </div>
      </Column>
    </Grid>
  )
}
