"use client";

import { customBlur } from "@/app/fonts";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

export const About: React.FC = () => {
  const { about } = useSiteSettings();

  return (
    <section className="h-auto w-full">
      <div className="relative mx-auto flex h-auto min-h-30 w-full max-w-6xl flex-col px-4 pt-14 sm:px-6 sm:pt-16 lg:px-0 lg:pt-20">
        <div className="mb-8 h-auto w-full lg:w-1/2 lg:px-4">
          <Heading
            className={`${customBlur.className} text-[56px] font-medium leading-none text-rede-yellow sm:text-[72px] lg:text-[96px] lg:leading-[96px]`}
          >
            Equipa
          </Heading>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-0">
          <div className="h-auto w-full lg:w-1/2 lg:px-4">
            <Text className="whitespace-pre-line text-[14px] leading-relaxed font-medium">
              {about.teamIntroLeft}
            </Text>
          </div>

          <div className="h-auto w-full lg:w-1/2 lg:px-4">
            <Text className="whitespace-pre-line text-[14px] leading-relaxed font-medium">
              {about.teamIntroRight}
            </Text>
          </div>
        </div>
      </div>
    </section>
  );
};