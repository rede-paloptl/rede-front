import Footer from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { ResourceSections } from "@/components/resources/ResourceSections";
import { TopBar } from "@/components/TopBar";
import { heroPageMetadata } from "@/lib/seo";

// Titulo, texto e imagem do destaque (Personalizar > Recursos).
export const generateMetadata = () => heroPageMetadata("resources", "/resources");

export default function ResourcesPage() {
  return (
    <main className="bg-rede-bg">
      <TopBar />
      <Hero page="resources" />
      <ResourceSections />
      <Footer variant="yellow" />
    </main>
  );
}
