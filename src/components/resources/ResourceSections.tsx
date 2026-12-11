'use client'

/* eslint-disable @next/next/no-img-element -- capas carregadas no painel (R2), de tamanho desconhecido */

import { useId, useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, Search, X } from 'lucide-react'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { hasText, RichText, TitleLines } from '@/components/film-commission/RichText'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import type { ResourceDocument, ResourceGroup, ResourceSection, ResourceSort } from '@/types/SiteSettings'

import { ResourceButton, ResourceIcons, ResourceTextLink, resolveLink, resourceAnchorProps } from './ResourceLink'

// ---------------------------------------------------------------------------
// Ordem, pesquisa e datas
// ---------------------------------------------------------------------------

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const visibleDocuments = (group: ResourceGroup) =>
  group.documents.filter((document) => document.isVisible && hasText(document.title))

const visibleGroups = (section: ResourceSection) => section.groups.filter((group) => group.isVisible)

/** Sem data fica no fim; empates mantem a ordem do painel. */
function sortDocuments(documents: ResourceDocument[], sort: ResourceSort) {
  if (sort === 'manual') return documents

  return documents
    .map((document, index) => ({ document, index }))
    .sort((a, b) => {
      if (sort === 'alphabetical') {
        return a.document.title.localeCompare(b.document.title, 'pt', { sensitivity: 'base' }) || a.index - b.index
      }

      if (!a.document.date !== !b.document.date) return a.document.date ? -1 : 1

      return b.document.date.localeCompare(a.document.date) || a.index - b.index
    })
    .map(({ document }) => document)
}

const matches = (document: ResourceDocument, query: string) =>
  !query || normalize(`${document.title} ${document.description} ${document.date}`).includes(query)

const MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']

/** "2023" -> 2023, "2023-08" -> ago. 2023, "2023-08-14" -> 14 ago. 2023. */
export function formatResourceDate(date: string) {
  const [year, month, day] = date.split('-')
  if (!month) return year

  const monthLabel = `${MONTHS[Number(month) - 1] ?? month} ${year}`

  return day ? `${Number(day)} ${monthLabel}` : monthLabel
}

// ---------------------------------------------------------------------------
// Documentos
// ---------------------------------------------------------------------------

type DocumentProps = {
  document: ResourceDocument
  section: ResourceSection
  comingSoonLabel: string
}

function DocumentMeta({ document, section, className }: { document: ResourceDocument; section: ResourceSection; className?: string }) {
  const date = section.showDates && hasText(document.date) ? formatResourceDate(document.date) : ''
  const description = document.description.trim()

  if (!date && !description) return null

  return (
    <Text className={cn('text-sm font-medium leading-5 text-rede-white/60', className)}>
      {date && <span className="font-semibold text-rede-white/80">{date}</span>}
      {date && description && ' · '}
      {description}
    </Text>
  )
}

/** Linha de documento (acordeao e lista), com o link no estilo escolhido no painel. */
function DocumentRow({ document, section, comingSoonLabel }: DocumentProps) {
  const { isAvailable, style, label } = resolveLink(document, section, comingSoonLabel)

  const details = (
    <div className="min-w-0">
      {style === 'link' ? (
        <ResourceTextLink
          document={document}
          isAvailable={isAvailable}
          label={isAvailable ? document.title : `${document.title} · ${comingSoonLabel}`}
          className="text-base sm:text-lg"
        />
      ) : (
        <Text className="text-[15px] font-semibold leading-6 sm:text-base">{document.title}</Text>
      )}
      <DocumentMeta document={document} section={section} className="mt-1" />
    </div>
  )

  if (style === 'button') {
    return (
      <li className="flex flex-col items-start gap-2 py-3 sm:flex-row sm:items-center sm:gap-6">
        <ResourceButton document={document} label={label} isAvailable={isAvailable} />
        {details}
      </li>
    )
  }

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      {details}
      {style === 'icons' && <ResourceIcons document={document} isAvailable={isAvailable} label={label} />}
    </li>
  )
}

