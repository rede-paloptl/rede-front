import React from "react";

import { MapPulse } from "./MapPulse";
import "./mapas.css";

// Proposta de melhoria para o mapa escolhido (Opcao 01, ja na pagina REDE):
// sem o cartao da direita; os numeros vivem num cartao a esquerda que mostra a
// rede inteira e muda quando se passa ou se clica num pais.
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
        O mapa escolhido, sem o cartão da direita. Os números ficam num só
        cartão à esquerda: mostram a rede inteira e mudam para o país em que
        passas ou que escolhes, com quantos vivem na Diáspora.
      </p>
    </header>

    <MapPulse
      layout="suggestion"
      className="rounded-none border-x-0 border-b-0"
    />
  </div>
);
