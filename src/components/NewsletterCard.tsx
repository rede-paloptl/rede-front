'use client'

import Card from "./ui/card";
import { Button } from "./ui/button";
import { Heading } from "./ui/heading";
import { Text } from "./ui/text";
import { ArrowRight } from "lucide-react";
import { formatMonthOfYear } from "@/lib/dates";
import { usePdfViewer } from "@/components/contexts/PdfViewerContext";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";



/** Edição publicada da newsletter, como a API pública a devolve. */
export type NewsletterType = {
    id?: string;
    imageUrl?: string;
    title?: string;
    description?: string;
    /** ISO (yyyy-mm-dd). */
    date?: string;
    location?: string;
    /** PDF ou página com a edição completa. */
    link?: string;
}

type NewsletterCardType = {
    newsletterData: NewsletterType
}

export const NewsletterCard: React.FC<NewsletterCardType> = ({ newsletterData }) => {
    const { placeholders } = useSiteSettings();
    const openPdf = usePdfViewer();
    const { link, title } = newsletterData;

    return (
        <Card image={
        <img
            src={newsletterData?.imageUrl || placeholders.newsletterImageUrl}
            className="w-full h-full object-cover" alt="Diretora no set de filmagem" />
        }
            footer={
                <div className="w-full flex items-end justify-between gap-4 mt-2">
                    <Text as="span" className="text-[12px] leading-4 font-medium">
                        {formatMonthOfYear(newsletterData?.date)}
                    </Text>

                    <Button
                        showMainButton={false}
                        iconPosition="right"
                        icon={<ArrowRight width={12} height={12} />}
                        onClick={() => link && openPdf(link, title)}
                        disabled={!link}
                        aria-label="Abrir edição em PDF"
                    />
                </div>
            }
            v={"v1"}
        >

            <Heading level={"h3"} className="text-[20px] font-semibold leading-7 mt-1">
                {newsletterData?.title}
            </Heading>
        </Card>
    );
};
