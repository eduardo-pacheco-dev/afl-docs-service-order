import { useMemo, useState, type ComponentType, type ComponentProps, type ReactNode } from 'react'
import { Breadcrumb, BreadcrumbItem, Button, PageHeader } from '@carbon/react'

export interface AppPageAction {
  id: string
  label: string
  icon?: ComponentType
  kind?: ComponentProps<typeof Button>['kind']
  disabled?: boolean
  onClick: () => void
  overflowLabel?: string
  overflowKind?: 'default' | 'danger'
}

export interface AppPageBreadcrumb {
  label: string
  href?: string
  current?: boolean
}

interface AppPageHeaderProps {
  title: string
  subtitle: string
  breadcrumbs: AppPageBreadcrumb[]
  actions: AppPageAction[]
  contextualActions?: ReactNode
}

type PageHeaderActionItems = NonNullable<
  ComponentProps<typeof PageHeader.ContentPageActions>['actions']
>

export function AppPageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
  contextualActions,
}: AppPageHeaderProps) {
  const [actionsClipped, setActionsClipped] = useState(false)

  const actionItems = useMemo<PageHeaderActionItems>(
    () =>
      actions.map((action) => ({
        id: action.id,
        onClick: action.onClick,
        body: (
          <Button kind={action.kind} size="lg" renderIcon={action.icon} disabled={action.disabled}>
            {action.label}
          </Button>
        ),
        menuItem: {
          label: action.overflowLabel ?? action.label,
          disabled: action.disabled,
          kind: action.overflowKind,
        },
      })),
    [actions],
  )

  const actionsMenu =
    actionItems.length > 0 ? (
      <PageHeader.ContentPageActions menuButtonLabel="Mais ações" actions={actionItems} />
    ) : undefined

  return (
    <PageHeader.Root
      role="region"
      aria-label="Cabeçalho da página"
      onContentActionsClipped={setActionsClipped}
    >
      <PageHeader.BreadcrumbBar contentActions={actionsClipped ? actionsMenu : undefined}>
        <Breadcrumb noTrailingSlash>
          {breadcrumbs.map((item, index) => (
            <BreadcrumbItem
              key={`${item.label}-${index}`}
              href={item.href}
              isCurrentPage={item.current}
            >
              {item.label}
            </BreadcrumbItem>
          ))}
        </Breadcrumb>
      </PageHeader.BreadcrumbBar>
      <PageHeader.Content
        title={title}
        contextualActions={contextualActions}
        pageActions={actionsMenu}
      >
        <PageHeader.ContentText subtitle={subtitle} />
      </PageHeader.Content>
    </PageHeader.Root>
  )
}
