"use client";

import { Users } from "lucide-react";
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

// Opcao 02 — inspirada no mapa-2: mapa coropletico (cor = numero de
// profissionais) com a legenda em escalas a esquerda.

// Do amarelo claro ao vermelho da marca: quanto mais quente, mais gente.
const RAMP = ["#FEE89A", "#FDDE68", "#FCCB1C", "#EE7B7D", "#E6332A"];

// Os pequenos estados insulares quase nao se veem a esta escala: ganham um
// circulo com a cor do seu escalao.
const ISLAND_IDS = new Set(["132", "678"]);

const buildBuckets = (max: number) => {
  const step = Math.max(1, Math.ceil(max / RAMP.length));

  return {
    indexOf: (value: number) =>
      value <= step ? 0 : Math.min(RAMP.length - 1, Math.ceil(value / step) - 1),
    labels: RAMP.map((_, index) => {
      if (index === 0) return `até ${step}`;
      if (index === RAMP.length - 1) return `mais de ${index * step}`;
      return `${index * step + 1} – ${(index + 1) * step}`;
    }),
  };
};

interface Tooltip {
  country: MapCountry;
  x: number;
  y: number;
}

export const MapDensity: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef);
  const { status, byId, max } = useCountryStats();
  const buckets = useMemo(() => buildBuckets(max), [max]);

  const [activeBucket, setActiveBucket] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  const ready = inView && status !== "loading";
  const colorOf = (country: MapCountry) =>
    ready ? RAMP[buckets.indexOf(byId[country.id].total)] : BRAND.palop;

  const isDimmed = (country: MapCountry) =>
    activeBucket !== null &&
    buckets.indexOf(byId[country.id].total) !== activeBucket;

  const moveTooltip = (country: MapCountry, event: React.MouseEvent) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    setTooltip({
      country,
      x: event.clientX - box.left,
      y: event.clientY - box.top,
    });
  };

  const countryOrder = (country: MapCountry) =>
    MAP_COUNTRIES.findIndex((item) => item.id === country.id);

  const palopStyle = (country: MapCountry) =>
    geoStyle(
      {
        cursor: "pointer",
        opacity: isDimmed(country) ? 0.25 : 1,
        transition: `fill 1000ms ease ${600 + countryOrder(country) * 180}ms, opacity 400ms ease, filter 300ms ease`,
      },
      { filter: "brightness(1.15) drop-shadow(0 0 10px rgba(252,203,28,0.5))" },
    );

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className="mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_65%_45%,#1c1b17_0%,#0d0d0d_70%)]"
    >
      <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr]">
        {/* Legenda */}
        <div className="relative z-10 flex flex-col justify-center gap-6 p-6 lg:p-12">
          <div
            className="mp-anim mp-pop flex size-20 items-center justify-center rounded-full border-2 border-rede-yellow text-rede-yellow"
            style={{ "--d": "200ms" } as React.CSSProperties}
          >
            <Users className="mp-float size-9" strokeWidth={1.6} />
          </div>

          <div
            className="mp-anim mp-fade-up"
            style={{ "--d": "350ms" } as React.CSSProperties}
          >
            <h3 className="text-2xl leading-tight font-bold text-white lg:text-3xl">
              Profissionais por país
            </h3>
            <p className="mt-2 text-sm text-white/60">
              Quanto mais quente a cor, maior a rede nesse país.
            </p>
          </div>

          <ul className="flex flex-col gap-1" onMouseLeave={() => setActiveBucket(null)}>
            {RAMP.map((color, index) => (
              <li
                key={color}
                className="mp-anim mp-fade-up"
                style={{ "--d": `${500 + index * 110}ms` } as React.CSSProperties}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActiveBucket(index)}
                  onFocus={() => setActiveBucket(index)}
                  onBlur={() => setActiveBucket(null)}
                  className={cn(
                    "flex w-full items-center gap-4 rounded-xl px-3 py-2.5 text-left transition-all duration-300",
                    activeBucket === index ? "translate-x-2 bg-white/10" : "hover:bg-white/5",
                  )}
                >
                  <span
                    className="size-9 shrink-0 rounded-full shadow-[0_0_0_4px_rgba(255,255,255,0.04)] transition-transform duration-300"
                    style={{
                      background: color,
                      transform: activeBucket === index ? "scale(1.12)" : undefined,
                    }}
                  />
                  <span className="text-base font-medium text-white">
                    {buckets.labels[index]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Mapa */}
        <div className="relative mx-auto w-full max-w-[720px]">
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{ scale: 460, center: [12, 2] }}
            width={800}
            height={820}
            className="block h-auto w-full"
            aria-label="Mapa de África com os PALOP coloridos pelo número de profissionais"
          >
            <Geographies geography={GEO_URL}>
              {({ geographies }: { geographies: GeographyData[] }) =>
                geographies.map((geography) => {
                  const country = matchCountry(geography);

                  if (!country) {
                    return (
                      <Geography
                        key={geography.rsmKey}
                        geography={geography}
                        fill="#2B2B2B"
                        stroke="#3B3B3B"
                        strokeWidth={0.6}
                        className="mp-anim mp-fade"
                        style={geoStyle({
                          "--d": `${Math.round((approximateLongitude(geography) + 30) * 6)}ms`,
                          pointerEvents: "none",
                        })}
                      />
                    );
                  }

                  return (
                    <Geography
                      key={geography.rsmKey}
                      geography={geography}
                      fill={colorOf(country)}
                      stroke={BRAND.bg}
                      strokeWidth={1}
                      onMouseMove={(event) => moveTooltip(country, event)}
                      onMouseLeave={() => setTooltip(null)}
                      style={palopStyle(country)}
                    />
                  );
                })
              }
            </Geographies>

            {MAP_COUNTRIES.filter((country) => ISLAND_IDS.has(country.id)).map(
              (country, index) => (
                <Marker key={country.id} coordinates={country.capitalCoords}>
                  <g
                    className="mp-anim mp-pop cursor-pointer"
                    style={{ "--d": `${900 + index * 200}ms` } as React.CSSProperties}
                    onMouseMove={(event) => moveTooltip(country, event)}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    <circle
                      r={7}
                      fill="none"
                      stroke={colorOf(country)}
                      strokeWidth={1.5}
                      className="mp-pulse"
                    />
                    <circle
                      r={9}
                      fill={colorOf(country)}
                      stroke={BRAND.bg}
                      strokeWidth={2}
                      style={{
                        opacity: isDimmed(country) ? 0.25 : 1,
                        transition: "fill 1000ms ease 900ms, opacity 400ms ease",
                      }}
                    />
                  </g>
                </Marker>
              ),
            )}

            {MAP_COUNTRIES.filter((country) => country.id !== "626").map(
              (country, index) => (
                <Marker key={`label-${country.id}`} coordinates={country.capitalCoords}>
                  <text
                    className="mp-anim mp-fade-up"
                    x={country.id === "624" ? -16 : 16}
                    y={4}
                    textAnchor={country.id === "624" ? "end" : "start"}
                    fill={BRAND.white}
                    fontSize={15}
                    fontWeight={600}
                    style={
                      {
                        "--d": `${1400 + index * 120}ms`,
                        pointerEvents: "none",
                        paintOrder: "stroke",
                        stroke: BRAND.bg,
                        strokeWidth: 4,
                      } as React.CSSProperties
                    }
                  >
                    {country.name}
                  </text>
                </Marker>
              ),
            )}
          </ComposableMap>
        </div>
      </div>

      {/* Timor-Leste fica do outro lado do mundo: vai num destaque. */}
      <TimorInset
        colorOf={colorOf}
        dimmed={isDimmed(MAP_COUNTRIES[5])}
        onHover={moveTooltip}
        onLeave={() => setTooltip(null)}
      />

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 w-52 -translate-x-1/2 -translate-y-[calc(100%+16px)] rounded-xl border border-white/10 bg-rede-surface/95 p-4 shadow-2xl backdrop-blur"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <p className="text-base font-bold text-white">{tooltip.country.name}</p>
          <div className="mt-2 flex flex-col gap-0.5">
            {statRows(byId[tooltip.country.id]).map(([label, value]) => (
              <div key={label} className="flex justify-between text-sm text-white/70">
                <span>{label}</span>
                <span className="font-semibold text-rede-yellow tabular-nums">
                  {formatStat(status, value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const TimorInset: React.FC<{
  colorOf: (country: MapCountry) => string;
  dimmed: boolean;
  onHover: (country: MapCountry, event: React.MouseEvent) => void;
  onLeave: () => void;
}> = ({ colorOf, dimmed, onHover, onLeave }) => {
  const timor = MAP_COUNTRIES[5];

  return (
    <div
      className="mp-anim mp-slide-left absolute right-4 bottom-4 w-40 lg:top-8 lg:bottom-auto overflow-hidden rounded-2xl border border-dashed border-white/20 bg-rede-bg/70 backdrop-blur lg:right-8 lg:w-56"
      style={{ "--d": "1200ms" } as React.CSSProperties}
    >
      <p className="px-4 pt-3 text-xs font-semibold tracking-wider text-white/60 uppercase">
        Timor-Leste
      </p>
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: 2400, center: timor.center }}
        width={260}
        height={120}
        className="block h-auto w-full"
      >
        <Geographies geography={GEO_URL}>
          {({ geographies }: { geographies: GeographyData[] }) =>
            geographies.map((geography) => {
              const country = matchCountry(geography);
              const isTimor = country?.id === timor.id;

              return (
                <Geography
                  key={geography.rsmKey}
                  geography={geography}
                  fill={isTimor ? colorOf(timor) : BRAND.landSoft}
                  stroke={BRAND.bg}
                  strokeWidth={1}
                  onMouseMove={isTimor ? (event) => onHover(timor, event) : undefined}
                  onMouseLeave={isTimor ? onLeave : undefined}
                  style={geoStyle({
                    cursor: isTimor ? "pointer" : "default",
                    opacity: isTimor && dimmed ? 0.25 : 1,
                    transition: "fill 1000ms ease 1500ms, opacity 400ms ease",
                  })}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>
    </div>
  );
};
