'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'

import { hasText, RichText, TitleLines } from './RichText'
import { SectionDocuments, visibleDocuments } from './SectionDocuments'

// Hipoteses em estudo em Personalizar > Film Commission. Numeradas pela ordem.
export const RecommendationTypologies: React.FC = () => {
  const block = useSiteSettings().filmCommission.hypotheses
  const { title, text, items } = block
  const hasDocuments = visibleDocuments(block.documents).length > 0

  if (!hasText(title) && !hasText(text) && items.length === 0 && !hasDocuments) return null

  return (
    <section className="h-auto w-full bg-rede-bg">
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
          <div className="mx-auto flex h-auto w-full max-w-[920px] flex-col justify-between lg:min-h-[640px]">
            {items.map((item, index) => (
              <article key={item.id} className="flex w-full flex-col py-6 sm:flex-row sm:gap-6 lg:gap-0 lg:py-5">
                <div className="h-auto w-full shrink-0 sm:w-[150px] lg:w-[212px]">
                  <Heading
                    className={`${customBlur.className} shrink-0 text-[72px] font-medium leading-none text-rede-yellow sm:text-[96px] lg:text-[128px] lg:leading-[128px]`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </Heading>
                </div>

                <div className="flex h-auto w-full flex-col gap-5 border-b border-rede-white pb-8 sm:flex-row sm:gap-6 lg:gap-0 lg:pb-10">
                  <div className="h-auto w-full sm:w-1/2">
                    <Heading
                      className={`${customBlur.className} shrink-0 text-[38px] font-medium leading-[44px] text-rede-white sm:text-[42px] sm:leading-[50px] lg:text-[48px] lg:leading-[56px]`}
                    >
                      <TitleLines text={item.title} />
                    </Heading>
                  </div>

                  <div className="flex h-auto w-full flex-col justify-between gap-5 sm:w-1/2">
                    {hasText(item.text) && (
                      <Text className="text-[14px] font-medium leading-5 text-rede-white">
                        <RichText text={item.text} />
                      </Text>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <SectionDocuments block={block} position="end" />
      </div>
    </section>
  )
}
