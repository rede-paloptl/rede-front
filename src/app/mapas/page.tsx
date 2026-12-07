import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { MapasShowcase } from "@/components/mapas/MapasShowcase";

// Pagina interna para a cliente escolher o mapa oficial da REDE: fica fora
// dos motores de busca.
export const metadata: Metadata = {
  title: "Mapas da REDE — escolher o mapa oficial",
  robots: { index: false, follow: false },
};

export default function MapasPage() {
  return (
    <main className="bg-rede-bg">
      <TopBar />
      <MapasShowcase />
      <Footer />
    </main>
  );
}
