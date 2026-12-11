'use client'

/* eslint-disable @next/next/no-img-element -- capas carregadas no painel (R2), de tamanho desconhecido */

import { useId, useState } from 'react'
import { ArrowDown } from 'lucide-react'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { hasText, RichText, TitleLines } from '@/components/film-commission/RichText'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import type { ResourceDocument, ResourceGroup, ResourceSection } from '@/types/SiteSettings'

import { ResourceButton, ResourceIcons, ResourceTextLink, resolveLink, resourceAnchorProps } from './ResourceLink'

const visibleDocuments = (group: ResourceGroup) =>
  group.documents.filter((document) => document.isVisible && hasText(document.title))

const visibleGroups = (section: ResourceSection) => section.groups.filter((group) => group.isVisible)

type DocumentProps = {
  document: ResourceDocument
  section: ResourceSection
  comingSoonLabel: string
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
      {hasText(document.description) && (
        <Text className="mt-1 text-sm font-medium leading-5 text-rede-white/60">{document.description}</Text>
      )}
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

function DocumentList({ documents, ...props }: Omit<DocumentProps, 'document'> & { documents: ResourceDocument[] }) {
  return (
    <ul className="flex flex-col">
      {documents.map((document) => (
        <DocumentRow key={document.id} document={document} {...props} />
      ))}
    </ul>
  )
}

/** Cartao da grelha: capa (ou o titulo, sem capa) e o link por baixo. */
function DocumentCover({ document, section, comingSoonLabel }: DocumentProps) {
  const { isAvailable, style, label } = resolveLink(document, section, comingSoonLabel)

  const cover = hasText(document.coverUrl) ? (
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

  return (
    <li className="flex min-w-0 flex-col gap-3">
      {isAvailable ? (
        <a {...resourceAnchorProps(document)} className="group block" aria-label={`${label}: ${document.title}`} tabIndex={-1}>
          {cover}
        </a>
      ) : (
        <div className={cn(!hasText(document.coverUrl) && 'opacity-80')}>{cover}</div>
      )}

      {style === 'button' && <ResourceButton document={document} label={label} isAvailable={isAvailable} />}
      {style === 'link' && <ResourceTextLink document={document} label={label} isAvailable={isAvailable} className="text-sm" />}
      {style === 'icons' && (
        <div className="flex items-center justify-between gap-3">
          <Text className="min-w-0 text-sm font-semibold leading-5">{document.title}</Text>
          <ResourceIcons document={document} isAvailable={isAvailable} label={label} />
        </div>
      )}

      {hasText(document.description) && (
        <Text className="text-sm font-medium leading-5 text-rede-white/60">{document.description}</Text>
      )}
    </li>
  )
}

function GroupTitle({ title }: { title: string }) {
  if (!hasText(title)) return null

  return <Heading as="h3" className="mb-3 border-b border-rede-white pb-3 text-lg font-semibold leading-7 text-rede-yellow">{title}</Heading>
}

/** Grupo do acordeao (ex: um pais), fechado ate se clicar. */
function AccordionGroup({ group, section, comingSoonLabel }: { group: ResourceGroup; section: ResourceSection; comingSoonLabel: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const documents = visibleDocuments(group)

  return (
    <li className="border-b border-rede-white">
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-4 py-4 text-left text-lg font-semibold leading-7 text-rede-yellow transition-colors hover:text-rede-white"
        >
          {group.title}
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-current">
            <ArrowDown className={cn('size-4 transition-transform duration-300', isOpen && 'rotate-180')} />
          </span>
        </button>
      </h3>

      <div
        id={panelId}
        className={cn('grid transition-[grid-template-rows] duration-300 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
        inert={!isOpen}
      >
        <div className="overflow-hidden">
          <div className="pb-5">
            {documents.length > 0 ? (
              <DocumentList documents={documents} section={section} comingSoonLabel={comingSoonLabel} />
            ) : (
              <Text className="py-3 text-sm font-medium text-rede-white/60">{comingSoonLabel}</Text>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

function SectionContent({ section, comingSoonLabel }: { section: ResourceSection; comingSoonLabel: string }) {
  const groups = visibleGroups(section)

  if (section.layout === 'accordion') {
    return (
      <ul className="flex flex-col">
        {groups.filter((group) => hasText(group.title)).map((group) => (
          <AccordionGroup key={group.id} group={group} section={section} comingSoonLabel={comingSoonLabel} />
        ))}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-10">
      {groups.map((group) => {
        const documents = visibleDocuments(group)
        if (documents.length === 0 && !hasText(group.title)) return null

        return (
          <div key={group.id}>
            <GroupTitle title={group.title} />

            {documents.length === 0 ? (
              <Text className="text-sm font-medium text-rede-white/60">{comingSoonLabel}</Text>
            ) : section.layout === 'covers' ? (
              <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:gap-x-8">
                {documents.map((document) => (
                  <DocumentCover key={document.id} document={document} section={section} comingSoonLabel={comingSoonLabel} />
                ))}
              </ul>
            ) : (
              <DocumentList documents={documents} section={section} comingSoonLabel={comingSoonLabel} />
            )}
          </div>
        )
      })}
    </div>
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
          <ResourceSectionBlock key={section.id} section={section} comingSoonLabel={comingSoonLabel} />
        ))}
    </>
  )
}
