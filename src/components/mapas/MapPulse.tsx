"use client";

import { ArrowLeft, MapPin } from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";

import { cn } from "@/lib/utils";
import { ProfileType } from "../ProfileCard";
import {
  BRAND,
  Coordinates,
  CountUp,
  CountryStats,
  GEO_URL,
  GeographyData,
  MAP_COUNTRIES,
  approximateLongitude,
  formatStat,
  geoStyle,
  matchCountry,
  statRows,
  useCountryStats,
  useInView,
} from "./shared";

// Opcao 01 "Pulso" — a escolhida pela cliente. O mapa fica ao fundo; o titulo
// e os numeros a esquerda; a direita o cartao de vidro com cada pais, que
// tambem serve para escolher. Escolher faz zoom e troca o titulo e os numeros
// no mesmo sitio. A Diaspora e de cada pais: aparece nos numeros de cada um.
//
// layout "suggestion" (proposta de melhoria, em /mapas): um so cartao a
// direita. Comeca com os numeros da rede inteira; ao clicar num pais (no mapa
// ou num marcador) passa a lista de paises do cartao da REDE, com o escolhido
// aberto e os numeros a deslizar.

const WIDTH = 1600;
const HEIGHT = 900;
// Escala da projeccao: um pouco maior, para os paises nao ficarem pequenos.
const SCALE = 520;
// Africa a esquerda e Timor-Leste inteiro, com folga, a direita.
const OVERVIEW: View = { center: [48, 5], zoom: 1 };
// No zoom o pais fica um pouco a esquerda do centro (em pixeis do mapa).
const ZOOM_SHIFT_LEFT = 140;
// Sem o cartao da direita, Africa chega-se para a direita: o cartao da
// esquerda nao tapa Cabo Verde nem a Guine-Bissau.
const OVERVIEW_SUGGESTION: View = { center: [24, -2], zoom: 1 };

// Cores do mapa 2, 50% mais claras: terra cinzenta; os paises da REDE mais
// claros ainda.
const COLORS = {
  land: "#404040",
  landStroke: BRAND.bg,
  palop: "#A1A1A1",
  lit: "#FDDE68",
  selected: BRAND.yellow,
} as const;

interface View {
  center: Coordinates;
  zoom: number;
}

interface Place {
  key: string;
  name: string;
  subtitle: string;
  view: View;
}

// Pixeis (no mapa de 1600) por grau de longitude, com a escala da projeccao.
const DEGREE = (SCALE * Math.PI) / 180;

const PLACES: Place[] = MAP_COUNTRIES.map((country) => ({
  key: country.id,
  name: country.name,
  subtitle: country.capital,
  view: {
    // Mover o centro para este empurra o pais para a esquerda do ecra.
    center: [
      country.center[0] + ZOOM_SHIFT_LEFT / (DEGREE * country.zoom),
      country.center[1],
    ],
    zoom: country.zoom,
  },
}));
const AFRICA_LONGITUDE = 20;

// Coluna do cartao amarelo, sobre o Oceano Indico (--u vem do palco).
const CARD_COLUMN =
  "left-[calc(50%+305*var(--u))] w-[26%] max-w-[300px] -translate-x-1/2 xl:w-[21%]";

const placeOf = (key: string | null) =>
  PLACES.find((place) => place.key === key) ?? null;


