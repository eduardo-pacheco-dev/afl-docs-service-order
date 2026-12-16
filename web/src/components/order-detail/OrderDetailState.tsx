import { Button, Column, Grid, InlineLoading, Tile } from '@carbon/react'
import { DocumentBlank } from '@carbon/icons-react'

interface OrderDetailStateProps {
  loading: boolean
  onBack: () => void
}

export function OrderDetailState({ loading, onBack }: OrderDetailStateProps) {
  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        {loading ? (
          <Tile className="detail-loading">
            <InlineLoading description="Carregando ordem de serviço..." />
          </Tile>
        ) : (
          <Tile className="detail-empty-tile">
            <div className="empty-state">
              <DocumentBlank size={32} className="empty-state__icon" aria-hidden="true" />
              <p className="empty-state__title">Ordem não encontrada</p>
              <p className="empty-state__text">
                A ordem que você procura não existe ou foi excluída. Volte para a lista para
                escolher outra ordem.
              </p>
              <Button onClick={onBack}>Voltar para ordens</Button>
            </div>
          </Tile>
        )}
      </Column>
    </Grid>
  )
}
