'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'

import { hasText, RichText, TitleLines } from './RichText'
import { SectionDocuments, visibleDocuments } from './SectionDocuments'

// Texto e documentos em Personalizar > Film Commission.
export const GoForWork: React.FC = () => {
  const block = useSiteSettings().filmCommission.follow
  const { title, text } = block
  const hasDocuments = visibleDocuments(block.documents).length > 0

  if (!hasText(title) && !hasText(text) && !hasDocuments) return null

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

          <SectionDocuments block={block} position="afterTitle" size="large" />

          {hasText(text) && (
            <Text className="mx-auto max-w-3xl text-center text-base font-semibold leading-6 sm:text-lg sm:leading-7 lg:text-[20px]">
              <RichText text={text} />
            </Text>
          )}
        </div>

        <SectionDocuments block={block} position="end" size="large" />
      </div>
    </section>
  )
}
