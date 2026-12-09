'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'

import { hasText, RichText, TitleLines } from './RichText'
import { SectionDocuments, visibleDocuments } from './SectionDocuments'

// Textos e estagios em Personalizar > Film Commission.
export const WhereWeAre: React.FC = () => {
  const block = useSiteSettings().filmCommission.where
  const { title, text, stagesTitle, stages } = block
  const hasDocuments = visibleDocuments(block.documents).length > 0

  if (!hasText(title) && !hasText(text) && stages.length === 0 && !hasDocuments) return null

  return (
    <section className="h-auto w-full bg-rede-bg">
      <div className="relative mx-auto flex min-h-30 h-auto w-full max-w-360 flex-col gap-14 px-4 py-14 sm:gap-20 sm:py-16 lg:gap-[120px] lg:py-20">
        <div className="flex h-auto w-full flex-col gap-5">
          {hasText(title) && (
            <Heading
              level="h2"
              className={`${customBlur.className} mb-2 break-words text-center text-[48px] font-medium leading-none text-rede-yellow sm:text-[68px] lg:mb-4 lg:text-[96px] lg:leading-24`}
            >
              <TitleLines text={title} />
            </Heading>
          )}

          <SectionDocuments block={block} position="afterTitle" />

          {hasText(text) && (
            <Text className="mx-auto max-w-4xl text-center text-base font-semibold leading-6 sm:text-lg sm:leading-7 lg:text-[20px]">
              <RichText text={text} />
            </Text>
          )}
        </div>

        {hasText(stagesTitle) && stages.length > 0 && (
          <Heading
            level="h2"
            className={`${customBlur.className} text-center shrink-0 text-[38px] font-medium leading-[44px] text-rede-white sm:text-[42px] sm:leading-[50px] lg:text-[48px] lg:leading-[56px] -mb-20`}
          >
            <TitleLines text={stagesTitle} />
          </Heading>
        )}

        {stages.length > 0 && (
          <div className="flex h-auto w-full flex-col items-stretch justify-center gap-4 sm:items-center lg:flex-row lg:flex-wrap lg:gap-5">
            {stages.map((stage, index) => (
              <article key={stage.id} className="flex min-h-36 w-full items-center gap-5 border border-rede-white px-5 py-6 sm:max-w-92.25 sm:px-6 lg:h-32 lg:w-92.25 lg:py-0">
                <Text aria-hidden="true" className={`${customBlur.className} shrink-0 text-[48px] leading-14`}>
                  {index + 1}
                </Text>

                <div className="w-full flex flex-col justify-center items-center gap-3 lg:gap-4">
                  <Text className="text-[22px] text-center font-semibold leading-5 sm:text-[20px]">
                    <TitleLines text={stage.title} />
                  </Text>

                  {hasText(stage.text) && (
                    <Text className="text-[14px] font-medium leading-5 text-center">
                      <RichText text={stage.text} />
                    </Text>
                  )}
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
