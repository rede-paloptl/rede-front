'use client'

import { Download, Eye } from 'lucide-react'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'

import { hasText, RichText, TitleLines } from './RichText'

const iconLinkClass =
  'flex size-8 shrink-0 items-center justify-center rounded-full border border-rede-white/70 text-rede-white transition-colors hover:border-rede-yellow hover:text-rede-yellow'

// Texto e documentos em Personalizar > Film Commission. Documentos sem
// ficheiro ficam guardados no painel, mas nao aparecem aqui.
export const GoForWork: React.FC = () => {
  const { title, text, documents } = useSiteSettings().filmCommission.follow
  const visibleDocuments = documents.filter((document) => hasText(document.url) && hasText(document.label))

  if (!hasText(title) && !hasText(text) && visibleDocuments.length === 0) return null

  return (
    <section className="h-auto w-full bg-rede-surface">
      <div className="relative mx-auto flex min-h-30 h-auto w-full max-w-360 flex-col gap-14 px-4 py-14 sm:gap-20 sm:py-16 lg:gap-[120px] lg:py-20">
        <div className="flex h-auto w-full flex-col gap-5">
          {hasText(title) && (
            <Heading
              level="h2"
              className={`${customBlur.className} mb-2 text-center text-[48px] font-medium leading-none text-rede-yellow sm:text-[68px] lg:mb-4 lg:text-[96px] lg:leading-24`}
            >
              <TitleLines text={title} />
            </Heading>
          )}

          {visibleDocuments.length > 0 && (
            <ul className="mx-auto mb-6 w-full max-w-3xl divide-y divide-rede-white lg:mb-10">
              {visibleDocuments.map((document) => (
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
          )}

          {hasText(text) && (
            <Text className="mx-auto max-w-3xl text-center text-base font-semibold leading-6 sm:text-lg sm:leading-7 lg:text-[20px]">
              <RichText text={text} />
            </Text>
          )}
        </div>
      </div>
    </section>
  )
}
