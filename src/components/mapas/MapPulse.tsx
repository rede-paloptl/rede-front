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
  Line,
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
// e os numeros a esquerda; a direita o cartao de vidro com cada pais e a
// Diaspora, que tambem serve para escolher. Escolher faz zoom e troca o
// titulo e os numeros no mesmo sitio.

const WIDTH = 1600;
const HEIGHT = 900;
const OVERVIEW: View = { center: [15.5, 1], zoom: 1 };

/** Chave da Diaspora; os paises usam o seu id. */
export const DIASPORA_KEY = "diaspora";

// A Diaspora e um ponto no Atlantico, fora dos paises, ligado a cada capital.
const DIASPORA_NODE: Coordinates = [-13, 34];
const DIASPORA_VIEW: View = OVERVIEW;

// Cores do mapa 2: terra cinzenta; os paises da REDE mais claros.
const COLORS = {
  land: "#2B2B2B",
  landStroke: BRAND.bg,
  palop: "#6B6B6B",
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

const PLACES: Place[] = [
  ...MAP_COUNTRIES.map((country) => ({
    key: country.id,
    name: country.name,
    subtitle: country.capital,
    view: { center: country.center, zoom: country.zoom },
  })),
  {
    key: DIASPORA_KEY,
    name: "Diáspora",
    subtitle: "Fora dos países da REDE",
    view: DIASPORA_VIEW,
  },
];

const placeOf = (key: string | null) =>
  PLACES.find((place) => place.key === key) ?? null;

const TIMOR = MAP_COUNTRIES.find((country) => country.id === "626")!;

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
    className={cn(
      "mp-anim mp-fade-up flex items-center gap-4 border-b border-white/15 last:border-b-0",
      compact ? "py-2.5" : "py-3.5",
    )}
    style={{ "--d": delay } as React.CSSProperties}
  >
    <span
      className={cn(
        "min-w-[3ch] leading-none font-bold tabular-nums",
        compact ? "text-4xl xl:text-5xl" : "text-5xl xl:text-6xl",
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

export interface MapPulseProps {
  /** Escolha controlada por fora (a pagina REDE liga-a aos filtros). */
  selectedKey?: string | null;
  onSelectKey?: (key: string | null) => void;
  /** Perfis a contar; sem isto conta a rede inteira. */
  profiles?: ProfileType[];
  className?: string;
}

export const MapPulse: React.FC<MapPulseProps> = ({
  selectedKey,
  onSelectKey,
  profiles,
  className,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, 0.2);
  const { status, byId, totals, max, diaspora } = useCountryStats(profiles);

  const [ownKey, setOwnKey] = useState<string | null>(null);
  const isControlled = selectedKey !== undefined;
  const activeKey = isControlled ? selectedKey : ownKey;
  const selected = placeOf(activeKey);

  const { view, flyTo } = useCamera(selected?.view ?? OVERVIEW);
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
    flyTo(placeOf(activeKey)?.view ?? OVERVIEW);
  }, [activeKey, flyTo]);

  // Enquanto ninguem escolhe, o destaque passeia pelos paises e pela Diaspora.
  useEffect(() => {
    if (!inView || selected || hoveredKey) return;

    const timer = window.setInterval(
      () => setSpotlight((index) => (index + 1) % PLACES.length),
      2800,
    );
    return () => window.clearInterval(timer);
  }, [inView, selected, hoveredKey]);

  const choose = useCallback(
    (key: string | null) => {
      if (!isControlled) setOwnKey(key);
      onSelectKey?.(key);
    },
    [isControlled, onSelectKey],
  );

  const litKey = selected?.key ?? hoveredKey ?? PLACES[spotlight].key;
  const zoomed = selected !== null && selected.key !== DIASPORA_KEY;
  const diasporaActive = selected?.key === DIASPORA_KEY;
  const diasporaLit = litKey === DIASPORA_KEY;
  // Os marcadores mantem o tamanho no ecra durante o zoom.
  const k = 1 / view.zoom;

  const statsOf = (key: string): CountryStats =>
    key === DIASPORA_KEY ? diaspora : byId[key];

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

  // Os mesmos numeros do cartao da REDE quando ha escolha; os totais quando nao.
  const stats: {
    label: string;
    short: string;
    value: number;
    status: typeof status;
    highlight?: boolean;
  }[] = selected
    ? statRows(statsOf(selected.key)).map(([label, value], index) => ({
        label: label.toLowerCase(),
        short: label,
        value,
        status: index < 2 ? status : "ready",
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
          label: "países e a Diáspora numa só rede",
          short: "Países",
          value: MAP_COUNTRIES.length,
          status: "ready",
          highlight: true,
        },
      ];

  const titleKey = selected?.key ?? "all";

  const card = (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl backdrop-blur-md lg:p-5">
      <div className="mb-2 flex items-baseline justify-between border-b border-white/10 pb-3">
        <span className="text-xs text-white/60">Total</span>
        <span className="text-sm text-white">
          <strong className="text-xl text-rede-yellow tabular-nums">
            <CountUp
              value={totals.individual}
              active={inView}
              status={status}
            />
          </strong>{" "}
          prof. ·{" "}
          <strong className="text-xl text-rede-yellow tabular-nums">
            <CountUp value={totals.company} active={inView} status={status} />
          </strong>{" "}
          emp.
        </span>
      </div>

      <ul className="flex flex-col" onMouseLeave={() => setHoveredKey(null)}>
        {PLACES.map((place, index) => {
          const isSelected = selected?.key === place.key;
          const open = isSelected || hoveredKey === place.key;
          const placeStats = statsOf(place.key);

          return (
            <li
              key={place.key}
              className={cn(
                "mp-anim mp-slide-left",
                place.key === DIASPORA_KEY &&
                  "mt-1 border-t border-white/10 pt-1",
              )}
              style={
                { "--d": `${1000 + index * 100}ms` } as React.CSSProperties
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
                  "w-full cursor-pointer rounded-lg px-2 py-2 text-right transition-colors duration-300",
                  isSelected
                    ? "bg-rede-yellow/15"
                    : open
                      ? "bg-white/10"
                      : "hover:bg-white/5",
                )}
              >
                <span className="flex items-center justify-end gap-3">
                  <span
                    className={cn(
                      "text-sm font-medium",
                      isSelected ? "text-rede-yellow" : "text-white",
                    )}
                  >
                    {place.name}
                  </span>
                  <span className="min-w-8 text-sm font-bold text-white tabular-nums">
                    {formatStat(status, placeStats.total)}
                  </span>
                  <span
                    className={cn(
                      "size-4 shrink-0 bg-rede-yellow transition-transform duration-300",
                      place.key === DIASPORA_KEY
                        ? "rounded-full"
                        : "rounded-[4px]",
                    )}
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
                    {statRows(placeStats).map(([label, value], row) => (
                      <span
                        key={label}
                        className="flex items-baseline justify-end gap-1.5 pt-2"
                      >
                        <span className="text-base leading-none font-bold text-rede-yellow tabular-nums">
                          {row < 2 ? formatStat(status, value) : value}
                        </span>
                        <span className="text-[11px] text-white/60">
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

  return (
    <div
      ref={stageRef}
      data-inview={inView}
      className={cn(
        "mp-stage relative overflow-hidden rounded-3xl border border-white/10 bg-rede-bg",
        className,
      )}
    >
      <div className="relative w-full overflow-hidden">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 540, center: OVERVIEW.center }}
          width={WIDTH}
          height={HEIGHT}
          className="-ml-[40%] block h-auto w-[170%] max-w-none lg:ml-0 lg:w-full"
          aria-label="Mapa dos PALOP, de Timor-Leste e da Diáspora"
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

            {/* A Diaspora liga-se a cada capital (Timor-Leste esta no recorte). */}
            {MAP_COUNTRIES.filter((country) => country.id !== TIMOR.id).map(
              (country, index) => {
                const linked = diasporaLit || litKey === country.id;
                const delayMs = 1600 + index * 120;

                return (
                  <g
                    key={`diaspora-${country.id}`}
                    style={{
                      opacity: zoomed ? 0 : linked ? 1 : 0.55,
                      transition: "opacity 500ms ease",
                      pointerEvents: "none",
                    }}
                  >
                    <Line
                      from={DIASPORA_NODE}
                      to={country.capitalCoords}
                      stroke={linked ? BRAND.yellow : "rgba(252,203,28,0.35)"}
                      strokeWidth={linked ? 1.6 : 1}
                      strokeLinecap="round"
                      fill="none"
                      pathLength={1}
                      vectorEffect="non-scaling-stroke"
                      className="mp-anim mp-draw"
                      style={
                        {
                          "--d": `${delayMs}ms`,
                          transition: "stroke 300ms ease",
                        } as React.CSSProperties
                      }
                    />
                    <g
                      className="mp-anim mp-fade"
                      style={
                        { "--d": `${delayMs + 1600}ms` } as React.CSSProperties
                      }
                    >
                      <Line
                        from={DIASPORA_NODE}
                        to={country.capitalCoords}
                        stroke={BRAND.white}
                        strokeWidth={linked ? 2.2 : 1.4}
                        strokeLinecap="round"
                        fill="none"
                        pathLength={1}
                        strokeDasharray="0.015 0.085"
                        vectorEffect="non-scaling-stroke"
                        className="mp-flow"
                        style={
                          {
                            "--d": `${index * -180}ms`,
                            opacity: linked ? 0.9 : 0.35,
                            transition: "opacity 300ms ease",
                          } as React.CSSProperties
                        }
                      />
                    </g>
                  </g>
                );
              },
            )}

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

            {/* No da Diaspora. */}
            <Marker coordinates={DIASPORA_NODE}>
              <g
                role="button"
                tabIndex={0}
                aria-label="Ver a Diáspora"
                onClick={() => choose(diasporaActive ? null : DIASPORA_KEY)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    choose(diasporaActive ? null : DIASPORA_KEY);
                  }
                }}
                onMouseEnter={() => setHoveredKey(DIASPORA_KEY)}
                onMouseLeave={() => setHoveredKey(null)}
                transform={`scale(${k})`}
                className="cursor-pointer outline-none"
                style={{
                  opacity: zoomed ? 0 : 1,
                  transition: "opacity 500ms ease",
                }}
              >
                <g
                  className="mp-anim mp-pop"
                  style={{ "--d": "1500ms" } as React.CSSProperties}
                >
                  <circle r={28} fill="transparent" />
                  <circle
                    r={9}
                    fill="none"
                    stroke={BRAND.yellow}
                    strokeWidth={1.5}
                    className="mp-pulse"
                  />
                  <circle
                    r={16}
                    fill={diasporaLit ? BRAND.yellow : "rgba(252,203,28,0.12)"}
                    stroke={BRAND.yellow}
                    strokeWidth={1.4}
                    strokeDasharray={diasporaLit ? undefined : "3 3"}
                    style={{ transition: "all 300ms ease" }}
                  />
                  <circle
                    r={4.5}
                    fill={diasporaLit ? BRAND.bg : BRAND.yellow}
                  />
                </g>
                <text
                  y={-28}
                  textAnchor="middle"
                  fill={diasporaLit ? BRAND.yellow : BRAND.white}
                  fontSize={20}
                  fontWeight={600}
                  className="mp-anim mp-fade"
                  style={
                    {
                      "--d": "1700ms",
                      paintOrder: "stroke",
                      stroke: BRAND.bg,
                      strokeWidth: 4,
                      transition: "fill 300ms ease",
                    } as React.CSSProperties
                  }
                >
                  Diáspora
                </text>
              </g>
            </Marker>
          </ZoomableGroup>
        </ComposableMap>

        {/* Timor-Leste fica longe de Africa: aparece num recorte. */}
        {/* A animacao de entrada fica no invólucro: a dela prenderia a opacidade. */}
        <div
          className="mp-anim mp-fade-up absolute right-3 bottom-3 hidden w-28 lg:block lg:right-[calc(min(30%,400px)+48px)] lg:bottom-8 lg:w-40"
          style={{ "--d": "1300ms" } as React.CSSProperties}
        >
          <button
            type="button"
            aria-label="Ver Timor-Leste"
            tabIndex={zoomed ? -1 : 0}
            onClick={() => choose(TIMOR.id)}
            onMouseEnter={() => setHoveredKey(TIMOR.id)}
            onMouseLeave={() => setHoveredKey(null)}
            className={cn(
              "block w-full cursor-pointer overflow-hidden rounded-xl border bg-rede-bg/80 text-left transition-[border-color,opacity] duration-300",
              litKey === TIMOR.id ? "border-rede-yellow" : "border-white/15",
              zoomed && "pointer-events-none opacity-0",
            )}
          >
            <ComposableMap
              projection="geoMercator"
              projectionConfig={{ scale: 2600, center: [125.9, -8.8] }}
              width={320}
              height={150}
              className="block h-auto w-full"
              aria-hidden="true"
            >
              <Geographies geography={GEO_URL}>
                {({ geographies }: { geographies: GeographyData[] }) =>
                  geographies.map((geography) => {
                    const isTimor = matchCountry(geography)?.id === TIMOR.id;

                    return (
                      <Geography
                        key={geography.rsmKey}
                        geography={geography}
                        fill={
                          isTimor
                            ? litKey === TIMOR.id
                              ? COLORS.lit
                              : COLORS.palop
                            : COLORS.land
                        }
                        stroke={BRAND.bg}
                        strokeWidth={0.6}
                        style={geoStyle({
                          transition: "fill 400ms ease",
                          pointerEvents: "none",
                        })}
                      />
                    );
                  })
                }
              </Geographies>
            </ComposableMap>
            <span className="block px-2.5 pb-2 text-[11px] font-semibold text-white lg:text-xs">
              Timor-Leste
            </span>
          </button>
        </div>
      </div>

      {/* Esquerda: titulo em pilulas e numeros. Ao escolher, a disposicao nao
          muda: so o texto, que volta a entrar com a mesma animacao. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 flex flex-col p-4 lg:w-[30%] lg:max-w-[400px] lg:p-10">
        <div
          key={`title-${titleKey}`}
          className="flex flex-col items-start gap-2"
        >
          <span
            className="mp-anim mp-pill rounded-2xl bg-white px-3 py-0.5 text-xl font-bold text-rede-bg lg:px-4 lg:py-1 lg:text-5xl"
            style={{ "--d": delay(300, 100) } as React.CSSProperties}
          >
            REDE
          </span>
          <span
            className="mp-anim mp-pill rounded-2xl bg-white px-3 py-0.5 text-lg font-bold text-rede-bg lg:px-4 lg:py-1 lg:text-4xl"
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

        <div key={`stats-${titleKey}`} className="mt-auto hidden lg:block">
          {stats.map((stat, index) => (
            <StatBlock
              key={stat.label}
              delay={delay(1100 + index * 150, 400 + index * 120)}
              highlight={stat.highlight}
              compact={stats.length > 3}
              value={
                <CountUp
                  value={stat.value}
                  active={inView}
                  status={stat.status}
                />
              }
              label={stat.label}
            />
          ))}
          <p
            className="mp-anim mp-fade-up mt-4 max-w-xs text-xs leading-relaxed text-white/60"
            style={{ "--d": delay(1600, 700) } as React.CSSProperties}
          >
            Conecta-te a realizadores, produtores, técnicos e criativos dos
            PALOP + Timor-Leste e da Diáspora.
          </p>
        </div>
      </div>

      {/* Direita: o cartao de vidro, que tambem serve para escolher. */}
      <div className="absolute top-1/2 right-6 hidden w-[30%] max-w-[360px] -translate-y-1/2 lg:block xl:right-10">
        <div
          className="mp-anim mp-fade-up"
          style={{ "--d": "800ms" } as React.CSSProperties}
        >
          {card}
        </div>
      </div>

      {/* Em ecras pequenos os numeros e o cartao ficam por baixo do mapa. */}
      <div className="lg:hidden">
        <div
          key={`mobile-${titleKey}`}
          className={cn(
            "grid gap-2 border-t border-white/10 px-4 py-5",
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
        <div className="px-4 pb-4">{card}</div>
      </div>
    </div>
  );
};
