"use client";

import { RefObject, useEffect, useMemo, useRef, useState } from "react";

import { getTaxonomy, isDiaspora } from "@/lib/taxonomy";
import { ProfileType } from "../ProfileCard";
import { normalizeCountryValue } from "../network/filters";
import {
  NetworkProfilesStatus,
  useNetworkProfiles,
} from "../network/useNetworkProfiles";

// Mesma fonte de geometria do mapa actual da REDE.
export const GEO_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";

export type Coordinates = [number, number];

export interface MapCountry {
  id: string;
  name: string;
  topoName: string;
  capital: string;
  capitalCoords: Coordinates;
  // Centro do pais (para zoom e etiquetas) e zoom adequado ao seu tamanho.
  center: Coordinates;
  zoom: number;
  isSmall: boolean;
  // Cor propria do pais nas opcoes que distinguem os paises por cor.
  color: string;
}

export const MAP_COUNTRIES: MapCountry[] = [
  {
    id: "024",
    name: "Angola",
    topoName: "Angola",
    capital: "Luanda",
    capitalCoords: [13.2344, -8.8383],
    center: [17.5, -12.3],
    zoom: 3.2,
    isSmall: false,
    color: "#FCCB1C",
  },
  {
    id: "132",
    name: "Cabo Verde",
    topoName: "Cape Verde",
    capital: "Praia",
    capitalCoords: [-23.5087, 14.9331],
    center: [-24, 15.9],
    zoom: 9,
    isSmall: true,
    color: "#E6332A",
  },
  {
    id: "624",
    name: "Guiné-Bissau",
    topoName: "Guinea-Bissau",
    capital: "Bissau",
    capitalCoords: [-15.5977, 11.8636],
    center: [-15, 12],
    zoom: 8,
    isSmall: true,
    color: "#FDDE68",
  },
  {
    id: "508",
    name: "Moçambique",
    topoName: "Mozambique",
    capital: "Maputo",
    capitalCoords: [32.5732, -25.9692],
    center: [35, -18],
    zoom: 3,
    isSmall: false,
    color: "#EE7B7D",
  },
  {
    id: "678",
    name: "São Tomé e Príncipe",
    topoName: "Sao Tome and Principe",
    capital: "São Tomé",
    capitalCoords: [6.7273, 0.3365],
    center: [7, 0.9],
    zoom: 12,
    isSmall: true,
    color: "#FFFFFF",
  },
  {
    id: "626",
    name: "Timor-Leste",
    topoName: "Timor-Leste",
    capital: "Díli",
    capitalCoords: [125.5603, -8.5569],
    center: [125.9, -8.8],
    zoom: 9,
    isSmall: true,
    color: "#A7A9AC",
  },
];

export const BRAND = {
  bg: "#111111",
  surface: "#1D1D1B",
  land: "#1A1A1A",
  landSoft: "#212121",
  stroke: "#2E2E2E",
  strokeStrong: "#464643",
  palop: "#3B3B3B",
  yellow: "#FCCB1C",
  yellowSoft: "#FDDE68",
  red: "#E6332A",
  white: "#FFFFFF",
  gray: "#818284",
} as const;

export interface GeographyData {
  id?: string | number;
  rsmKey: string;
  properties?: { name?: string };
  geometry?: { type: string; coordinates: unknown };
}

export const matchCountry = (
  geography: GeographyData,
): MapCountry | undefined => {
  const id = String(geography.id ?? "").padStart(3, "0");
  const name = String(geography.properties?.name ?? "").toLowerCase();

  return MAP_COUNTRIES.find(
    (country) => country.id === id || country.topoName.toLowerCase() === name,
  );
};

// Primeira longitude que aparece na geometria: chega para escalonar as
// animacoes de entrada de oeste para este, sem calcular centroides.
export const approximateLongitude = (geography: GeographyData): number => {
  let value: unknown = geography.geometry?.coordinates;

  while (Array.isArray(value) && Array.isArray(value[0])) value = value[0];

  return Array.isArray(value) && typeof value[0] === "number" ? value[0] : 0;
};

// O Geography aplica style[estado]: tudo o que tem de valer sempre (como o
// atraso --d das animacoes) vai para os tres estados.
type StyleWithVars = React.CSSProperties & Record<`--${string}`, string>;

export const geoStyle = (
  base: StyleWithVars = {},
  hover: StyleWithVars = {},
) =>
  ({
    default: { outline: "none", ...base },
    hover: { outline: "none", ...base, ...hover },
    pressed: { outline: "none", ...base, ...hover },
  }) as never;

export interface CountryStats {
  individual: number;
  company: number;
  festival: number;
  institution: number;
  total: number;
  /** Quantos deste pais vivem fora dele (cidade "Diaspora"). */
  diaspora: number;
}