/** Cartao da grelha: titulo, capa (ou o titulo, sem capa) e o link por baixo. Clicar no titulo ou na capa abre. */
function DocumentCover({ document, section, comingSoonLabel }: DocumentProps) {
  const { isAvailable, style, label } = resolveLink(document, section, comingSoonLabel)
  const hasCover = hasText(document.coverUrl)

  const cover = hasCover ? (
    <img
      src={document.coverUrl}
      alt={document.title}
      loading="lazy"
      className="aspect-[3/4] w-full bg-rede-white object-cover transition-opacity group-hover:opacity-85"
    />
  ) : (
    <span className="flex aspect-[3/4] w-full items-end bg-rede-white p-4 text-left text-base font-semibold leading-6 text-black transition-opacity group-hover:opacity-85">
      {document.title}
    </span>
  )

  // Sem capa o titulo ja esta no cartao.
  const showTitle = section.coverTitle !== 'hidden' && hasCover
  const title = showTitle && (
    <Text
      className={cn(
        'line-clamp-3 text-[15px] font-semibold leading-5 transition-colors group-hover:text-rede-yellow',
        // Por cima: tres linhas reservadas, para as capas ficarem alinhadas.
        section.coverTitle === 'above' && 'min-h-[3.75rem]',
      )}
    >
      {document.title}
    </Text>
  )

  return (
    <li className="flex min-w-0 flex-col gap-3">
      {isAvailable ? (
        <a {...resourceAnchorProps(document)} className="group flex flex-col gap-3" aria-label={`${label}: ${document.title}`}>
          {section.coverTitle === 'above' && title}
          {cover}
          {section.coverTitle === 'below' && title}
        </a>
      ) : (
        <div className={cn('flex flex-col gap-3', !hasCover && 'opacity-80')}>
          {section.coverTitle === 'above' && title}
          {cover}
          {section.coverTitle === 'below' && title}
        </div>
      )}

      <DocumentMeta document={document} section={section} />

      {style === 'button' && <ResourceButton document={document} label={label} isAvailable={isAvailable} />}
      {style === 'link' && <ResourceTextLink document={document} label={label} isAvailable={isAvailable} className="text-sm" />}
      {style === 'icons' && (
        <div className="flex items-center justify-end gap-3">
          <ResourceIcons document={document} isAvailable={isAvailable} label={label} />
        </div>
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------
// "Ver mais": os primeiros N, depois todos numa caixa com scroll vertical
// ---------------------------------------------------------------------------

function Expandable({
  count,
  initialCount,
  forceExpanded,
  children,
}: {
  count: number
  initialCount: number
  forceExpanded: boolean
  children: (limit: number | undefined) => ReactNode
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const canCollapse = initialCount > 0 && count > initialCount
  const expanded = isExpanded || forceExpanded

  if (!canCollapse) return <>{children(undefined)}</>

  return (
    <div>
      {expanded ? (
        <div className="max-h-[70vh] overflow-y-auto overscroll-contain pr-2 [scrollbar-color:var(--color-rede-yellow)_transparent] [scrollbar-width:thin]">
          {children(undefined)}
        </div>
      ) : (
        children(initialCount)
      )}

      {!forceExpanded && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setIsExpanded((open) => !open)}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-rede-yellow underline-offset-4 transition-colors hover:text-rede-white hover:underline"
        >
          {expanded ? 'Ver menos' : `Ver mais… (${count - initialCount})`}
          <ArrowDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
        </button>
      )}
    </div>
  )
}

type ListProps = {
  documents: ResourceDocument[]
  section: ResourceSection
  comingSoonLabel: string
  isSearching: boolean
}

function DocumentsView({ documents, section, comingSoonLabel, isSearching }: ListProps) {
  return (
    <Expandable count={documents.length} initialCount={section.initialCount} forceExpanded={isSearching}>
      {(limit) => {
        const shown = limit === undefined ? documents : documents.slice(0, limit)

        return section.layout === 'covers' ? (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:gap-x-8">
            {shown.map((document) => (
              <DocumentCover key={document.id} document={document} section={section} comingSoonLabel={comingSoonLabel} />
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col">
            {shown.map((document) => (
              <DocumentRow key={document.id} document={document} section={section} comingSoonLabel={comingSoonLabel} />
            ))}
          </ul>
        )
      }}
    </Expandable>
  )
}

function GroupTitle({ title }: { title: string }) {
  if (!hasText(title)) return null

  return <Heading as="h3" className="mb-3 border-b border-rede-white pb-3 text-lg font-semibold leading-7 text-rede-yellow">{title}</Heading>
}

/** Grupo do acordeao (ex: um pais), fechado ate se clicar. Ao pesquisar abre sozinho. */
function AccordionGroup({
  group,
  documents,
  forceOpen,
  ...props
}: Omit<ListProps, 'documents'> & { group: ResourceGroup; documents: ResourceDocument[]; forceOpen: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const open = isOpen || forceOpen

  return (
    <li className="border-b border-rede-white">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setIsOpen((current) => !current)}
          className="flex w-full items-center justify-between gap-4 py-4 text-left text-lg font-semibold leading-7 text-rede-yellow transition-colors hover:text-rede-white"
        >
          {group.title}
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-current">
            <ArrowDown className={cn('size-4 transition-transform duration-300', open && 'rotate-180')} />
          </span>
        </button>
      </h3>

      <div
        id={panelId}
        className={cn('grid transition-[grid-template-rows] duration-300 ease-out', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="pb-5">
            {documents.length > 0 ? (
              <DocumentsView documents={documents} {...props} />
            ) : (
              <Text className="py-3 text-sm font-medium text-rede-white/60">{props.comingSoonLabel}</Text>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Pesquisa e ordem escolhidas por quem visita
// ---------------------------------------------------------------------------

const sortLabels: Record<ResourceSort, string> = {
  manual: 'Destaques',
  alphabetical: 'A–Z',
  recent: 'Mais recentes',
}

function Toolbar({
  section,
  query,
  onQueryChange,
  sort,
  onSortChange,
}: {
  section: ResourceSection
  query: string
  onQueryChange: (query: string) => void
  sort: ResourceSort
  onSortChange: (sort: ResourceSort) => void
}) {
  const id = useId()
  // "Destaques" so aparece se for a ordem escolhida no painel.
  const sorts: ResourceSort[] = section.sort === 'manual' ? ['manual', 'alphabetical', 'recent'] : ['alphabetical', 'recent']

  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {section.showSearch && (
        <div className="relative w-full sm:max-w-xs">
          <label htmlFor={`${id}-search`} className="sr-only">
            Pesquisar em {section.title.trim() || 'documentos'}
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-rede-white/60" />
          <input
            id={`${id}-search`}
            type="search"
            value={query}
            placeholder="Pesquisar…"
            onChange={(event) => onQueryChange(event.target.value)}
            className="h-10 w-full rounded-full border border-rede-white/60 bg-transparent pl-10 pr-10 text-sm font-medium text-rede-white placeholder:text-rede-white/50 focus:border-rede-yellow focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Limpar pesquisa"
              className="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-rede-white/70 hover:text-rede-yellow"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}

      {section.showSortOptions && (
        <div role="radiogroup" aria-label="Ordenar documentos" className="flex flex-wrap gap-2">
          {sorts.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={sort === option}
              onClick={() => onSortChange(option)}
              className={cn(
                'rounded-full border px-4 py-1.5 text-[13px] font-semibold leading-4 transition-colors',
                sort === option
                  ? 'border-rede-yellow bg-rede-yellow text-black'
                  : 'border-rede-white/60 text-rede-white hover:border-rede-yellow hover:text-rede-yellow',
              )}
            >
              {sortLabels[option]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Seccao
// ---------------------------------------------------------------------------

function SectionContent({ section, comingSoonLabel }: { section: ResourceSection; comingSoonLabel: string }) {
  const [rawQuery, setQuery] = useState('')
  const [sort, setSort] = useState<ResourceSort>(section.sort)
  const query = section.showSearch ? normalize(rawQuery) : ''
  const isSearching = query.length > 0

  // Grupos com os documentos ja filtrados e ordenados.
  const groups = useMemo(
    () =>
      visibleGroups(section).map((group) => ({
        group,
        documents: sortDocuments(visibleDocuments(group), sort).filter((document) => matches(document, query)),
      })),
    [section, sort, query],
  )

  const hasResults = groups.some(({ documents }) => documents.length > 0)
  const listProps = { section, comingSoonLabel, isSearching }

  let content: ReactNode

  if (isSearching && !hasResults) {
    content = <Text className="text-sm font-medium text-rede-white/60">Nenhum documento encontrado.</Text>
  } else if (section.layout === 'accordion') {
    content = (
      <ul className="flex flex-col">
        {groups
          .filter(({ group, documents }) => hasText(group.title) && (!isSearching || documents.length > 0))
          .map(({ group, documents }) => (
            <AccordionGroup key={group.id} group={group} documents={documents} forceOpen={isSearching} {...listProps} />
          ))}
      </ul>
    )
  } else {
    content = (
      <div className="flex flex-col gap-10">
        {groups.map(({ group, documents }) => {
          if (documents.length === 0 && (isSearching || !hasText(group.title))) return null

          return (
            <div key={group.id}>
              <GroupTitle title={group.title} />
              {documents.length === 0 ? (
                <Text className="text-sm font-medium text-rede-white/60">{comingSoonLabel}</Text>
              ) : (
                <DocumentsView documents={documents} {...listProps} />
              )}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <>
      {(section.showSearch || section.showSortOptions) && (
        <Toolbar section={section} query={rawQuery} onQueryChange={setQuery} sort={sort} onSortChange={setSort} />
      )}
      {content}
    </>
  )
}

const hasDocuments = (section: ResourceSection) =>
  visibleGroups(section).some((group) => visibleDocuments(group).length > 0 || (section.layout === 'accordion' && hasText(group.title)))

/** Seccao da pagina Recursos: titulo, texto a esquerda e documentos a direita. */
function ResourceSectionBlock({ section, comingSoonLabel }: { section: ResourceSection; comingSoonLabel: string }) {
  const showContent = hasDocuments(section)

  return (
    <section id={section.id} className="w-full scroll-mt-20 bg-rede-surface">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 py-14 sm:px-8 sm:py-16 lg:gap-12 lg:px-20 lg:py-24">
        {hasText(section.title) && (
          <Heading
            level="h2"
            className={`${customBlur.className} break-words text-[44px] font-medium leading-none text-rede-yellow sm:text-[66px] lg:text-[96px] lg:leading-24`}
          >
            <TitleLines text={section.title} />
          </Heading>
        )}

        <div
          className={cn(
            'grid gap-10',
            hasText(section.text) && showContent && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-20',
          )}
        >
          {hasText(section.text) && (
            <Text className="max-w-md text-[15px] font-medium leading-6 sm:text-base">
              <RichText text={section.text} />
            </Text>
          )}

          {showContent && (
            <div className="min-w-0">
              <SectionContent section={section} comingSoonLabel={comingSoonLabel} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// Seccoes, grupos e documentos em Personalizar > Recursos.
export const ResourceSections: React.FC = () => {
  const { sections, comingSoonLabel } = useSiteSettings().resources

  return (
    <>
      {sections
        .filter((section) => section.isVisible && (hasText(section.title) || hasText(section.text) || hasDocuments(section)))
        .map((section) => (
          // A ordem escolhida no painel recomeca quando muda.
          <ResourceSectionBlock key={`${section.id}-${section.sort}`} section={section} comingSoonLabel={comingSoonLabel} />
        ))}
    </>
  )
}
