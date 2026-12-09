'use client'

import { Download, Eye } from 'lucide-react'

import { Text } from '@/components/ui/text'
import type { FilmCommissionBlock, FilmCommissionDocument, FilmCommissionDocumentsPosition } from '@/types/SiteSettings'

import { hasText } from './RichText'

const iconLinkClass =
  'flex size-8 shrink-0 items-center justify-center rounded-full border border-rede-white/70 text-rede-white transition-colors hover:border-rede-yellow hover:text-rede-yellow'

/** Documentos sem nome ou sem ficheiro ficam guardados no painel, mas nao aparecem no site. */
export const visibleDocuments = (documents: FilmCommissionDocument[]) =>
  documents.filter((document) => hasText(document.url) && hasText(document.label))

/**
 * Documentos de uma seccao da Film Commission (Personalizar > Film Commission),
 * com botoes para ver e descarregar. So aparecem na posicao escolhida no painel.
 */
export const SectionDocuments: React.FC<{
  block: Pick<FilmCommissionBlock, 'documents' | 'documentsPosition'>
  position: FilmCommissionDocumentsPosition
}> = ({ block, position }) => {
  const documents = visibleDocuments(block.documents)

  if (block.documentsPosition !== position || documents.length === 0) return null

  return (
    <ul
      className={`mx-auto w-full max-w-3xl divide-y divide-rede-white ${position === 'afterTitle' ? 'mb-6 lg:mb-10' : ''}`}
    >
      {documents.map((document) => (
        <li key={document.id} className="flex items-center justify-between gap-4 py-4">
          <Text className="min-w-0 text-base font-semibold leading-6 sm:text-lg">{document.label}</Text>

          <div className="flex shrink-0 gap-2">
            <a
              href={document.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Ver documento"
              aria-label={`Ver ${document.label}`}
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
              aria-label={`Descarregar ${document.label}`}
              className={iconLinkClass}
            >
              <Download className="size-4" />
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}
