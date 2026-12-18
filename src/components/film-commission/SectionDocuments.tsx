'use client'

import { Download, Eye } from 'lucide-react'

import { customBlur } from '@/app/fonts'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import type { FilmCommissionBlock, FilmCommissionDocument, FilmCommissionDocumentsPosition } from '@/types/SiteSettings'

import { hasText } from './RichText'

// Botoes em destaque: pilulas com icone e texto. "Ver" e o principal (amarelo
// cheio); "Baixar" tem contorno amarelo.
const buttonBase = 'inline-flex shrink-0 items-center rounded-full font-semibold transition-colors'
const buttonSizes = {
  default: 'h-9 gap-1.5 px-4 text-sm',
  large: 'h-11 gap-2 px-6 text-base',
}
const viewButtonClass = 'bg-rede-yellow text-black hover:bg-rede-white'
const downloadButtonClass =
  'border border-rede-yellow text-rede-yellow hover:border-rede-white hover:bg-rede-white hover:text-black'

export type SectionDocumentsSize = keyof typeof buttonSizes

/** Documentos sem nome ou sem ficheiro ficam guardados no painel, mas nao aparecem no site. */
export const visibleDocuments = (documents: FilmCommissionDocument[]) =>
  documents.filter((document) => hasText(document.url) && hasText(document.label))

/**
 * Documentos de uma seccao da Film Commission (Personalizar > Film Commission),
 * com botoes para ver e descarregar. So aparecem na posicao escolhida no painel.
 * "large": o nome grande a esquerda e os botoes a direita, em linhas separadas
 * por um traco (Acompanhar o Trabalho).
 */
export const SectionDocuments: React.FC<{
  block: Pick<FilmCommissionBlock, 'documents' | 'documentsPosition'>
  position: FilmCommissionDocumentsPosition
  size?: SectionDocumentsSize
}> = ({ block, position, size = 'default' }) => {
  const documents = visibleDocuments(block.documents)
  const isLarge = size === 'large'

  if (block.documentsPosition !== position || documents.length === 0) return null

  return (
    <ul
      className={cn(
        'mx-auto w-full divide-y divide-rede-white',
        isLarge ? 'max-w-none' : 'max-w-3xl',
        position === 'afterTitle' && 'mb-6 lg:mb-10',
      )}
    >
      {documents.map((document) => (
        <li
          key={document.id}
          className={cn(
            'flex justify-between',
            isLarge
              ? 'flex-col gap-6 py-8 sm:flex-row sm:items-center sm:gap-10 lg:py-12'
              : 'items-center gap-4 py-4',
          )}
        >
          {isLarge ? (
            <Text
              className={`${customBlur.className} min-w-0 max-w-3xl text-[32px] font-medium leading-[1.05] text-rede-white sm:text-[40px] lg:text-[56px]`}
            >
              {document.label}
            </Text>
          ) : (
            <Text className="min-w-0 text-base font-semibold leading-6 sm:text-lg">{document.label}</Text>
          )}

          <div className={cn('flex shrink-0', isLarge ? 'gap-3' : 'gap-2')}>
            <a
              href={document.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Ver documento"
              aria-label={`Ver ${document.label}`}
              className={cn(buttonBase, buttonSizes[size], viewButtonClass)}
            >
              <Eye className={isLarge ? 'size-5' : 'size-4'} />
              Ver
            </a>
            <a
              href={document.url}
              download
              target="_blank"
              rel="noopener noreferrer"
              title="Descarregar documento"
              aria-label={`Descarregar ${document.label}`}
              className={cn(buttonBase, buttonSizes[size], downloadButtonClass)}
            >
              <Download className={isLarge ? 'size-5' : 'size-4'} />
              Baixar
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}
