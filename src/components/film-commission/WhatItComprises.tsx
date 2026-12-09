'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Tag } from '../ui/tag'

import { hasText, RichText, TitleLines } from './RichText'
import { SectionDocuments, visibleDocuments } from './SectionDocuments'

// Frentes de trabalho em Personalizar > Film Commission.
export const WhatItComprises: React.FC = () => {
  const block = useSiteSettings().filmCommission.fronts
  const { title, text, items } = block
  const hasDocuments = visibleDocuments(block.documents).length > 0

  if (!hasText(title) && !hasText(text) && items.length === 0 && !hasDocuments) return null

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

          <SectionDocuments block={block} position="afterTitle" />

          {hasText(text) && (
            <Text className="mx-auto max-w-3xl text-center text-base font-semibold leading-6 sm:text-lg sm:leading-7 lg:text-[20px]">
              <RichText text={text} />
            </Text>
          )}
        </div>

        {items.length > 0 && (
          // Em ecra largo, 3 cartoes por linha; a ultima linha fica centrada.
          <div className="mx-auto flex h-auto w-full max-w-[1147px] flex-col gap-4 sm:flex-row sm:flex-wrap sm:justify-center lg:gap-5 lg:gap-y-6 -mt-[80px]">
            {items.map((area) => (
              <article
                key={area.id}
                className="flex min-h-36 min-w-0 flex-col border border-rede-white sm:min-h-32 sm:w-[calc(50%-8px)] lg:h-32 lg:w-[calc((100%-40px)/3)]"
              >
                <div className="flex min-h-[75px] w-full items-start justify-center gap-3 p-4">
                  <Tag label={area.title} variant="muted" size="lg" className="border-none bg-black text-center" />
                </div>

                {hasText(area.text) && (
                  <div className="flex h-auto w-full flex-1 items-start justify-center px-[6px] pb-3">
                    <Text className="text-[14px] font-medium leading-5 text-center">
                      <RichText text={area.text} />
                    </Text>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        <SectionDocuments block={block} position="end" />
      </div>
    </section>
  )
}
