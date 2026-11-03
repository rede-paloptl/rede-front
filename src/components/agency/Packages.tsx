'use client'

import { customBlur } from '@/app/fonts'
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext'
import { Text } from '../ui/text'
import { Button } from '../ui/button'
import { Heading } from '../ui/heading'
import { Tag } from '../ui/tag'

export const Packages: React.FC = () => {
  const { agency } = useSiteSettings()

  if (agency.packages.length === 0) return null

  return (
    <section className="w-full bg-rede-surface py-16 sm:py-20 lg:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Heading
            level="h2"
            className={`${customBlur.className} text-4xl font-bold leading-tight text-[#FF4338] sm:text-5xl lg:text-6xl`}
          >
            Pacotes de curtas-metragens
          </Heading>

          {agency.packagesIntro && (
            <Text className="mt-5 whitespace-pre-line text-sm leading-6 text-rede-white/80 sm:mt-6 sm:leading-7">
              {agency.packagesIntro}
            </Text>
          )}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:mt-20">
          {agency.packages.map((item) => (
            <article
              key={item.id}
              className="flex min-w-0 flex-col border border-white/40 p-5 sm:p-6 lg:p-7"
            >
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:justify-between">
                <h3 className="break-words text-3xl font-bold leading-tight text-rede-white lg:text-4xl">
                  {item.title}
                </h3>

                {item.type && <Tag label={item.type} variant="light" size="sm" />}
              </div>

              {item.description && (
                <Text className="mt-3 max-w-xs whitespace-pre-line text-xs leading-5 text-rede-white/60">
                  {item.description}
                </Text>
              )}

              <div className="mt-7 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:mt-8">
                {item.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 text-sm text-rede-white"
                  >
                    <span aria-hidden="true" className="shrink-0">
                      ◉
                    </span>

                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <Button className="mt-7 sm:mt-8">
                Solicitar proposta
              </Button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
