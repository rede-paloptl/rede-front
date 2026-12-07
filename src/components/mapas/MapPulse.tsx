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
  formatStat,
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
  delay: number;
}> = ({ value, label, highlight, delay }) => (
  <div
    className="mp-anim mp-slide-left flex items-center gap-4 border-b border-white/15 py-4 last:border-b-0"
    style={{ "--d": `${delay}ms` } as React.CSSProperties}
  >
    <span
      className={cn(
        "min-w-[3ch] text-5xl leading-none font-bold tabular-nums xl:text-7xl",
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

  const select = useCallback(
    (country: MapCountry | null) => {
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

  const selectedStats = selected ? byId[selected.id] : null;

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className="mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-rede-bg"
    >
      {/* Brilho amarelo que respira atras do mapa. */}
      <div
        aria-hidden
        className="mp-breathe pointer-events-none absolute top-1/2 left-[45%] size-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(252,203,28,0.16)_0%,rgba(252,203,28,0)_100%)]"
      />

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

      {/* Titulo em pilulas. */}
      <div
        className={cn(
          "pointer-events-none absolute top-6 left-6 flex flex-col items-start gap-2 transition-all duration-700 lg:top-10 lg:left-10",
          zoomed && "-translate-y-4 opacity-0",
        )}
      >
        <span
          className="mp-anim mp-pill rounded-2xl bg-white px-4 py-1 text-2xl font-bold text-rede-bg lg:text-5xl"
          style={{ "--d": "300ms" } as React.CSSProperties}
        >
          REDE
        </span>
        <span
          className="mp-anim mp-pill rounded-2xl bg-white px-4 py-1 text-xl font-bold text-rede-bg lg:text-4xl"
          style={{ "--d": "500ms" } as React.CSSProperties}
        >
          de profissionais
        </span>
        <span
          className="mp-anim mp-pill mt-1 flex items-center gap-2 rounded-xl bg-rede-yellow px-3 py-1.5 text-sm font-semibold text-rede-bg lg:text-lg"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <MapPin className="size-4 lg:size-5" />
          PALOP + Timor-Leste
        </span>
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

      {/* Numeros gerais. */}
      <div
        className={cn(
          "absolute top-1/2 right-6 hidden w-[24%] -translate-y-1/2 transition-all duration-700 lg:block xl:right-[14%] xl:w-[22%]",
          zoomed && "translate-x-10 opacity-0",
        )}
      >
        <StatBlock
          delay={1100}
          value={<CountUp value={totals.individual} active={inView} status={status} />}
          label="profissionais registados"
        />
        <StatBlock
          delay={1250}
          value={<CountUp value={totals.company} active={inView} status={status} />}
          label="empresas do audiovisual"
        />
        <StatBlock
          delay={1400}
          highlight
          value={<CountUp value={MAP_COUNTRIES.length} active={inView} status="ready" />}
          label="países ligados numa só rede"
        />
      </div>

      <div
        className={cn(
          "absolute bottom-6 left-6 hidden max-w-xs transition-opacity duration-700 lg:bottom-10 lg:left-10 lg:block",
          zoomed && "pointer-events-none opacity-0",
        )}
      >
        <p
          className="mp-anim mp-fade-up text-xs leading-relaxed text-white/70"
          style={{ "--d": "1600ms" } as React.CSSProperties}
        >
          Conecta-te a realizadores, produtores, técnicos e criativos dos PALOP
          + Timor-Leste. Escolhe um país para ver a sua rede.
        </p>
      </div>

      {/* Etiqueta grande do pais escolhido. */}
      {selected && (
        <div
          key={selected.id}
          className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2"
        >
          <span className="mp-anim mp-pill block rounded-2xl bg-white px-6 py-2 text-2xl font-bold whitespace-nowrap text-rede-bg shadow-2xl lg:text-5xl" style={{ "--d": "700ms" } as React.CSSProperties}>
            {selected.name}
          </span>
        </div>
      )}

      {selected && selectedStats && (
        <div
          key={`card-${selected.id}`}
          className="mp-anim mp-slide-left absolute right-4 bottom-4 w-64 rounded-2xl bg-rede-yellow p-5 text-rede-bg shadow-[0_12px_40px_rgba(0,0,0,0.5)] lg:right-10 lg:bottom-10 lg:w-72 lg:p-6"
          style={{ "--d": "900ms" } as React.CSSProperties}
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase opacity-70">
            <MapPin className="size-3.5" /> {selected.capital}
          </p>
          <h3 className="mt-1 mb-4 text-2xl leading-tight font-bold">
            {selected.name}
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            {statRows(selectedStats).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium opacity-70">{label}</dt>
                <dd className="text-3xl leading-none font-bold tabular-nums">
                  {formatStat(status, value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {selected && (
        <button
          type="button"
          onClick={() => select(null)}
          className="mp-anim mp-fade-up absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-rede-bg/80 px-4 py-2 text-sm font-medium text-white backdrop-blur transition-colors hover:border-rede-yellow hover:text-rede-yellow lg:bottom-10 lg:left-10"
          style={{ "--d": "600ms" } as React.CSSProperties}
        >
          <ArrowLeft className="size-4" /> Ver todos os países
        </button>
      )}

      {/* Em ecras pequenos os numeros ficam por baixo do mapa. */}
      <div className="grid grid-cols-3 gap-2 border-t border-white/10 px-4 py-5 lg:hidden">
        {[
          ["Profissionais", totals.individual, false],
          ["Empresas", totals.company, false],
          ["Países", MAP_COUNTRIES.length, true],
        ].map(([label, value, highlight]) => (
          <div key={label as string} className="text-center">
            <p
              className={cn(
                "text-3xl font-bold tabular-nums",
                highlight ? "text-rede-yellow" : "text-white",
              )}
            >
              <CountUp
                value={value as number}
                active={inView}
                status={highlight ? "ready" : status}
              />
            </p>
            <p className="text-xs text-white/70">{label as string}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
