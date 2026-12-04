import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { TopBar } from "@/components/TopBar";
import { PageBlocks } from "@/components/pages/PageBlocks";
import { ogImagePath } from "@/lib/ogImage";
import { buildShareMetadata } from "@/lib/seo";
import { toMetaDescription } from "@/lib/site";
import { ensureSiteSettings } from "@/lib/siteSettings";
import type { SitePage } from "@/types/Page";

/**
 * Paginas criadas no painel (Paginas). Vivem na raiz (/recursos), como os
 * perfis: app/[username]/page.tsx mostra a pagina quando existe uma publicada
 * com esse endereco. A API garante que nenhum username fica com o mesmo.
 */

export async function customPageMetadata(page: SitePage): Promise<Metadata> {
  const { seo, heroes } = await ensureSiteSettings();
  const encodedSlug = encodeURIComponent(page.slug);

  return buildShareMetadata({
    title: page.title,
    description: toMetaDescription(page.description) || seo.description,
    canonical: `/${encodedSlug}`,
    image: ogImagePath(`/og/custom-page/${encodedSlug}.jpg`, page.heroImageUrl || heroes.fallbackImageUrl),
    imageAlt: page.title,
  });
}

export function CustomPageView({ page }: { page: SitePage }) {
  return (
    <main className="bg-rede-bg">
      <TopBar />
      <Hero title={page.title} description={page.description || undefined} imageUrl={page.heroImageUrl ?? undefined} />
      <PageBlocks blocks={page.blocks} />
      <Footer />
    </main>
  );
}
