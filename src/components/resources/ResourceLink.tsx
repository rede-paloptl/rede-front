'use client'

import { ArrowUpRight, Download, Eye } from 'lucide-react'

import { externalLinkProps } from '@/lib/siteSettings'
import { cn } from '@/lib/utils'
import type { ResourceDocument, ResourceLinkStyle, ResourceSection } from '@/types/SiteSettings'

import { hasText } from '@/components/film-commission/RichText'

/** Estilo e texto do link de um documento: os do documento, ou os da seccao. */
export function resolveLink(document: ResourceDocument, section: ResourceSection, comingSoonLabel: string) {
  const isAvailable = hasText(document.url)

  return {
    isAvailable,
    style: (document.linkStyle || section.linkStyle) as ResourceLinkStyle,
    label: isAvailable ? document.buttonLabel.trim() || section.buttonLabel : comingSoonLabel,
  }
}

/** Atributos do <a>: descarregar, ou abrir (noutro separador se for ficheiro ou outro site). */
function anchorProps(document: ResourceDocument) {
  if (document.action === 'download') {
    return { href: document.url, download: '', target: '_blank', rel: 'noopener noreferrer' }
  }

  // PDFs do proprio site tambem abrem noutro separador, para nao sair da pagina.
  const isFile = /\.pdf($|\?)/i.test(document.url)

  return { href: document.url, ...(isFile ? { target: '_blank', rel: 'noopener noreferrer' } : externalLinkProps(document.url)) }
}

const ActionIcon = ({ document, className }: { document: ResourceDocument; className?: string }) =>
  document.action === 'download' ? <Download className={className} /> : <Eye className={className} />

/** Botao amarelo do desenho: circulo com o icone e a pilula com o texto. */
export function ResourceButton({ document, label, isAvailable }: { document: ResourceDocument; label: string; isAvailable: boolean }) {
  const content = (
    <>
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full transition-colors',
          isAvailable ? 'bg-rede-yellow text-black group-hover:bg-rede-white' : 'bg-rede-white/15 text-rede-white/50',
        )}
      >
        <ActionIcon document={document} className="size-3.5" />
      </span>
      <span
        className={cn(
          'flex h-7 items-center whitespace-nowrap rounded-full px-4 text-[13px] font-semibold leading-none transition-colors',
          isAvailable ? 'bg-rede-yellow text-black group-hover:bg-rede-white' : 'bg-rede-white/15 text-rede-white/50',
        )}
      >
        {label}
      </span>
    </>
  )

  if (!isAvailable) {
    return (
      <span className="inline-flex shrink-0 cursor-not-allowed items-center gap-1" aria-disabled="true">
        {content}
      </span>
    )
  }

  return (
    <a {...anchorProps(document)} aria-label={`${label}: ${document.title}`} className="group inline-flex shrink-0 items-center gap-1">
      {content}
    </a>
  )
}

/** Link sublinhado a amarelo. */
export function ResourceTextLink({
  document,
  label,
  isAvailable,
  className,
}: {
  document: ResourceDocument
  label: string
  isAvailable: boolean
  className?: string
}) {
  if (!isAvailable) {
    return (
      <span className={cn('text-base font-semibold leading-6 text-rede-white/60', className)}>
        {label}
      </span>
    )
  }

  return (
    <a
      {...anchorProps(document)}
      className={cn(
        'inline-flex items-center gap-1 text-base font-semibold leading-6 text-rede-yellow underline underline-offset-4 transition-colors hover:text-rede-white',
        className,
      )}
    >
      {label}
      {document.action === 'download' ? <Download className="size-4 shrink-0" /> : <ArrowUpRight className="size-4 shrink-0" />}
    </a>
  )
}

const iconLinkClass =
  'flex size-8 shrink-0 items-center justify-center rounded-full border border-rede-white/70 text-rede-white transition-colors hover:border-rede-yellow hover:text-rede-yellow'

/** Icones para ver e descarregar (como na Film Commission). */
export function ResourceIcons({ document, isAvailable, label }: { document: ResourceDocument; isAvailable: boolean; label: string }) {
  if (!isAvailable) {
    return <span className="shrink-0 text-sm font-semibold text-rede-white/50">{label}</span>
  }

  return (
    <div className="flex shrink-0 gap-2">
      <a
        href={document.url}
        target="_blank"
        rel="noopener noreferrer"
        title="Ver documento"
        aria-label={`Ver ${document.title}`}
        className={iconLinkClass}
      >
        <Eye className="size-4" />
      </a>
      <a
        href={document.url}
        download
        target="_blank"
        rel="noopener noreferrer"
        title="Descarregar documento"
        aria-label={`Descarregar ${document.title}`}
        className={iconLinkClass}
      >
        <Download className="size-4" />
      </a>
    </div>
  )
}

export { anchorProps as resourceAnchorProps }
