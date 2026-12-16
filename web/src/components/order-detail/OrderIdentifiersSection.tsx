import {
  StructuredListBody,
  StructuredListCell,
  StructuredListHead,
  StructuredListRow,
  StructuredListWrapper,
} from '@carbon/react'
import type { ServiceOrder } from '../../types'
import { DetailCode } from './OrderDetailValues'

interface OrderIdentifiersSectionProps {
  order: ServiceOrder
}

type IdentifierField =
  'numeroOS' | 'aflCode' | 'oc' | 'os' | 'osFamEntrega' | 'osFamInstalacao' | 'siteId' | 'endId'

const IDENTIFIER_FIELDS: Array<{ label: string; field: IdentifierField }> = [
  { label: 'Nº OS', field: 'numeroOS' },
  { label: 'AFL Code', field: 'aflCode' },
  { label: 'OC', field: 'oc' },
  { label: 'OS', field: 'os' },
  { label: 'OS FAM entrega', field: 'osFamEntrega' },
  { label: 'OS FAM instalação', field: 'osFamInstalacao' },
  { label: 'Site ID', field: 'siteId' },
  { label: 'End ID', field: 'endId' },
]

export function OrderIdentifiersSection({ order }: OrderIdentifiersSectionProps) {
  return (
    <section aria-labelledby="detail-identifiers-heading" className="detail-section">
      <h2 id="detail-identifiers-heading" className="detail-section__title">
        Identificadores
      </h2>
      <StructuredListWrapper aria-label="Identificadores da ordem" className="detail-list">
        <StructuredListHead>
          <StructuredListRow head>
            <StructuredListCell head>Identificador</StructuredListCell>
            <StructuredListCell head>Valor</StructuredListCell>
          </StructuredListRow>
        </StructuredListHead>
        <StructuredListBody>
          {IDENTIFIER_FIELDS.map(({ label, field }) => (
            <StructuredListRow key={field}>
              <StructuredListCell>{label}</StructuredListCell>
              <StructuredListCell>
                <DetailCode value={order[field]} />
              </StructuredListCell>
            </StructuredListRow>
          ))}
        </StructuredListBody>
      </StructuredListWrapper>
    </section>
  )
}
