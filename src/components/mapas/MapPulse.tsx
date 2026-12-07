"use client";

import { ArrowLeft, ChevronDown, MapPin } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";

import { cn } from "@/lib/utils";
import {
  BRAND,
  Coordinates,
  CountUp,
  GEO_URL,
  GeographyData,
  MAP_COUNTRIES,
  MapCountry,
  approximateLongitude,
  geoStyle,
  matchCountry,
  statRows,
  useCountryStats,
  useInView,
} from "./shared";

// Opcao 01 — inspirada no mapa-1: o mapa ocupa o palco, o titulo entra em
// "pilulas", os numeros sobem e escolher um pais faz zoom com um cartao.

const WIDTH = 1600;
const HEIGHT = 900;
const OVERVIEW: View = { center: [46, -2], zoom: 1 };

interface View {
  center: Coordinates;
  zoom: number;
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Leva a camara de um sitio para outro; o zoom interpola em escala
// logaritmica para a viagem parecer constante.
const useCamera = () => {
  const [view, setView] = useState<View>(OVERVIEW);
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
      const t = reduced ? 1 : Math.min(1, (now - start) / duration);
      const k = easeInOutCubic(t);
      const next: View = {
        center: [
          from.center[0] + (target.center[0] - from.center[0]) * k,
          from.center[1] + (target.center[1] - from.center[1]) * k,
        ],
        zoom: Math.exp(
          Math.log(from.zoom) + (Math.log(target.zoom) - Math.log(from.zoom)) * k,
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
  delay: number;
}> = ({ value, label, highlight, compact, delay }) => (
  <div
    className={cn(
      "mp-anim mp-slide-left flex items-center gap-4 border-b border-white/15 last:border-b-0",
      compact ? "py-3" : "py-4",
    )}
    style={{ "--d": `${delay}ms` } as React.CSSProperties}
  >
    <span
      className={cn(
        "min-w-[3ch] leading-none font-bold tabular-nums",
        compact ? "text-5xl xl:text-6xl" : "text-5xl xl:text-7xl",
        highlight ? "text-rede-yellow" : "text-white",
      )}
    >
      {value}
    </span>
    <span className="max-w-[9rem] text-xs leading-tight font-medium text-white/80 xl:text-sm">
      {label}
    </span>
  </div>
);

export const MapPulse: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef);
  const { status, byId, totals } = useCountryStats();
  const { view, flyTo } = useCamera();

  const [selected, setSelected] = useState<MapCountry | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState(0);

  // Enquanto ninguem escolhe um pais, o destaque passeia pelos seis.
  useEffect(() => {
    if (!inView || selected || hoveredId) return;

    const timer = window.setInterval(
      () => setSpotlight((index) => (index + 1) % MAP_COUNTRIES.length),
      2800,
    );
    return () => window.clearInterval(timer);
  }, [inView, selected, hoveredId]);

  // A primeira entrada acompanha o mapa a aparecer; depois, ao trocar de
  // pais, os textos entram logo.
  const [intro, setIntro] = useState(true);
  const delay = (first: number, later: number) => `${intro ? first : later}ms`;

  const select = useCallback(
    (country: MapCountry | null) => {
      setIntro(false);
      setSelected(country);
      flyTo(country ? { center: country.center, zoom: country.zoom } : OVERVIEW);
    },
    [flyTo],
  );

  const spotlightId = hoveredId ?? MAP_COUNTRIES[spotlight].id;
  const zoomed = selected !== null;
  // Os marcadores mantem o tamanho no ecra durante o zoom.
  const k = 1 / view.zoom;

  // A terra que nao e PALOP nao muda: fica memorizada para o zoom nao a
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
                fill={BRAND.land}
                stroke={BRAND.stroke}
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
                className="mp-anim mp-fade"
                style={geoStyle({
                  "--d": `${Math.round((approximateLongitude(geography) + 180) * 3)}ms`,
                })}
              />
            ))
        }
      </Geographies>
    ),
    [],
  );

  // Os mesmos numeros do cartao da REDE quando ha pais; os totais quando nao.
  const stats: {
    label: string;
    short: string;
    value: number;
    status: typeof status;
    highlight?: boolean;
  }[] = selected
    ? statRows(byId[selected.id]).map(([label, value], index) => ({
        label: label.toLowerCase(),
        short: label,
        value,
        status: index < 2 ? status : "ready",
        highlight: index === 0,
      }))
    : [
        { label: "profissionais registados", short: "Profissionais", value: totals.individual, status },
        { label: "empresas do audiovisual", short: "Empresas", value: totals.company, status },
        {
          label: "países ligados numa só rede",
          short: "Países",
          value: MAP_COUNTRIES.length,
          status: "ready",
          highlight: true,
        },
      ];

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className="mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-rede-bg"
    >
      <div className="relative w-full overflow-x-auto lg:overflow-hidden">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 494, center: OVERVIEW.center }}
          width={WIDTH}
          height={HEIGHT}
          className="block h-auto w-[1100px] lg:w-full"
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

                  const isSelected = selected?.id === country.id;
                  const isLit = isSelected || spotlightId === country.id;
                  const dimmed = zoomed && !isSelected;

                  return (
                    <g key={geography.rsmKey}>
                      <Geography
                        geography={geography}
                        fill={
                          isSelected
                            ? BRAND.yellow
                            : isLit
                              ? "#5A4A12"
                              : BRAND.palop
                        }
                        stroke={BRAND.strokeStrong}
                        strokeWidth={0.8}
                        vectorEffect="non-scaling-stroke"
                        className="mp-anim mp-fade"
                        onMouseEnter={() => setHoveredId(country.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => select(country)}
                        style={geoStyle(
                          {
                            "--d": "900ms",
                            cursor: "pointer",
                            opacity: dimmed ? 0.45 : 1,
                            transition: "fill 400ms ease, opacity 600ms ease",
                          },
                          { fill: isSelected ? BRAND.yellow : "#6B5714" },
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
                        style={geoStyle({ "--d": "500ms", pointerEvents: "none" })}
                      />
                    </g>
                  );
                })
              }
            </Geographies>

            {MAP_COUNTRIES.map((country, index) => {
              const isSelected = selected?.id === country.id;
              const isLit = isSelected || spotlightId === country.id;

              return (
                <Marker key={country.id} coordinates={country.capitalCoords}>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver ${country.name}`}
                    onClick={() => select(country)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        select(country);
                      }
                    }}
                    onMouseEnter={() => setHoveredId(country.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    transform={`scale(${k})`}
                    className="cursor-pointer outline-none"
                  >
                    <g
                      className="mp-anim mp-pop"
                      style={{ "--d": `${1400 + index * 120}ms` } as React.CSSProperties}
                    >
                      <circle r={22} fill="transparent" />
                      <circle
                        r={6}
                        fill="none"
                        stroke={isLit ? BRAND.yellow : BRAND.white}
                        strokeWidth={1.5}
                        className="mp-pulse"
                        style={{ "--d": `${index * 400}ms` } as React.CSSProperties}
                      />
                      <circle
                        r={10}
                        fill={isLit ? "rgba(252,203,28,0.18)" : "rgba(255,255,255,0.08)"}
                        stroke={isLit ? BRAND.yellow : "rgba(255,255,255,0.55)"}
                        strokeWidth={1.2}
                        style={{ transition: "all 300ms ease" }}
                      />
                      <circle r={3.5} fill={isLit ? BRAND.yellow : BRAND.white} />
                    </g>

                    {/* Etiqueta com haste, como no exemplo (so no pais em destaque). */}
                    <g
                      style={{
                        opacity: isLit && !zoomed ? 1 : 0,
                        transform: `translateY(${isLit && !zoomed ? 0 : 8}px)`,
                        transition: "opacity 400ms ease, transform 500ms cubic-bezier(0.22,1,0.36,1)",
                        pointerEvents: "none",
                      }}
                    >
                      <line x1={0} y1={-12} x2={0} y2={-44} stroke={BRAND.white} strokeWidth={1.2} />
                      <text
                        y={-54}
                        textAnchor="middle"
                        fill={BRAND.white}
                        fontSize={20}
                        fontWeight={600}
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

      {/* Titulo em pilulas. Ao escolher um pais a disposicao nao muda: so o
          texto, que volta a entrar com a mesma animacao. */}
      <div
        key={`title-${selected?.id ?? "all"}`}
        className="absolute top-6 left-6 flex flex-col items-start gap-2 lg:top-10 lg:left-10"
      >
        <span
          className="mp-anim mp-pill rounded-2xl bg-white px-4 py-1 text-2xl font-bold text-rede-bg lg:text-5xl"
          style={{ "--d": delay(300, 100) } as React.CSSProperties}
        >
          REDE
        </span>
        <span
          className="mp-anim mp-pill rounded-2xl bg-white px-4 py-1 text-xl font-bold text-rede-bg lg:text-4xl"
          style={{ "--d": delay(500, 220) } as React.CSSProperties}
        >
          {selected ? selected.name : "de profissionais"}
        </span>
        <span
          className="mp-anim mp-pill mt-1 flex items-center gap-2 rounded-xl bg-rede-yellow px-3 py-1.5 text-sm font-semibold text-rede-bg lg:text-lg"
          style={{ "--d": delay(700, 340) } as React.CSSProperties}
        >
          <MapPin className="size-4 lg:size-5" />
          {selected ? selected.capital : "PALOP + Timor-Leste"}
        </span>
        {selected && (
          <button
            type="button"
            onClick={() => select(null)}
            className="mp-anim mp-fade-up mt-2 flex items-center gap-1.5 text-sm font-medium text-white/70 transition-colors hover:text-rede-yellow"
            style={{ "--d": delay(900, 500) } as React.CSSProperties}
          >
            <ArrowLeft className="size-4" /> Ver todos os países
          </button>
        )}
      </div>

      {/* Escolha de pais (o mesmo que clicar no mapa). */}
      <label
        className="mp-anim mp-fade-up absolute bottom-28 left-4 lg:top-10 lg:right-10 lg:bottom-auto lg:left-auto"
        style={{ "--d": "800ms" } as React.CSSProperties}
      >
        <span className="sr-only">Escolher país</span>
        <select
          value={selected?.id ?? ""}
          onChange={(event) =>
            select(MAP_COUNTRIES.find((c) => c.id === event.target.value) ?? null)
          }
          className="h-11 w-56 cursor-pointer appearance-none rounded-xl border border-white/10 bg-white px-4 pr-10 text-sm font-medium text-rede-bg shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow"
        >
          <option value="">Escolhe o país</option>
          {MAP_COUNTRIES.map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-rede-bg" />
      </label>

      {/* Numeros: os gerais ou os do pais escolhido, no mesmo sitio. */}
      <div
        key={`stats-${selected?.id ?? "all"}`}
        className="absolute top-1/2 right-6 hidden w-[24%] -translate-y-1/2 lg:block xl:right-[14%] xl:w-[22%]"
      >
        {stats.map((stat, index) => (
          <StatBlock
            key={stat.label}
            delay={(intro ? 1100 : 400) + index * 150}
            highlight={stat.highlight}
            compact={stats.length > 3}
            value={<CountUp value={stat.value} active={inView} status={stat.status} />}
            label={stat.label}
          />
        ))}
      </div>

      <div className="absolute bottom-6 left-6 hidden max-w-xs lg:bottom-10 lg:left-10 lg:block">
        <p
          className="mp-anim mp-fade-up text-xs leading-relaxed text-white/70"
          style={{ "--d": "1600ms" } as React.CSSProperties}
        >
          Conecta-te a realizadores, produtores, técnicos e criativos dos PALOP
          + Timor-Leste. Escolhe um país para ver a sua rede.
        </p>
      </div>

      {/* Em ecras pequenos os numeros ficam por baixo do mapa. */}
      <div
        key={`mobile-${selected?.id ?? "all"}`}
        className={cn(
          "grid gap-2 border-t border-white/10 px-4 py-5 lg:hidden",
          stats.length > 3 ? "grid-cols-4" : "grid-cols-3",
        )}
      >
        {stats.map((stat) => (
          <div key={stat.label} className="text-center">
            <p
              className={cn(
                "text-3xl font-bold tabular-nums",
                stat.highlight ? "text-rede-yellow" : "text-white",
              )}
            >
              <CountUp value={stat.value} active={inView} status={stat.status} />
            </p>
            <p className="text-xs text-white/70">{stat.short}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