const EMPTY: CountryStats = {
  individual: 0,
  company: 0,
  festival: 0,
  institution: 0,
  total: 0,
  diaspora: 0,
};

// Numeros por pais a partir dos mesmos perfis da pagina REDE (a lista vem da
// API e fica em cache entre os quatro mapas). Na pagina REDE chegam os perfis
// ja filtrados pela pesquisa, para o mapa acompanhar a lista.
//
// A Diaspora e de cada pais: quem vive fora conta no seu pais, e tambem a parte.
export const useCountryStats = (scoped?: ProfileType[]) => {
  const network = useNetworkProfiles();
  const profiles = scoped ?? network.profiles;
  const { status } = network;

  return useMemo(() => {
    const typeIds = getTaxonomy().profileTypeIdBySlug;
    const idByValue = new Map(
      MAP_COUNTRIES.map((country) => [
        normalizeCountryValue(country.name),
        country.id,
      ]),
    );

    const byId: Record<string, CountryStats> = Object.fromEntries(
      MAP_COUNTRIES.map((country) => [country.id, { ...EMPTY }]),
    );

    profiles.forEach((profile: ProfileType) => {
      const id = profile.country && idByValue.get(profile.country);
      if (!id) return;

      if (profile.type === typeIds.empresa) byId[id].company += 1;
      else if (profile.type === typeIds.festival) byId[id].festival += 1;
      else if (profile.type === typeIds.instituicao) byId[id].institution += 1;
      else byId[id].individual += 1;

      byId[id].total += 1;
      if (isDiaspora(profile.city)) byId[id].diaspora += 1;
    });

    const totals = Object.values(byId).reduce(
      (sum, stats) => ({
        individual: sum.individual + stats.individual,
        company: sum.company + stats.company,
        festival: sum.festival + stats.festival,
        institution: sum.institution + stats.institution,
        total: sum.total + stats.total,
        diaspora: sum.diaspora + stats.diaspora,
      }),
      { ...EMPTY },
    );

    const max = Math.max(0, ...Object.values(byId).map((stats) => stats.total));

    return { status, byId, totals, max };
  }, [profiles, status]);
};

export type CountryStatsState = ReturnType<typeof useCountryStats>;

// Enquanto os perfis nao chegam nao mostramos zeros: seriam lidos como
// "este pais nao tem ninguem".
export const formatStat = (status: NetworkProfilesStatus, value: number) =>
  status === "ready" ? value.toLocaleString("pt-PT") : "–";

// Os numeros de cada pais: um por tipo de perfil, e a sua Diaspora.
export const statRows = (stats: CountryStats): [string, number][] => [
  ["Profissionais", stats.individual],
  ["Empresas", stats.company],
  ["Festivais", stats.festival],
  ["Instituições", stats.institution],
  ["Na Diáspora", stats.diaspora],
];

// Dispara uma unica vez, quando o mapa entra no ecra: as animacoes de entrada
// tem de acontecer a frente da cliente, nao enquanto ela esta noutro mapa.
export const useInView = (
  ref: RefObject<Element | null>,
  threshold = 0.35,
) => {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || inView) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, threshold, inView]);

  return inView;
};

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

// Contador que sobe ate ao valor; ao mudar de valor parte do anterior.
// O atraso so vale na primeira subida (com o numero ainda a zero), para a
// contagem acontecer depois de o numero aparecer no ecra e nao escondida.
export const useCountUp = (
  target: number,
  active: boolean,
  duration = 1400,
  delay = 0,
) => {
  const [value, setValue] = useState(0);
  const valueRef = useRef(0);
  const activatedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let frame = 0;
    const from = valueRef.current;
    const now = performance.now();
    activatedAt.current ??= now;
    // Conta a partir de quando o mapa entrou no ecra: se os perfis chegam
    // depois, nao se espera o atraso outra vez.
    const start =
      from === 0 ? Math.max(now, activatedAt.current + delay) : now;

    const tick = (now: number) => {
      const progress = reduced
        ? 1
        : Math.max(0, Math.min(1, (now - start) / duration));
      valueRef.current = Math.round(
        from + (target - from) * easeOutCubic(progress),
      );
      setValue(valueRef.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration, delay]);

  return value;
};

export const CountUp: React.FC<{
  value: number;
  active: boolean;
  status: NetworkProfilesStatus;
  duration?: number;
  delay?: number;
}> = ({ value, active, status, duration, delay }) => {
  const current = useCountUp(
    status === "ready" ? value : 0,
    active,
    duration,
    delay,
  );
  return <>{formatStat(status, current)}</>;
};
