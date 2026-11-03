"use client";

import type { FilmType } from "@/components/agency/Films";
import { agencyGenreKinds } from "@/components/agency/actions";
import { getTaxonomy } from "@/lib/taxonomy";

import { getPublicContent } from "./publicContent";

type ApiFilm = Omit<FilmType, "tags"> & { themes?: string[] };

// A API grava ids das listas (Configurações). Os cartões mostram os nomes, por
// isso as etiquetas são montadas aqui: país, género e temas.
const toSiteFilm = ({ themes = [], ...film }: ApiFilm): FilmType => {
  const taxonomy = getTaxonomy();
  const labels = [
    taxonomy.label(film.country, ["country"]),
    taxonomy.label(film.genre, agencyGenreKinds),
    ...themes.map((theme) => taxonomy.label(theme, ["film-theme"])),
  ];

  return { ...film, tags: labels.filter(Boolean).map((label) => ({ label })) };
};

/** Filmes do catálogo da Agência. */
export const getAgencyFilms = () =>
  getPublicContent<{ films?: ApiFilm[] }, FilmType[]>(
    "/api/v1/agency-films",
    (response) => (response.films ?? []).map(toSiteFilm),
    "Não foi possível carregar os filmes.",
  );
