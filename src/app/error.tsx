"use client";

import Link from "next/link";
import { useEffect } from "react";

import { ErrorScreen } from "@/components/ErrorScreen";
import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui/button";

type AppErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Erro inesperado numa página (500). O layout de raiz continua montado. */
export default function AppError({ error, reset }: AppErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bg-rede-bg">
      <TopBar />
      <ErrorScreen
        code="500"
        tone="red"
        eyebrow="Erro inesperado"
        title="Corta! Algo falhou nos bastidores."
        description="Não foi possível carregar esta página. O problema é nosso, não seu — tente novamente dentro de instantes."
        reference={error.digest}
      >
        <Button type="button" onClick={reset} containerClassName="w-full sm:w-auto" className="whitespace-nowrap">
          Tentar novamente
        </Button>
        <Link href="/">
          <Button variant="secondary" containerClassName="w-full sm:w-auto" className="whitespace-nowrap">Voltar ao início</Button>
        </Link>
      </ErrorScreen>
      <Footer variant="red" />
    </main>
  );
}
