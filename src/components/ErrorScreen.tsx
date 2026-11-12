import type { ReactNode } from "react";

import { customBlur } from "@/app/fonts";
import { cn } from "@/lib/utils";

type ErrorScreenProps = {
  /** Código mostrado em grande (ex: "404", "500"). */
  code: string;
  /** Amarelo para "não encontrado", vermelho para falhas. */
  tone?: "yellow" | "red";
  eyebrow: string;
  title: string;
  description: string;
  /** Referência técnica do erro (digest do Next), útil para o suporte. */
  reference?: string;
  /** Botões de ação. */
  children?: ReactNode;
  className?: string;
};

const toneClasses = {
  yellow: { text: "text-rede-yellow", dot: "bg-rede-yellow" },
  red: { text: "text-rede-red", dot: "bg-rede-red" },
} as const;

/**
 * Bloco central das páginas de erro (404, 500). Não depende de contextos, por
 * isso também serve o global-error, que substitui o layout de raiz.
 */
export const ErrorScreen = ({
  code,
  tone = "yellow",
  eyebrow,
  title,
  description,
  reference,
  children,
  className,
}: ErrorScreenProps) => {
  const colors = toneClasses[tone];

  return (
    <section
      className={cn(
        "relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-rede-bg px-4 pt-24 pb-16 text-center sm:px-6",
        className,
      )}
    >
      {/* Faixa da marca (amarelo → vermelho) no fundo do ecrã */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-linear-to-r from-rede-yellow to-rede-red" />

      <div className="relative flex w-full max-w-3xl flex-col items-center">
        <p className="mb-2 flex items-center gap-2 text-[12px] font-medium uppercase leading-4 tracking-[0.2em] text-rede-bg-200">
          <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", colors.dot)} />
          {eyebrow}
        </p>

        <p
          aria-hidden="true"
          className={cn(
            customBlur.className,
            colors.text,
            "select-none text-[136px] font-medium leading-none sm:text-[220px] lg:text-[300px]",
          )}
        >
          {code}
        </p>

        <h1 className="mt-2 text-[24px] font-semibold leading-8 text-rede-white sm:text-[32px] sm:leading-10">
          {title}
        </h1>

        <p className="mt-4 max-w-xl text-[14px] font-medium leading-6 text-rede-bg-200 sm:text-[16px]">
          {description}
        </p>

        {children && (
          <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
            {children}
          </div>
        )}

        {reference && (
          <p className="mt-8 text-[12px] leading-4 text-rede-bg-400">
            Referência do erro: <span className="font-mono">{reference}</span>
          </p>
        )}
      </div>
    </section>
  );
};

export default ErrorScreen;
