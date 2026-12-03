import { SelectItemType } from '../network/filters'
import { getTaxonomy, sortByLabel, type TaxonomyKind } from '@/lib/taxonomy'
import { FilmType } from './Films'

/**
 * O genero de um filme do catalogo cobre as duas listas: os formatos
 * (documentario, animacao, ...) sairam dos generos para uma lista propria, e
 * os filmes que ja os tinham continuam a ser encontrados por eles.
 */
export const agencyGenreKinds: TaxonomyKind[] = ['film-genre', 'film-format']

export const getAgencyGenreOptions = (): SelectItemType[] => {
  const taxonomy = getTaxonomy()

  return [...taxonomy.filmGenres, ...taxonomy.filmFormats].sort(sortByLabel)
}

export type FilmFilters = {
  search: string
  country: string
  genre: string
  year: string
}

export const defaultFilmFilters: FilmFilters = {
  search: '',
  country: '',
  genre: '',
  year: '',
}

export function filterFilms(films: FilmType[], filters: FilmFilters): FilmType[] {
  const search = filters.search.trim().toLowerCase()

  return films.filter((film) => {
    if (search) {
      const haystack = [film.title, film.director, ...film.tags.map((tag) => tag.label)]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(search)) return false
    }

    // Os filtros usam ids das listas; os filmes guardam o slug.
    const taxonomy = getTaxonomy()
    if (filters.country && taxonomy.id(film.country, ['country']) !== filters.country) return false
    if (filters.genre && taxonomy.id(film.genre, agencyGenreKinds) !== filters.genre) return false
    if (filters.year && film.year !== filters.year) return false

    return true
  })
}

export function getFilmYearOptions(films: FilmType[]): SelectItemType[] {
  const years = Array.from(new Set(films.map((film) => film.year).filter(Boolean))).sort((a, b) => Number(b) - Number(a))
  return years.map((year) => ({ label: year, value: year }))
}
