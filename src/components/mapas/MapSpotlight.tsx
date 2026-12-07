"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
} from "react-simple-maps";

import { cn } from "@/lib/utils";
import {
  BRAND,
  CountUp,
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

// Opcao 03 — inspirada no mapa-3: mapa-mundo onde cada pais da REDE tem a sua
// cor, com uma lista ordenada a esquerda que acende o pais no mapa.

const ANTARCTICA = "010";

export const MapSpotlight: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef);
  const { status, byId, max } = useCountryStats();
  const [activeId, setActiveId] = useState<string | null>(null);

  // Ordem da lista: quem tem mais rede aparece primeiro.
  const ranked = useMemo(
    () =>
      [...MAP_COUNTRIES].sort(
        (a, b) => byId[b.id].total - byId[a.id].total,
      ),
    [byId],
  );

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
                fill="#262626"
                stroke={BRAND.bg}
                strokeWidth={0.5}
                className="mp-anim mp-fade"
                style={geoStyle({
                  "--d": `${Math.round((approximateLongitude(geography) + 180) * 4)}ms`,
                  pointerEvents: "none",
                })}
              />
            ))
        }
      </Geographies>
    ),
    [],
  );

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className="mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-rede-surface"
    >
      {/* Textura subtil de pontos, como uma fotografia desfocada no exemplo. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:18px_18px]"
      />

      <div className="relative grid items-center lg:grid-cols-[minmax(300px,380px)_1fr]">
        <div className="z-10 p-6 lg:p-12">
          <h3
            className="mp-anim mp-fade-up text-3xl leading-[1.05] font-bold tracking-tight text-white uppercase lg:text-5xl"
            style={{ "--d": "200ms" } as React.CSSProperties}
          >
            6 países,
            <br />
            <span className="text-rede-yellow">uma só rede</span>
          </h3>

          <p
            className="mp-anim mp-fade-up mt-3 text-sm text-white/60"
            style={{ "--d": "350ms" } as React.CSSProperties}
          >
            Passa por cada país para o ver no mapa e abrir os seus números.
          </p>

          <ol className="mt-6 flex flex-col gap-1" onMouseLeave={() => setActiveId(null)}>
            {ranked.map((country, index) => {
              const stats = byId[country.id];
              const share = max > 0 ? stats.total / max : 0;
              const active = activeId === country.id;

              return (
                <li
                  key={country.id}
                  className="mp-anim mp-fade-up"
                  style={{ "--d": `${500 + index * 110}ms` } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveId(country.id)}
                    onFocus={() => setActiveId(country.id)}
                    onBlur={() => setActiveId(null)}
                    className={cn(
                      "group w-full rounded-xl px-3 py-2 text-left transition-all duration-300",
                      active ? "bg-white/10" : "hover:bg-white/5",
                      activeId && !active && "opacity-40",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="size-4 shrink-0 rounded-full transition-transform duration-300 group-hover:scale-125"
                        style={{ background: country.color }}
                      />
                      <span className="flex-1 text-base font-semibold text-white">
                        {country.name}
                      </span>
                      <span className="text-sm font-semibold text-white/80 tabular-nums">
                        <CountUp value={stats.total} active={inView} status={status} />
                      </span>
                    </span>
                    <span className="mt-1.5 ml-7 block h-1 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          background: country.color,
                          width: inView && status === "ready" ? `${Math.max(share * 100, 2)}%` : "0%",
                          transition: `width 1200ms cubic-bezier(0.22,1,0.36,1) ${800 + index * 120}ms`,
                        }}
                      />
                    </span>
                    {/* Os quatro numeros do cartao da REDE abrem no pais activo. */}
                    <span
                      className={cn(
                        "ml-7 grid transition-[grid-template-rows,opacity] duration-500 ease-out",
                        active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <span className="grid grid-cols-2 gap-x-4 gap-y-1 overflow-hidden">
                        {statRows(stats).map(([label, value]) => (
                          <span key={label} className="flex items-baseline gap-1.5 pt-2">
                            <span className="text-base leading-none font-bold text-white tabular-nums">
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
          </ol>
        </div>

        <div className="relative">
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{ scale: 150, center: [20, 22] }}
            width={1000}
            height={640}
            className="block h-auto w-full"
            aria-label="Mapa-mundo com os países da REDE"
          >
            {world}

            <Geographies geography={GEO_URL}>
              {({ geographies }: { geographies: GeographyData[] }) =>
                geographies.map((geography) => {
                  const country = matchCountry(geography);
                  if (!country) return null;

                  const active = activeId === country.id;
                  const dimmed = activeId !== null && !active;

                  return (
                    <Geography
                      key={geography.rsmKey}
                      geography={geography}
                      fill={country.color}
                      stroke={active ? BRAND.white : BRAND.bg}
                      strokeWidth={active ? 1.2 : 0.5}
                      className="mp-anim mp-fade"
                      onMouseEnter={() => setActiveId(country.id)}
                      onMouseLeave={() => setActiveId(null)}
                      style={geoStyle({
                        "--d": `${1000 + MAP_COUNTRIES.indexOf(country) * 150}ms`,
                        cursor: "pointer",
                        opacity: dimmed ? 0.2 : 1,
                        filter: active ? `drop-shadow(0 0 12px ${country.color})` : "none",
                        transition: "opacity 400ms ease, filter 400ms ease",
                      })}
                    />
                  );
                })
              }
            </Geographies>

            {MAP_COUNTRIES.map((country, index) => {
              const active = activeId === country.id;
              const dimmed = activeId !== null && !active;

              return (
                <Marker
                  key={country.id}
                  coordinates={country.capitalCoords}
                  onMouseEnter={() => setActiveId(country.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <g
                    className="mp-anim mp-pop cursor-pointer"
                    style={
                      {
                        "--d": `${1300 + index * 150}ms`,
                        opacity: dimmed ? 0.2 : 1,
                        transition: "opacity 400ms ease",
                      } as React.CSSProperties
                    }
                  >
                    {country.isSmall && (
                      <>
                        <circle
                          r={5}
                          fill="none"
                          stroke={country.color}
                          strokeWidth={1.2}
                          className="mp-pulse"
                          style={{ "--d": `${index * 300}ms` } as React.CSSProperties}
                        />
                        <circle r={5} fill={country.color} stroke={BRAND.bg} strokeWidth={1.5} />
                      </>
                    )}
                    <circle r={14} fill="transparent" />
                  </g>
                </Marker>
              );
            })}

            {/* Cartao sobre o pais activo: numa camada propria, por cima de
                todos os marcadores. */}
            {MAP_COUNTRIES.map((country) => {
              const active = activeId === country.id;
              const stats = byId[country.id];

              return (
                <Marker key={`card-${country.id}`} coordinates={country.capitalCoords}>
                  <g
                    style={{
                      opacity: active ? 1 : 0,
                      transform: `translateY(${active ? 0 : 10}px)`,
                      transition: "opacity 300ms ease, transform 400ms cubic-bezier(0.22,1,0.36,1)",
                      pointerEvents: "none",
                    }}
                  >
                    <rect x={-105} y={-62} width={210} height={44} rx={10} fill={BRAND.white} />
                    <path d="M -7 -18.5 L 0 -10 L 7 -18.5 Z" fill={BRAND.white} />
                    <text x={0} y={-43} textAnchor="middle" fontSize={14} fontWeight={700} fill={BRAND.bg}>
                      {country.name}
                    </text>
                    <text x={0} y={-27} textAnchor="middle" fontSize={11} fontWeight={500} fill={BRAND.gray}>
                      {`${formatStat(status, stats.individual)} ${stats.individual === 1 ? "profissional" : "profissionais"} · ${formatStat(status, stats.company)} ${stats.company === 1 ? "empresa" : "empresas"}`}
                    </text>
                  </g>
                </Marker>
              );
            })}
          </ComposableMap>
        </div>
      </div>
    </div>
  );
};
