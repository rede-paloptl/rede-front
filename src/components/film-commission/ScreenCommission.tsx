'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Tag } from '../ui/tag'

import { hasText, RichText, TitleLines } from './RichText'
import { SectionDocuments, visibleDocuments } from './SectionDocuments'

// Rede regional e pontes estrategicas em Personalizar > Film Commission.
export const ScreenCommission: React.FC = () => {
  const block = useSiteSettings().filmCommission.network
  const { title, subtitle, text, items } = block
  const hasDocuments = visibleDocuments(block.documents).length > 0

  if (!hasText(title) && !hasText(subtitle) && !hasText(text) && items.length === 0 && !hasDocuments) return null

  return (
    <section className="h-auto w-full bg-rede-surface">
      <div className="relative mx-auto flex min-h-30 h-auto w-full max-w-360 flex-col gap-14 px-4 py-14 sm:gap-20 sm:py-16 lg:gap-[120px] lg:py-20">
        <div className="flex h-auto w-full flex-col gap-5">
          {hasText(title) && (
            <Heading
              level="h2"
              className={`${customBlur.className} mb-2 break-words text-center text-[44px] font-medium leading-none text-rede-yellow sm:text-[66px] lg:mb-4 lg:text-[96px] lg:leading-24`}
            >
              <TitleLines text={title} />
            </Heading>
          )}

          {hasText(subtitle) && (
            <Text className="text-lg text-center font-semibold leading-7 sm:text-[20px] sm:leading-[28px]">{subtitle}</Text>
          )}

          <SectionDocuments block={block} position="afterTitle" />

          {hasText(text) && (
            <Text className="mx-auto max-w-4xl text-center text-base font-semibold leading-6 sm:text-lg sm:leading-7 lg:text-[20px]">
              <RichText text={text} />
            </Text>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex h-auto w-full flex-col gap-1">
            <div className="mt-6 flex w-full flex-col gap-10 lg:flex-row lg:justify-center lg:gap-0">
              <div className="flex h-auto w-full flex-col lg:w-1/2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex min-h-[76px] w-full flex-col items-start justify-between gap-3 border-b border-rede-white py-4 sm:flex-row sm:items-center"
                  >
                    <Text className="text-lg font-semibold leading-7 sm:text-[20px]">{item.title}</Text>

                    {hasText(item.text) && (
                      <Tag label={item.text} variant="muted" size="lg" className="border-none bg-black text-center" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <SectionDocuments block={block} position="end" />
      </div>
    </section>
  )
}
