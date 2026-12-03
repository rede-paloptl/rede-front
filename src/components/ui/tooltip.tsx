"use client";

import { useId, useState } from "react";
import { Info } from "lucide-react";

type TooltipProps = {
  text: string;
  /** Nome do botão para leitores de ecrã. */
  label: string;
};

/** Ícone de ajuda: abre ao passar o rato, com o teclado ou com um toque. */
export const Tooltip: React.FC<TooltipProps> = ({ text, label }) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={isOpen ? id : undefined}
        onClick={() => setIsOpen(true)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setIsOpen(false);
        }}
        className="inline-flex size-6 items-center justify-center rounded-full text-rede-white/70 transition-colors hover:text-rede-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-white"
      >
        <Info width={16} height={16} aria-hidden="true" />
      </button>

      {isOpen && (
        // pt-2 em vez de margem: o rato passa do icone para o texto sem fechar.
        <span id={id} role="tooltip" className="absolute right-0 top-full z-30 w-64 max-w-[calc(100vw-2rem)] pt-2">
          <span className="block rounded-lg border border-rede-white/30 bg-rede-surface px-4 py-3 text-left text-[12px] leading-4 font-medium text-rede-white shadow-xl">
            {text}
          </span>
        </span>
      )}
    </span>
  );
};
