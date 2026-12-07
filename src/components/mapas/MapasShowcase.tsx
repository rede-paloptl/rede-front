import React from "react";

import { MapConnections } from "./MapConnections";
import { MapDensity } from "./MapDensity";
import { MapPulse } from "./MapPulse";
import { MapSpotlight } from "./MapSpotlight";
import "./mapas.css";

const OPTIONS = [
  {
    id: "opcao-1",
    name: "Pulso",
    inspiredBy: "mapa-1",
    description:
      "O mapa ocupa todo o palco. O título entra em pílulas, os totais sobem e um destaque passeia pelos países. Escolher um país faz zoom até ele e troca o título e os números pelos desse país, no mesmo lugar.",
    Map: MapPulse,
  },
  {
    id: "opcao-2",
    name: "Densidade",
    inspiredBy: "mapa-2",
    description:
      "Mapa de África colorido pela dimensão da rede em cada país, com a legenda em escalões à esquerda. Passar na legenda acende os países desse escalão; passar num país mostra os seus números.",
    Map: MapDensity,
  },
  {
    id: "opcao-3",
    name: "Destaque",
    inspiredBy: "mapa-3",
    description:
      "Mapa-mundo onde cada país da REDE tem a sua cor. A lista à esquerda ordena os países pelo tamanho da rede; passar num deles acende-o no mapa e abre os seus números.",
    Map: MapSpotlight,
  },
  {
    id: "opcao-4",
    name: "Conexões",
    inspiredBy: "mapa-4",
    description:
      "Mapa-mundo com ligações animadas entre as capitais — a rede a funcionar. Título e painel de vidro à direita com os números de cada país.",
    Map: MapConnections,
  },
];

export const MapasShowcase: React.FC = () => (
  <div className="pt-17">
    <header className="mx-auto max-w-6xl px-4 pt-16 pb-10 text-center lg:pt-24">
      <span className="inline-block rounded-full bg-rede-yellow px-4 py-1 text-xs font-semibold tracking-wide text-rede-bg uppercase">
        Pré-visualização
      </span>
      <h1 className="mt-6 text-4xl leading-tight font-bold text-white lg:text-6xl">
        Escolhe o mapa oficial da REDE
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-base text-white/70 lg:text-lg">
        Quatro propostas para o mapa da página REDE, todas com os mesmos dados
        do mapa actual: profissionais, empresas, festivais e instituições de
        cada país. Explora cada uma e diz-nos o número da tua escolha.
      </p>

      <nav
        aria-label="Opções de mapa"
        className="mt-8 flex flex-wrap justify-center gap-2"
      >
        {OPTIONS.map((option, index) => (
          <a
            key={option.id}
            href={`#${option.id}`}
            className="group flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:border-rede-yellow hover:bg-rede-yellow hover:text-rede-bg"
          >
            <span className="text-rede-yellow tabular-nums group-hover:text-rede-bg">
              {String(index + 1).padStart(2, "0")}
            </span>
            {option.name}
          </a>
        ))}
      </nav>
    </header>

    <div className="mx-auto flex max-w-[1440px] flex-col gap-24 px-4 pb-24 lg:px-8">
      {OPTIONS.map(({ id, name, inspiredBy, description, Map }, index) => (
        <section key={id} id={id} className="scroll-mt-24">
          <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-rede-yellow">
                Opção {String(index + 1).padStart(2, "0")}
              </p>
              <h2 className="text-3xl font-bold text-white lg:text-4xl">{name}</h2>
            </div>
            <div className="max-w-xl lg:text-right">
              <p className="text-sm leading-relaxed text-white/70">{description}</p>
              <p className="mt-1 text-xs text-white/40">
                Baseado no exemplo {inspiredBy}
              </p>
            </div>
          </div>

          <Map />
        </section>
      ))}
    </div>
  </div>
);
