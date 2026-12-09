import React from "react";

import { MapPulse } from "./MapPulse";
import "./mapas.css";

// Proposta de melhoria para o mapa escolhido (Opcao 01, ja na pagina REDE):
// um so cartao a direita, com a rede inteira; ao clicar num pais passa a lista
// de paises da pagina REDE, com os numeros desse pais a deslizar.
export const MapasShowcase: React.FC = () => (
  <div className="pt-16">
    <header className="mx-auto max-w-6xl px-4 pt-16 pb-10 text-center lg:pt-20">
      <span className="inline-block rounded-full bg-rede-yellow px-4 py-1 text-xs font-semibold tracking-wide text-rede-bg uppercase">
        Proposta de melhoria
      </span>
      <h1 className="mt-6 text-4xl leading-tight font-bold text-white lg:text-6xl">
        O mapa da REDE, mais simples
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-base text-white/70 lg:text-lg">
        O mapa escolhido, mais limpo. Um só cartão à direita: começa com
        os números da rede inteira e, ao clicar num país, mostra a lista
        de países com os números desse país a deslizar.
      </p>
    </header>

    <MapPulse
      layout="suggestion"
      className="rounded-none border-x-0 border-b-0"
    />
  </div>
);
