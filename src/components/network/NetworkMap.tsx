"use client";

import React, { useCallback, useMemo } from "react";

import { MapPulse } from "../mapas/MapPulse";
import { MAP_COUNTRIES } from "../mapas/shared";
import "../mapas/mapas.css";
import { filterProfiles } from "./actions";
import { normalizeCountryValue } from "./filters";
import { useNetworkFilters } from "./useNetworkFilters";
import { useNetworkProfiles } from "./useNetworkProfiles";

// O mapa da pagina REDE (a Opcao 01 escolhida em /mapas), ligado aos filtros
// da pesquisa avancada: escolher no mapa e escolher no filtro sao a mesma
// coisa, e os numeros acompanham o resto da pesquisa.

const mapKeyOfCountry = (value: string) =>
  MAP_COUNTRIES.find((country) => normalizeCountryValue(country.name) === value)
    ?.id;

export const NetworkMap: React.FC = () => {
  const { filters, setFilters } = useNetworkFilters();
  const { profiles } = useNetworkProfiles();

  // Os numeros seguem a pesquisa, menos o sitio: esse e dado pelo proprio
  // mapa, e cada pais precisa do seu numero (com a sua Diaspora).
  const scoped = useMemo(
    () =>
      filterProfiles(profiles, {
        ...filters,
        country: "",
        province: "",
        city: "",
      }),
    [filters, profiles],
  );

  const selectedKey = (filters.country && mapKeyOfCountry(filters.country)) || null;

  const handleSelect = useCallback(
    (key: string | null) => {
      const country = MAP_COUNTRIES.find((item) => item.id === key);

      // A regiao e a localidade que estivessem escolhidas deixam de fazer
      // sentido noutro pais.
      setFilters({
        ...filters,
        country: country ? normalizeCountryValue(country.name) : "",
        province: "",
        city: "",
      });
    },
    [filters, setFilters],
  );

  return (
    // Largura toda, encostado a topbar (fixa, h-16).
    <section className="w-full pt-16">
      <MapPulse
        selectedKey={selectedKey}
        onSelectKey={handleSelect}
        profiles={scoped}
        className="rounded-none border-x-0 border-t-0"
      />
    </section>
  );
};