const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Leva a camara de um sitio para outro; o zoom interpola em escala
// logaritmica para a viagem parecer constante.
const useCamera = (initial: View) => {
  const [view, setView] = useState<View>(initial);
  const viewRef = useRef(view);
  const frameRef = useRef(0);

  const flyTo = useCallback((target: View, duration = 1400) => {
    cancelAnimationFrame(frameRef.current);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const from = viewRef.current;
    const start = performance.now();

    const tick = (now: number) => {
      const t =
        reduced || duration <= 0 ? 1 : Math.min(1, (now - start) / duration);
      const k = easeInOutCubic(t);
      const next: View = {
        center: [
          from.center[0] + (target.center[0] - from.center[0]) * k,
          from.center[1] + (target.center[1] - from.center[1]) * k,
        ],
        zoom: Math.exp(
          Math.log(from.zoom) +
            (Math.log(target.zoom) - Math.log(from.zoom)) * k,
        ),
      };

      viewRef.current = next;
      setView(next);

      if (t < 1) frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  return { view, flyTo };
};

const StatBlock: React.FC<{
  value: React.ReactNode;
  label: string;
  highlight?: boolean;
  compact?: boolean;
  delay: string;
}> = ({ value, label, highlight, compact, delay }) => (
  <div
    className="mp-anim mp-fade-up flex items-center gap-4 border-b border-white/15 py-2 last:border-b-0"
    style={{ "--d": delay } as React.CSSProperties}
  >
    <span
      className={cn(
        "min-w-[3ch] font-bold tabular-nums",
        compact ? "text-4xl" : "text-[clamp(1.5rem,min(4.2dvh,3.2vw),3rem)]",
        highlight ? "text-rede-yellow" : "text-white",
        // No fim: um text-[...] depois dele anulava-o.
        "leading-none",
      )}
    >
      {value}
    </span>
    <span
      className={cn(
        "leading-tight font-medium text-white/80",
        compact ? "max-w-[9rem] text-xs xl:text-sm" : "text-xs xl:text-base",
      )}
    >
      {label}
    </span>
  </div>
);

export interface MapPulseProps {
  /** Escolha controlada por fora (a pagina REDE liga-a aos filtros). */
  selectedKey?: string | null;
  onSelectKey?: (key: string | null) => void;
  /** Perfis a contar; sem isto conta a rede inteira. */
  profiles?: ProfileType[];
  /** "suggestion": sem o cartao da direita; o da esquerda muda com o mapa. */
  layout?: "chosen" | "suggestion";
  className?: string;
}

export const MapPulse: React.FC<MapPulseProps> = ({
  selectedKey,
  onSelectKey,
  profiles,
  layout = "chosen",
  className,
}) => {
  const isSuggestion = layout === "suggestion";
  const overview = isSuggestion ? OVERVIEW_SUGGESTION : OVERVIEW;
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, 0.2);
  const { status, byId, totals, max } = useCountryStats(profiles);

  const [ownKey, setOwnKey] = useState<string | null>(null);
  const isControlled = selectedKey !== undefined;
  const activeKey = isControlled ? selectedKey : ownKey;
  const selected = placeOf(activeKey);

  const { view, flyTo } = useCamera(selected?.view ?? overview);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState(0);

  // A primeira entrada acompanha o mapa a aparecer; depois, ao trocar de
  // sitio, os textos entram logo.
  const [intro, setIntro] = useState(true);
  const [shownKey, setShownKey] = useState(activeKey);
  if (shownKey !== activeKey) {
    setShownKey(activeKey);
    setIntro(false);
  }
  const delay = (first: number, later: number) => `${intro ? first : later}ms`;

  // A camara segue a escolha, venha ela do mapa ou dos filtros da pagina.
  const firstFlight = useRef(true);
  useEffect(() => {
    if (firstFlight.current) {
      firstFlight.current = false;
      return;
    }
    flyTo(placeOf(activeKey)?.view ?? overview);
  }, [activeKey, flyTo, overview]);

  // No telemovel o mapa e mais largo que o ecra: na proposta abre ja com
  // Africa ao centro, em vez da America do Sul.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!isSuggestion || !scroller) return;

    const africa = (WIDTH / 2 + (AFRICA_LONGITUDE - overview.center[0]) * DEGREE) / WIDTH;
    scroller.scrollLeft = africa * scroller.scrollWidth - scroller.clientWidth / 2;
  }, [isSuggestion, overview]);

  // Enquanto ninguem escolhe, o destaque passeia pelos paises.
  useEffect(() => {
    if (!inView || selected || hoveredKey) return;

    const timer = window.setInterval(
      () => setSpotlight((index) => (index + 1) % PLACES.length),
      2800,
    );
    return () => window.clearInterval(timer);
  }, [inView, selected, hoveredKey]);

  // Na proposta a lista entra com o pais fechado e abre-se logo a seguir,
  // para os numeros deslizarem tambem na primeira escolha.
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!isSuggestion) return;
    const timer = window.setTimeout(() => setRevealedKey(activeKey), 250);
    return () => window.clearTimeout(timer);
  }, [isSuggestion, activeKey]);

  const choose = useCallback(
    (key: string | null) => {
      if (!isControlled) setOwnKey(key);
      onSelectKey?.(key);
    },
    [isControlled, onSelectKey],
  );

  const litKey = selected?.key ?? hoveredKey ?? PLACES[spotlight].key;
  const zoomed = selected !== null;
  // Os marcadores mantem o tamanho no ecra durante o zoom.
  const k = 1 / view.zoom;

  const statsOf = (key: string): CountryStats => byId[key];

  // Mais gente, quadrado mais intenso (como no cartao do mapa 4).
  const intensity = (key: string) =>
    status === "ready" && max > 0
      ? 0.35 + 0.65 * Math.min(1, statsOf(key).total / max)
      : 0.6;

  // A terra que nao e da REDE nao muda: fica memorizada para o zoom nao a
  // redesenhar a cada frame.
  const world = useMemo(
    () => (
      <Geographies geography={GEO_URL}>
        {({ geographies }: { geographies: GeographyData[] }) =>
          geographies
            .filter((geography) => !matchCountry(geography))
            .map((geography) => (
              <Geography
                key={geography.rsmKey}
                geography={geography}
                fill={COLORS.land}
                stroke={COLORS.landStroke}
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
                className="mp-anim mp-fade"
                style={geoStyle({
                  "--d": `${Math.round((approximateLongitude(geography) + 180) * 3)}ms`,
                  pointerEvents: "none",
                })}
              />
            ))
        }
      </Geographies>
    ),
    [],
  );

  // Os numeros seguem so a escolha: passar no mapa acende o pais, mas o
  // cartao so muda ao clicar.
  const shown = selected;

  // Os mesmos numeros do cartao da REDE quando ha escolha; os totais quando nao.
  const stats: {
    label: string;
    short: string;
    value: number;
    status: typeof status;
    highlight?: boolean;
  }[] = shown
    ? statRows(statsOf(shown.key)).map(([label, value], index) => ({
        label: label.toLowerCase(),
        short: label,
        value,
        status,
        highlight: index === 0,
      }))
    : [
        {
          label: "profissionais registados",
          short: "Profissionais",
          value: totals.individual,
          status,
        },
        {
          label: "empresas do audiovisual",
          short: "Empresas",
          value: totals.company,
          status,
        },
        {
          label: "festivais",
          short: "Festivais",
          value: totals.festival,
          status,
        },
        {
          label: "instituições",
          short: "Instituições",
          value: totals.institution,
          status,
        },
        {
          label: "na Diáspora",
          short: "Diáspora",
          value: totals.diaspora,
          status,
        },
        {
          label: "países numa só rede",
          short: "Países",
          value: MAP_COUNTRIES.length,
          status: "ready",
          highlight: true,
        },
      ];

  const titleKey = selected?.key ?? "all";
  const statsKey = shown?.key ?? "all";
  const statDelay = delay;

  const card = (
    <div className="flex flex-col rounded-2xl bg-rede-yellow p-2 text-rede-bg shadow-2xl shadow-black/50 lg:p-3">
      <ul className="flex flex-col" onMouseLeave={() => setHoveredKey(null)}>
        {PLACES.map((place, index) => {
          const isSelected = selected?.key === place.key;
          const isRevealed = isSelected && (!isSuggestion || revealedKey === place.key);
          // O rato no pais clicado nao abre a linha antes do tempo.
          const open = isRevealed || (hoveredKey === place.key && !(isSuggestion && isSelected));
          const placeStats = statsOf(place.key);

          return (
            <li
              key={place.key}
              className="mp-anim mp-slide-left"
              style={
                { "--d": delay(1000 + index * 100, index * 60) } as React.CSSProperties
              }
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => choose(isSelected ? null : place.key)}
                onMouseEnter={() => setHoveredKey(place.key)}
                onFocus={() => setHoveredKey(place.key)}
                onBlur={() => setHoveredKey(null)}
                className={cn(
                  "w-full cursor-pointer rounded-lg px-2 py-1.5 text-right transition-colors duration-300",
                  isSelected
                    ? "bg-rede-bg/15"
                    : open
                      ? "bg-rede-bg/10"
                      : "hover:bg-rede-bg/5",
                )}
              >
                <span className="flex items-center justify-end gap-3">
                  <span
                    className={cn(
                      "text-sm text-rede-bg",
                      isSelected ? "font-bold" : "font-medium",
                    )}
                  >
                    {place.name}
                  </span>
                  <span className="min-w-8 text-sm font-bold text-rede-bg tabular-nums">
                    {formatStat(status, placeStats.total)}
                  </span>
                  <span
                    className="size-4 shrink-0 rounded-[4px] bg-rede-bg transition-transform duration-300"
                    style={{
                      opacity: isSelected ? 1 : intensity(place.key),
                      transform: open ? "scale(1.25)" : undefined,
                    }}
                  />
                </span>
                <span
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
                    open
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <span className="grid grid-cols-2 gap-x-4 gap-y-1 overflow-hidden">
                    {statRows(placeStats).map(([label, value]) => (
                      <span
                        key={label}
                        className="flex items-baseline justify-end gap-1.5 pt-2"
                      >
                        <span className="text-base leading-none font-bold text-rede-bg tabular-nums">
                          {formatStat(status, value)}
                        </span>
                        <span className="text-[11px] text-rede-bg/65">
                          {label}
                        </span>
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  // O numero comeca a contar quando o bloco ja esta a aparecer.
  const statStart = (index: number) =>
    (intro ? 1100 + index * 150 : 400 + index * 120) + 200;

  const statBlocks = stats.map((stat, index) => (
    <StatBlock
      key={stat.label}
      delay={statDelay(1100 + index * 150, 400 + index * 120)}
      highlight={stat.highlight}
      compact={isSuggestion}
      value={
        <CountUp
          value={stat.value}
          active={inView}
          status={stat.status}
          delay={statStart(index)}
        />
      }
      label={stat.label}
    />
  ));

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className={cn(
        "mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-rede-bg",
        // Em desktop ocupa o ecra que sobra por baixo da topbar (h-16), sem
        // scroll. --u e o tamanho no ecra de um pixel do mapa de 1600x900.
        !isSuggestion &&
          "lg:h-[max(calc(100dvh-4rem),32rem)] lg:[--u:min(100vw/1600,max(100dvh-4rem,32rem)/900)]",
        className,
      )}
    >
      <div
        ref={scrollerRef}
        className="relative w-full overflow-x-auto lg:h-full lg:overflow-hidden"
      >
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: SCALE, center: overview.center }}
          width={WIDTH}
          height={HEIGHT}
          // O que sobra dos lados ou em altura mostra mais mundo, em vez de cortar.
          className={cn(
            "block h-auto w-[1100px] lg:w-full",
            !isSuggestion && "lg:h-full lg:overflow-visible",
          )}
          aria-label="Mapa dos PALOP e de Timor-Leste"
        >
          <ZoomableGroup
            center={view.center}
            zoom={view.zoom}
            minZoom={1}
            maxZoom={16}
            filterZoomEvent={() => false}
          >
            {world}

            <Geographies geography={GEO_URL}>
              {({ geographies }: { geographies: GeographyData[] }) =>
                geographies.map((geography) => {
                  const country = matchCountry(geography);
                  if (!country) return null;

                  const isSelected = selected?.key === country.id;
                  const isLit = isSelected || litKey === country.id;
                  const dimmed = zoomed && !isSelected;

                  return (
                    <g key={geography.rsmKey}>
                      <Geography
                        geography={geography}
                        fill={
                          isSelected
                            ? COLORS.selected
                            : isLit
                              ? COLORS.lit
                              : COLORS.palop
                        }
                        stroke={BRAND.bg}
                        strokeWidth={0.8}
                        vectorEffect="non-scaling-stroke"
                        className="mp-anim mp-fade"
                        onMouseEnter={() => setHoveredKey(country.id)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onClick={() => choose(isSelected ? null : country.id)}
                        style={geoStyle(
                          {
                            "--d": "900ms",
                            cursor: "pointer",
                            opacity: dimmed ? 0.45 : 1,
                            transition: "fill 400ms ease, opacity 600ms ease",
                          },
                          { fill: isSelected ? COLORS.selected : COLORS.lit },
                        )}
                      />
                      {/* Contorno que se desenha a entrada. */}
                      <Geography
                        geography={geography}
                        fill="none"
                        stroke={BRAND.yellow}
                        strokeWidth={1.4}
                        pathLength={1}
                        vectorEffect="non-scaling-stroke"
                        className="mp-anim mp-draw"
                        style={geoStyle({
                          "--d": "500ms",
                          pointerEvents: "none",
                        })}
                      />
                    </g>
                  );
                })
              }
            </Geographies>

            {MAP_COUNTRIES.map((country, index) => {
              const isSelected = selected?.key === country.id;
              const isLit = isSelected || litKey === country.id;

              return (
                <Marker key={country.id} coordinates={country.capitalCoords}>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver ${country.name}`}
                    onClick={() => choose(isSelected ? null : country.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        choose(isSelected ? null : country.id);
                      }
                    }}
                    onMouseEnter={() => setHoveredKey(country.id)}
                    onMouseLeave={() => setHoveredKey(null)}
                    transform={`scale(${k})`}
                    className="cursor-pointer outline-none"
                  >
                    <g
                      className="mp-anim mp-pop"
                      style={
                        {
                          "--d": `${1400 + index * 120}ms`,
                        } as React.CSSProperties
                      }
                    >
                      <circle r={22} fill="transparent" />
                      <circle
                        r={6}
                        fill="none"
                        stroke={isLit ? BRAND.yellow : BRAND.white}
                        strokeWidth={1.5}
                        className="mp-pulse"
                        style={
                          { "--d": `${index * 400}ms` } as React.CSSProperties
                        }
                      />
                      <circle
                        r={10}
                        fill={
                          isLit
                            ? "rgba(252,203,28,0.18)"
                            : "rgba(255,255,255,0.08)"
                        }
                        stroke={isLit ? BRAND.yellow : "rgba(255,255,255,0.55)"}
                        strokeWidth={1.2}
                        style={{ transition: "all 300ms ease" }}
                      />
                      <circle
                        r={3.5}
                        fill={isLit ? BRAND.yellow : BRAND.white}
                      />
                    </g>

                    {/* Etiqueta com haste, so no pais em destaque. */}
                    <g
                      style={{
                        opacity: isLit && !selected ? 1 : 0,
                        transform: `translateY(${isLit && !selected ? 0 : 8}px)`,
                        transition:
                          "opacity 400ms ease, transform 500ms cubic-bezier(0.22,1,0.36,1)",
                        pointerEvents: "none",
                      }}
                    >
                      <line
                        x1={0}
                        y1={-12}
                        x2={0}
                        y2={-44}
                        stroke={BRAND.white}
                        strokeWidth={1.2}
                      />
                      <text
                        y={-54}
                        textAnchor="middle"
                        fill={BRAND.white}
                        fontSize={20}
                        fontWeight={600}
                        style={{
                          paintOrder: "stroke",
                          stroke: BRAND.bg,
                          strokeWidth: 4,
                        }}
                      >
                        {country.name}
                      </text>
                    </g>
                  </g>
                </Marker>
              );
            })}
          </ZoomableGroup>
        </ComposableMap>
      </div>

      {/* Esquerda: titulo em pilulas e numeros. Ao escolher, a disposicao nao
          muda: so o texto, que volta a entrar com a mesma animacao. */}
      <div className="pointer-events-none absolute top-4 left-4 lg:top-10 lg:left-10">
        <div
          key={`title-${titleKey}`}
          className="flex flex-col items-start gap-2"
        >
          <span
            className="mp-anim mp-pill text-2xl leading-tight font-bold text-white lg:text-5xl"
            style={{ "--d": delay(300, 100) } as React.CSSProperties}
          >
            REDE
          </span>
          <span
            className="mp-anim mp-pill text-xl leading-tight font-bold text-white lg:text-4xl"
            style={{ "--d": delay(500, 220) } as React.CSSProperties}
          >
            {selected ? selected.name : "de profissionais"}
          </span>
          <span
            className="mp-anim mp-pill mt-1 flex items-center gap-2 rounded-xl bg-rede-yellow px-3 py-1 text-xs font-semibold text-rede-bg lg:py-1.5 lg:text-lg"
            style={{ "--d": delay(700, 340) } as React.CSSProperties}
          >
            <MapPin className="size-3.5 lg:size-5" />
            {selected ? selected.subtitle : "PALOP + Timor-Leste"}
          </span>
          {selected && (
            <button
              type="button"
              onClick={() => choose(null)}
              className="mp-anim mp-fade-up pointer-events-auto mt-1 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-white/70 transition-colors hover:text-rede-yellow lg:mt-2 lg:text-sm"
              style={{ "--d": delay(900, 500) } as React.CSSProperties}
            >
              <ArrowLeft className="size-4" /> Ver todos
            </button>
          )}
        </div>
      </div>

      {/* Proposta: os numeros num cartao de vidro a direita, que acompanha o
          mapa (rede inteira, ou o pais em que se passa ou que se escolhe). */}
      {isSuggestion && (
          <div className="absolute top-1/2 right-[124px] hidden w-[320px] -translate-y-1/2 lg:block xl:right-[140px]">
            {selected ? (
              // Depois de escolher: a lista do cartao da REDE, com o pais
              // escolhido aberto (os numeros deslizam).
              <div
                key="card-list"
                className="mp-anim mp-fade-up"
                style={{ "--d": "0ms" } as React.CSSProperties}
              >
                {card}
              </div>
            ) : (
              <div
                key="card-overview"
                className="mp-anim mp-fade-up rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-md"
                style={{ "--d": delay(800, 0) } as React.CSSProperties}
              >
                <div
                  className="mp-anim mp-fade-up flex items-baseline justify-between gap-3 border-b border-white/10 pb-3"
                  style={{ "--d": statDelay(1000, 100) } as React.CSSProperties}
                >
                  <span className="text-base font-bold text-white">Toda a REDE</span>
                  <span className="text-xs text-white/60">PALOP + Timor-Leste</span>
                </div>
                {statBlocks}
                <p className="mt-3 text-[11px] leading-snug text-white/50">
                  Clica num país no mapa para ver os seus números.
                </p>
              </div>
            )}
          </div>
      )}

      {/* Esquerda, a meio (seis linhas tem de caber em ecras baixos): sobre o Atlantico Sul, sem tapar Cabo
          Verde nem a Guine-Bissau. */}
      {!isSuggestion && (
        <div
          key={`stats-${titleKey}`}
          className="pointer-events-none absolute top-[46%] left-10 hidden w-[21%] max-w-[340px] xl:w-[23%] lg:block"
        >
          {statBlocks}
        </div>
      )}

      {/* A altura do titulo, com a letra das descricoes das outras heroes. Na
          REDE acaba onde acaba o cartao amarelo; sempre em 2 linhas,
          cresce para a esquerda. */}
      <div
        className={cn(
          "pointer-events-none absolute top-14 hidden justify-end lg:flex",
          isSuggestion ? "left-[44%] max-w-[480px] pr-10" : CARD_COLUMN,
        )}
      >
        <p
          className="mp-anim mp-fade-up w-max shrink-0 whitespace-nowrap text-base leading-relaxed font-semibold text-rede-white"
          style={{ "--d": delay(900, 500) } as React.CSSProperties}
        >
          Conecta-te a realizadores, produtores, técnicos e
          <br />
          criativos dos PALOP + Timor-Leste e da Diáspora.
        </p>
      </div>

      {/* Direita: o cartao, que tambem serve para escolher. Fica sobre o
          Oceano Indico (nao tapa Timor-Leste) e sai de cena durante o zoom. */}
      {!isSuggestion && (
        <div
          aria-hidden={zoomed}
          inert={zoomed}
          className={cn(
            "absolute top-[60%] hidden -translate-y-1/2 transition-[opacity,translate] duration-500 ease-out lg:block",
            CARD_COLUMN,
            zoomed && "pointer-events-none translate-x-[calc(-50%+2rem)] opacity-0",
          )}
        >
          <div
            className="mp-anim mp-fade-up"
            style={{ "--d": "800ms" } as React.CSSProperties}
          >
            {card}
          </div>
        </div>
      )}

      {/* Em ecras pequenos os numeros e o cartao ficam por baixo do mapa. */}
      <div className="lg:hidden">
        <div
          key={`mobile-${statsKey}`}
          className="grid grid-cols-3 gap-x-2 gap-y-4 border-t border-white/10 px-4 py-5"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p
                className={cn(
                  "text-3xl font-bold tabular-nums",
                  stat.highlight ? "text-rede-yellow" : "text-white",
                )}
              >
                <CountUp
                  value={stat.value}
                  active={inView}
                  status={stat.status}
                />
              </p>
              <p className="text-xs text-white/70">{stat.short}</p>
            </div>
          ))}
        </div>
        {(!isSuggestion || selected) && <div className="px-4 pb-4">{card}</div>}
      </div>
    </div>
  );
};
