"use client";

import { Poppins } from "next/font/google";
import { useEffect } from "react";

import "./globals.css";
import { ErrorScreen } from "@/components/ErrorScreen";
import { Button } from "@/components/ui/button";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Erro no próprio layout de raiz (ex: a API não respondeu às definições do
 * site). Substitui o layout, por isso traz o seu <html>/<body> e não usa
 * TopBar/Footer, que dependem dos contextos montados no layout.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt" className={`${poppins.variable} h-full antialiased`}>
      <body className={`${poppins.className} bg-background text-foreground antialiased`}>
        <title>Erro inesperado | REDE</title>
        <main className="relative bg-rede-bg">
          <header className="absolute inset-x-0 top-0 z-10 flex h-16 items-center px-4 sm:px-6 lg:px-8">
            {/* Navegação completa de propósito: recarrega o layout que falhou. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" aria-label="Ir para a página inicial" className="h-16 w-32 sm:w-40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/logo-small.png"
                alt="Logótipo da REDE"
                className="h-full w-full object-contain object-left"
              />
            </a>
          </header>

          <ErrorScreen
            code="500"
            tone="red"
            eyebrow="Erro inesperado"
            title="Corta! Algo falhou nos bastidores."
            description="Não foi possível carregar o site. O problema é nosso, não seu — tente novamente dentro de instantes."
            reference={error.digest}
          >
            <Button type="button" onClick={reset} containerClassName="w-full sm:w-auto" className="whitespace-nowrap">
              Tentar novamente
            </Button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">
              <Button variant="secondary" containerClassName="w-full sm:w-auto" className="whitespace-nowrap">Voltar ao início</Button>
            </a>
          </ErrorScreen>
        </main>
      </body>
    </html>
  );
}
