import type { Metadata } from "next";
import Link from "next/link";

import { ErrorScreen } from "@/components/ErrorScreen";
import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="bg-rede-bg">
      <TopBar />
      <ErrorScreen
        code="404"
        tone="yellow"
        eyebrow="Página não encontrada"
        title="Esta cena ficou fora do guião."
        description="A página que procura não existe, mudou de endereço ou foi removida. Volte ao início ou continue a explorar a REDE."
      >
        <Link href="/">
          <Button containerClassName="w-full sm:w-auto" className="whitespace-nowrap">Voltar ao início</Button>
        </Link>
        <Link href="/network">
          <Button variant="secondary" containerClassName="w-full sm:w-auto" className="whitespace-nowrap">Explorar a rede</Button>
        </Link>
      </ErrorScreen>
      <Footer />
    </main>
  );
}
