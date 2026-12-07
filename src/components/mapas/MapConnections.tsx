"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Graticule,
  Line,
  Marker,
  Sphere,
} from "react-simple-maps";

import { cn } from "@/lib/utils";
import {
  BRAND,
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

// Opcao 04 — inspirada no mapa-4: mapa-mundo a esquerda, titulo e painel de
// vidro a direita. Acrescenta o que da nome a REDE: ligacoes animadas entre
// as capitais dos seis paises.

const PAIRS: [MapCountry, MapCountry][] = MAP_COUNTRIES.flatMap((a, i) =>
  MAP_COUNTRIES.slice(i + 1).map((b) => [a, b] as [MapCountry, MapCountry]),
);

const ANTARCTICA = "010";

export const MapConnections: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef);
  const { status, byId, totals, max } = useCountryStats();
  const [activeId, setActiveId] = useState<string | null>(null);

  const world = useMemo(
    () => (
      <Geographies geography={GEO_URL}>
        {({ geographies }: { geographies: GeographyData[] }) =>
          geographies
            .filter(
              (geography) =>
                !matchCountry(geography) &&
                String(geography.id).padStart(3, "0") !== ANTARCTICA,
            )
            .map((geography) => (
              <Geography
                key={geography.rsmKey}
                geography={geography}
                fill="#232323"
                stroke="#303030"
                strokeWidth={0.4}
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

  // Mais gente, amarelo mais intenso.
  const intensity = (country: MapCountry) =>
    status === "ready" && max > 0 ? 0.35 + 0.65 * (byId[country.id].total / max) : 0.6;

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className="mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-[linear-gradient(135deg,#1D1D1B_0%,#111111_55%,#1a1712_100%)]"
    >
      <div className="grid items-center lg:grid-cols-[1fr_minmax(320px,400px)]">
        <div className="relative">
          <ComposableMap
            projection="geoEqualEarth"
            projectionConfig={{ scale: 175, rotate: [-45, 0, 0] }}
            width={900}
            height={480}
            className="block h-auto w-full"
            aria-label="Mapa-mundo com as ligações entre os países da REDE"
          >
            <Sphere
              id="mp-sphere"
              fill="transparent"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={0.6}
            />
            <Graticule stroke="rgba(255,255,255,0.04)" strokeWidth={0.5} />

            {world}

            <Geographies geography={GEO_URL}>
              {({ geographies }: { geographies: GeographyData[] }) =>
                geographies.map((geography) => {
                  const country = matchCountry(geography);
                  if (!country) return null;

                  const active = activeId === country.id;

                  return (
                    <Geography
                      key={geography.rsmKey}
                      geography={geography}
                      fill={BRAND.yellow}
                      fillOpacity={active ? 1 : intensity(country)}
                      stroke={active ? BRAND.white : BRAND.bg}
                      strokeWidth={0.6}
                      className="mp-anim mp-fade"
                      onMouseEnter={() => setActiveId(country.id)}
                      onMouseLeave={() => setActiveId(null)}
                      style={geoStyle({
                        "--d": "900ms",
                        cursor: "pointer",
                        transition: "fill-opacity 500ms ease",
                      })}
                    />
                  );
                })
              }
            </Geographies>

            {PAIRS.map(([a, b], index) => {
              const linked = activeId === a.id || activeId === b.id;
              const faded = activeId !== null && !linked;
              const delay = 1200 + index * 90;

              return (
                <g key={`${a.id}-${b.id}`} style={{ opacity: faded ? 0.12 : 1, transition: "opacity 400ms ease" }}>
                  <Line
                    from={a.capitalCoords}
                    to={b.capitalCoords}
                    stroke={linked ? BRAND.yellow : "rgba(252,203,28,0.35)"}
                    strokeWidth={linked ? 1.6 : 1}
                    strokeLinecap="round"
                    fill="none"
                    pathLength={1}
                    className="mp-anim mp-draw"
                    style={{ "--d": `${delay}ms`, transition: "stroke 300ms ease" } as React.CSSProperties}
                  />
                  {/* Pacotes de luz a correr pela ligacao. */}
                  <g
                    className="mp-anim mp-fade"
                    style={{ "--d": `${delay + 1600}ms` } as React.CSSProperties}
                  >
                    <Line
                      from={a.capitalCoords}
                      to={b.capitalCoords}
                      stroke={BRAND.white}
                      strokeWidth={linked ? 2.2 : 1.4}
                      strokeLinecap="round"
                      fill="none"
                      pathLength={1}
                      strokeDasharray="0.015 0.085"
                      className="mp-flow"
                      style={
                        {
                          "--d": `${index * -180}ms`,
                          opacity: linked ? 0.95 : 0.45,
                          transition: "opacity 300ms ease",
                        } as React.CSSProperties
                      }
                    />
                  </g>
                </g>
              );
            })}

            {MAP_COUNTRIES.map((country, index) => {
              const active = activeId === country.id;

              return (
                <Marker
                  key={country.id}
                  coordinates={country.capitalCoords}
                  onMouseEnter={() => setActiveId(country.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <g
                    className="mp-anim mp-pop cursor-pointer"
                    style={{ "--d": `${900 + index * 140}ms` } as React.CSSProperties}
                  >
                    <circle r={14} fill="transparent" />
                    <circle
                      r={4}
                      fill="none"
                      stroke={BRAND.yellow}
                      strokeWidth={1.2}
                      className="mp-pulse"
                      style={{ "--d": `${index * 350}ms` } as React.CSSProperties}
                    />
                    <circle
                      r={active ? 6 : 4}
                      fill={active ? BRAND.yellow : BRAND.white}
                      stroke={BRAND.bg}
                      strokeWidth={1.5}
                      style={{ transition: "all 300ms ease" }}
                    />
                  </g>
                  <text
                    y={-12}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill={BRAND.white}
                    style={{
                      opacity: active ? 1 : 0,
                      transition: "opacity 300ms ease",
                      pointerEvents: "none",
                      paintOrder: "stroke",
                      stroke: BRAND.bg,
                      strokeWidth: 3,
                    }}
                  >
                    {country.capital}
                  </text>
                </Marker>
              );
            })}
          </ComposableMap>
        </div>

        <div className="relative z-10 p-6 lg:py-12 lg:pr-12 lg:pl-0">
          <h3
            className="mp-anim mp-fade-up text-right text-4xl leading-[1.02] font-bold text-white lg:text-6xl"
            style={{ "--d": "200ms" } as React.CSSProperties}
          >
            Uma REDE,
            <br />
            seis países
          </h3>
          <div
            className="mp-anim mp-underline mt-5 h-[3px] rounded-full bg-rede-yellow"
            style={{ "--d": "600ms" } as React.CSSProperties}
          />

          <div
            className="mp-anim mp-fade-up mt-8 flex rounded-2xl border border-white/10 bg-white/[0.06] shadow-2xl backdrop-blur-md"
            style={{ "--d": "800ms" } as React.CSSProperties}
          >
            <div className="flex-1 p-4 lg:p-5">
              <div className="mb-3 flex items-baseline justify-between border-b border-white/10 pb-3">
                <span className="text-xs text-white/60">Total</span>
                <span className="text-sm text-white">
                  <strong className="text-xl text-rede-yellow tabular-nums">
                    <CountUp value={totals.individual} active={inView} status={status} />
                  </strong>{" "}
                  prof. ·{" "}
                  <strong className="text-xl text-rede-yellow tabular-nums">
                    <CountUp value={totals.company} active={inView} status={status} />
                  </strong>{" "}
                  emp.
                </span>
              </div>

              <ul className="flex flex-col" onMouseLeave={() => setActiveId(null)}>
                {MAP_COUNTRIES.map((country, index) => {
                  const active = activeId === country.id;
                  const stats = byId[country.id];

                  return (
                    <li
                      key={country.id}
                      className="mp-anim mp-slide-left"
                      style={{ "--d": `${1000 + index * 100}ms` } as React.CSSProperties}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setActiveId(country.id)}
                        onFocus={() => setActiveId(country.id)}
                        onBlur={() => setActiveId(null)}
                        className={cn(
                          "w-full rounded-lg px-2 py-2 text-right transition-colors duration-300",
                          active ? "bg-white/10" : "hover:bg-white/5",
                        )}
                      >
                        <span className="flex items-center justify-end gap-3">
                          <span className="text-sm font-medium text-white">{country.name}</span>
                          <span className="min-w-8 text-sm font-bold text-white tabular-nums">
                            {formatStat(status, stats.total)}
                          </span>
                          <span
                            className="size-4 shrink-0 rounded-[4px] bg-rede-yellow transition-transform duration-300"
                            style={{
                              opacity: intensity(country),
                              transform: active ? "scale(1.25)" : undefined,
                            }}
                          />
                        </span>
                        <span
                          className={cn(
                            "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
                            active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                          )}
                        >
                          <span className="grid grid-cols-2 gap-x-4 gap-y-1 overflow-hidden">
                            {statRows(stats).map(([label, value]) => (
                              <span key={label} className="flex items-baseline justify-end gap-1.5 pt-2">
                                <span className="text-base leading-none font-bold text-rede-yellow tabular-nums">
                                  {formatStat(status, value)}
                                </span>
                                <span className="text-[11px] text-white/60">{label}</span>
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

            <span className="flex items-center border-l border-white/10 px-3 text-[11px] font-semibold tracking-[0.25em] text-white/60 uppercase [writing-mode:vertical-rl]">
              Membros da rede
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
