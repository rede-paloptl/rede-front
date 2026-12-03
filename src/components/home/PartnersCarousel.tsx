"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { PartnerGroup } from "@/types/SiteSettings";

type Slide = {
  key: string;
  src: string;
  alt: string;
  groupIndex: number;
  /** Posição do logo dentro do seu grupo. */
  indexInGroup: number;
};

function scrollBehavior(): ScrollBehavior {
  if (typeof window === "undefined") return "smooth";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Versão mobile/tablet da secção de parceiros: todos os logos num único
 * carrossel com scroll-snap. Os títulos dos grupos viram "chips" no topo que
 * acompanham o logo em foco e permitem saltar direto para um grupo.
 */
export function PartnersCarousel({ groups }: { groups: PartnerGroup[] }) {
  const visibleGroups = useMemo(() => groups.filter((g) => g.logos.length > 0), [groups]);

  const slides = useMemo<Slide[]>(
    () =>
      visibleGroups.flatMap((group, groupIndex) =>
        group.logos.map((logo, indexInGroup) => ({
          key: `${group.id}-${logo.id}`,
          src: logo.imageUrl,
          alt: logo.alt,
          groupIndex,
          indexInGroup,
        })),
      ),
    [visibleGroups],
  );

  const firstSlideOfGroup = useMemo(
    () => visibleGroups.map((_, gi) => slides.findIndex((s) => s.groupIndex === gi)),
    [visibleGroups, slides],
  );

  const trackRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);

  const activeSlide = slides[active];
  const activeGroup = activeSlide?.groupIndex ?? 0;

  const scrollToIndex = useCallback((index: number) => {
    const track = trackRef.current;
    const slide = slideRefs.current[index];
    if (!track || !slide) return;
    track.scrollTo({
      left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2,
      behavior: scrollBehavior(),
    });
  }, []);

  // Descobre o logo mais próximo do centro enquanto o utilizador arrasta.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;

    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const center = track.scrollLeft + track.clientWidth / 2;
        let best = 0;
        let bestDistance = Infinity;
        slideRefs.current.forEach((el, i) => {
          if (!el) return;
          const distance = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = i;
          }
        });
        setActive(best);
      });
    };

    onScroll();
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [slides.length]);

  // Mantém o chip do grupo ativo visível (só scroll horizontal, nunca a página).
  useEffect(() => {
    const container = chipsRef.current;
    const chip = chipRefs.current[activeGroup];
    if (!container || !chip) return;
    container.scrollTo({
      left: chip.offsetLeft - (container.clientWidth - chip.clientWidth) / 2,
      behavior: scrollBehavior(),
    });
  }, [activeGroup]);

  if (slides.length === 0) return null;

  const atStart = active === 0;
  const atEnd = active === slides.length - 1;
  const groupSize = visibleGroups[activeGroup]?.logos.length ?? 0;

  return (
    <div className="flex flex-col gap-5" aria-roledescription="carrossel" aria-label="Parceiros">
      {/* Grupos */}
      <div
        ref={chipsRef}
        className="relative -mx-4 flex items-center gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {visibleGroups.map((group, gi) => {
          const isActive = gi === activeGroup;
          return (
            <button
              key={group.id}
              ref={(el) => {
                chipRefs.current[gi] = el;
              }}
              type="button"
              aria-pressed={isActive}
              onClick={() => scrollToIndex(firstSlideOfGroup[gi])}
              className={`max-w-[280px] shrink-0 bg-transparent py-1 text-left text-xs leading-4 font-semibold transition-colors duration-300 ${
                isActive ? "text-rede-surface" : "text-rede-surface/45"
              }`}
            >
              {group.title}
            </button>
          );
        })}
      </div>

      {/* Carrossel */}
      <div className="relative">
        <div
          ref={trackRef}
          className="relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-[calc(50%-105px)] [scrollbar-width:none] sm:px-[calc(50%-120px)] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => {
            const isActive = i === active;
            return (
              <div
                key={slide.key}
                ref={(el) => {
                  slideRefs.current[i] = el;
                }}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} de ${slides.length}`}
                className="w-[210px] shrink-0 snap-center px-2 sm:w-[240px]"
              >
                <div
                  className={`h-28 w-full transition-[opacity,scale] duration-300 ease-out sm:h-32 ${
                    isActive ? "scale-100 opacity-100" : "scale-[0.82] opacity-35"
                  }`}
                >
                  <Image
                    src={slide.src}
                    width={200}
                    height={100}
                    alt={slide.alt}
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Fades laterais */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-rede-white to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-rede-white to-transparent" />

        <ArrowButton direction="prev" disabled={atStart} onClick={() => scrollToIndex(active - 1)} />
        <ArrowButton direction="next" disabled={atEnd} onClick={() => scrollToIndex(active + 1)} />
      </div>

      {/* Posição dentro do grupo ativo */}
      <div className="flex h-1.5 items-center justify-center gap-1.5" aria-hidden="true">
        {groupSize > 1 && Array.from({ length: groupSize }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === activeSlide?.indexInGroup ? "w-5 bg-rede-surface" : "w-1.5 bg-rede-surface/20"
            }`}
          />
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {visibleGroups[activeGroup]?.title}: {activeSlide?.alt}
      </p>
    </div>
  );
}

function ArrowButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "prev" | "next";
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "prev" ? "Parceiro anterior" : "Próximo parceiro"}
      className={`absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-rede-white text-rede-surface shadow-[0_4px_16px_rgba(0,0,0,0.14)] ring-1 ring-rede-surface/10 transition-[opacity,scale] duration-200 active:scale-90 disabled:pointer-events-none disabled:opacity-0 ${
        direction === "prev" ? "left-0" : "right-0"
      }`}
    >
      <Icon className="size-5" strokeWidth={2.25} />
    </button>
  );
}
