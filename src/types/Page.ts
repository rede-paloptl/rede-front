/** Mesma forma que o rede-back (modules/pages/page.model.ts). */

export type PageBlockType = "columns" | "highlights" | "document" | "people";

export type ColumnsBlock = {
  id: string;
  type: "columns";
  title: string;
  left: string;
  right: string;
  imageUrl: string | null;
};

export type HighlightItem = { id: string; title: string; text: string };

export type HighlightsBlock = {
  id: string;
  type: "highlights";
  title: string;
  imageUrl: string | null;
  items: HighlightItem[];
};

export type DocumentBlock = {
  id: string;
  type: "document";
  title: string;
  text: string;
  imageUrl: string | null;
  imageSide: "left" | "right";
  documentUrl: string | null;
  buttonLabel: string;
};

export type PersonItem = {
  id: string;
  name: string;
  role: string;
  location: string;
  imageUrl: string | null;
  bio: string;
};

export type PeopleBlock = {
  id: string;
  type: "people";
  title: string;
  people: PersonItem[];
};

export type PageBlock = ColumnsBlock | HighlightsBlock | DocumentBlock | PeopleBlock;

/** Pagina publica criada no painel (rede-back: modules/pages/page.model.ts). */
export type SitePage = {
  id: string;
  slug: string;
  title: string;
  description: string;
  heroImageUrl: string | null;
  blocks: PageBlock[];
  updatedAt?: string;
};

