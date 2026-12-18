/**
 * Personalizacao do site, gerida no painel (Personalizar) e lida da API em
 * /api/v1/site-settings. Mesmo formato que o rede-back
 * (modules/site-settings/site-settings.model.ts).
 *
 * `defaultSiteSettings` e copia dos valores por omissao da API: so se usa
 * se a API nao responder (ou faltar algum campo), para o site nunca ficar sem
 * menu nem imagens.
 */

export const siteSettingsSections = [
  "topbar",
  "footer",
  "heroes",
  "home",
  "partners",
  "auth",
  "placeholders",
  "about",
  "agency",
  "filmCommission",
  "resources",
  "seo",
] as const;

export type SiteSettingsSection = (typeof siteSettingsSections)[number];

export type SiteLink = {
  id: string;
  label: string;
  href: string;
  isVisible: boolean;
};

export type TopbarSettings = {
  logoUrl: string;
  links: SiteLink[];
};

export const socialNetworks = ["facebook", "instagram", "youtube"] as const;

export type SocialNetwork = (typeof socialNetworks)[number];

export type FooterSettings = {
  menuLinks: SiteLink[];
  contactLinks: SiteLink[];
  /** Vazio: o icone aparece, mas sem link (como estava antes). */
  social: Record<SocialNetwork, string>;
};

export const heroPages = ["about", "agency", "news", "newsletter", "opportunities", "film-commission", "resources"] as const;

export type HeroPage = (typeof heroPages)[number];

export type HeroContent = {
  imageUrl: string;
  title: string;
  description: string;
};

export type HeroesSettings = {
  pages: Record<HeroPage, HeroContent>;
  /** Fundo do detalhe de uma noticia ou oportunidade sem imagem propria. */
  fallbackImageUrl: string;
};

export type HomeCard = {
  id: string;
  title: string;
  /** Titulo que aparece ao passar o rato. */
  hoverTitle: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
};

export type HomeSettings = {
  /** Sempre dois: o primeiro fica amarelo, o segundo vermelho. */
  cards: HomeCard[];
  newsletterImageUrl: string;
};

export type PartnerLogo = {
  id: string;
  imageUrl: string;
  alt: string;
};

export type PartnerGroup = {
  id: string;
  title: string;
  /** "right" junta-se ao grupo "left" anterior, na mesma linha. */
  side: "left" | "right";
  logos: PartnerLogo[];
};

export type PartnersSettings = {
  groups: PartnerGroup[];
};

/** Fundos das paginas de conta. */
export type AuthSettings = {
  loginImageUrl: string;
  /** Registo, onboarding, confirmar conta e recuperar palavra-passe. */
  signupImageUrl: string;
};

/** Imagens usadas quando um conteudo nao tem imagem propria. */
export type PlaceholdersSettings = {
  newsImageUrl: string;
  opportunityImageUrl: string;
  newsletterImageUrl: string;
  /** Foto de perfil (cartoes da Rede e pagina de perfil). */
  profileImageUrl: string;
  profileCoverUrl: string;
  /** Foto no menu do topo de quem tem sessao iniciada. */
  avatarUrl: string;
  filmCoverUrl: string;
};

/** Membro da equipa na pagina "Sobre nos". */
export type TeamMember = {
  id: string;
  name: string;
  role: string;
  location: string;
  imageUrl: string;
  /** Texto simples: uma linha em branco separa paragrafos. */
  bio: string;
};

/** Documentos e equipa da pagina "Sobre nos". */
export type AboutSettings = {
  strategyPdfUrl: string;
  governancePdfUrl: string;
  /** Texto por cima da equipa, em duas colunas. */
  teamIntroLeft: string;
  teamIntroRight: string;
  team: TeamMember[];
};

/** Pacote de curtas-metragens da pagina Agencia. */
export type AgencyPackage = {
  id: string;
  title: string;
  /** Etiqueta do cartao, ex: "Uso comercial". */
  type: string;
  /** Texto simples: uma linha em branco separa paragrafos. */
  description: string;
  features: string[];
};

/** Condicao de licenciamento da pagina Agencia. */
export type AgencyLicensingItem = {
  id: string;
  title: string;
  /** Texto simples: uma linha em branco separa paragrafos. */
  content: string;
};

/** Textos da pagina Agencia. Os filmes tem colecao propria (agency_films). */
export type AgencySettings = {
  packagesIntro: string;
  packages: AgencyPackage[];
  licensingItems: AgencyLicensingItem[];
};

/**
 * Texto da pagina Film Commission: Enter muda de linha, **texto** fica
 * destacado a amarelo e os emails viram links.
 */
export type FilmCommissionBlock = {
  title: string;
  text: string;
  /** Ate 4 documentos para ver e descarregar. Sem endereco: nao aparece no site. */
  documents: FilmCommissionDocument[];
  /** Onde ficam os documentos: entre o titulo e o texto, ou no fim da seccao. */
  documentsPosition: FilmCommissionDocumentsPosition;
};

export const filmCommissionDocumentsPositions = ["afterTitle", "end"] as const;

export type FilmCommissionDocumentsPosition = (typeof filmCommissionDocumentsPositions)[number];

/** Cartao ou linha de uma seccao da Film Commission. */
export type FilmCommissionItem = {
  id: string;
  title: string;
  text: string;
};

/** Documento de uma seccao da Film Commission. Sem endereco: nao aparece no site. */
export type FilmCommissionDocument = {
  id: string;
  label: string;
  url: string;
};

/** Seccoes da pagina Film Commission, pela ordem em que aparecem. */
export type FilmCommissionSettings = {
  /** O que estamos a fazer. */
  doing: FilmCommissionBlock;
  /** Onde estamos: texto e estagios numerados. */
  where: FilmCommissionBlock & { stagesTitle: string; stages: FilmCommissionItem[] };
  /** Frentes de trabalho: title e a etiqueta, text a descricao. */
  fronts: FilmCommissionBlock & { items: FilmCommissionItem[] };
  /** Hipoteses em estudo: tipologias numeradas. */
  hypotheses: FilmCommissionBlock & { items: FilmCommissionItem[] };
  /** Rede regional: title e o nome, text a etiqueta. */
  network: FilmCommissionBlock & { subtitle: string; items: FilmCommissionItem[] };
  /** Manual de Procedimentos. */
  manual: FilmCommissionBlock;
  /** Acompanhar o trabalho. */
  follow: FilmCommissionBlock;
};

/** Como aparecem os documentos de uma seccao da pagina Recursos. */
export const resourceLayouts = ["accordion", "covers", "list"] as const;

export type ResourceLayout = (typeof resourceLayouts)[number];

/** Botao amarelo, link sublinhado, ou icones para ver e descarregar. */
export const resourceLinkStyles = ["button", "link", "icons"] as const;

export type ResourceLinkStyle = (typeof resourceLinkStyles)[number];

/** Abrir noutro separador ou descarregar logo. */
export const resourceLinkActions = ["open", "download"] as const;

export type ResourceLinkAction = (typeof resourceLinkActions)[number];

/** Ordem dos documentos: a do painel, alfabetica, ou os mais recentes primeiro. */
export const resourceSorts = ["manual", "alphabetical", "recent"] as const;

export type ResourceSort = (typeof resourceSorts)[number];

/** Titulo dos cartoes da grelha de capas: por cima, por baixo ou escondido. */
export const resourceCoverTitles = ["above", "below", "hidden"] as const;

export type ResourceCoverTitle = (typeof resourceCoverTitles)[number];

/** Documento (ou link) da pagina Recursos. */
export type ResourceDocument = {
  id: string;
  title: string;
  /** Texto curto opcional, debaixo do titulo. */
  description: string;
  /** PDF carregado, caminho do site ou https://. Vazio: aparece como "Em breve". */
  url: string;
  /** "2023", "2023-08" ou "2023-08-14". Vazio: sem data (fica no fim, nos mais recentes). */
  date: string;
  /** Capa, usada na grelha de capas. Vazio: cartao so com o titulo. */
  coverUrl: string;
  /** Vazio: segue o estilo da seccao. */
  linkStyle: ResourceLinkStyle | "";
  /** Texto do botao ou do link. Vazio: o da seccao. */
  buttonLabel: string;
  action: ResourceLinkAction;
  isVisible: boolean;
};

/** Grupo de documentos: no acordeao e cada pais; nos outros, um subtitulo (opcional). */
export type ResourceGroup = {
  id: string;
  title: string;
  isVisible: boolean;
  documents: ResourceDocument[];
};

/** Seccao da pagina Recursos: titulo, texto a esquerda e documentos a direita. */
export type ResourceSection = {
  id: string;
  isVisible: boolean;
  title: string;
  /** Enter muda de linha, **texto** fica a amarelo, emails viram links. */
  text: string;
  layout: ResourceLayout;
  linkStyle: ResourceLinkStyle;
  /** Texto do botao, ex: "Ler documento". */
  buttonLabel: string;
  /** Ordem inicial dos documentos de cada grupo. */
  sort: ResourceSort;
  /** Quem visita pode trocar entre A-Z e mais recentes. */
  showSortOptions: boolean;
  /** Campo de pesquisa por cima dos documentos. */
  showSearch: boolean;
  /** Mostra a data de cada documento. */
  showDates: boolean;
  /** Documentos visiveis antes de "Ver mais" (por grupo). 0: todos. */
  initialCount: number;
  /** Grelha de capas: onde fica o titulo. */
  coverTitle: ResourceCoverTitle;
  groups: ResourceGroup[];
};

/** Pagina Recursos: as seccoes aparecem por esta ordem, debaixo do destaque. */
export type ResourcesSettings = {
  sections: ResourceSection[];
  /** Texto dos documentos ainda sem ficheiro. */
  comingSoonLabel: string;
};

export type SeoSettings = {
  siteName: string;
  description: string;
  /** Imagem quando se partilha a home ou uma pagina sem imagem propria. */
  shareImageUrl: string;
  /** Codigo da meta tag do Google Search Console (vazio: sem verificacao). */
  googleSiteVerification: string;
};

export type SiteSettings = {
  topbar: TopbarSettings;
  footer: FooterSettings;
  heroes: HeroesSettings;
  home: HomeSettings;
  partners: PartnersSettings;
  auth: AuthSettings;
  placeholders: PlaceholdersSettings;
  about: AboutSettings;
  agency: AgencySettings;
  filmCommission: FilmCommissionSettings;
  resources: ResourcesSettings;
  seo: SeoSettings;
};

const link = (id: string, label: string, href: string, isVisible = true): SiteLink => ({ id, label, href, isVisible });

const resourceDocument = (id: string, title: string, values: Partial<ResourceDocument> = {}): ResourceDocument => ({
  id,
  title,
  description: "",
  url: "",
  date: "",
  coverUrl: "",
  linkStyle: "",
  buttonLabel: "",
  action: "open",
  isVisible: true,
  ...values,
});

const resourceGroup = (id: string, title: string, documents: ResourceDocument[]): ResourceGroup => ({
  id,
  title,
  isVisible: true,
  documents,
});

export const defaultSiteSettings: SiteSettings = {
  topbar: {
    logoUrl: "/assets/logo-small.png",
    links: [
      link("about", "Sobre nós", "/about"),
      link("network", "REDE", "/network"),
      link("agency", "Agência", "/agency"),
      link("news", "Notícias", "/news"),
      link("opportunities", "Oportunidades", "/opportunities"),
      link("newsletter", "Newsletter", "/newsletter"),
      link("film-commission", "Film Commission", "/film-commission"),
      link("resources", "Recursos", "/resources"),
    ],
  },
  footer: {
    menuLinks: [
      link("about", "Sobre nós", "/about"),
      link("network", "REDE", "/network"),
      link("agency", "Agência", "/agency"),
      link("news", "Notícias", "/news"),
      link("opportunities", "Oportunidades", "/opportunities"),
      // A pagina /workshops ainda nao existe: fica escondido ate existir.
      link("workshops", "Workshops", "/workshops", false),
      link("newsletter", "Newsletter", "/newsletter"),
      link("film-commission", "Film Commission", "/film-commission"),
      link("resources", "Recursos", "/resources"),
    ],
    contactLinks: [
      link("email", "redecinemapaloptl@gmail.com", "mailto:redecinemapaloptl@gmail.com"),
      link("whatsapp", "WhatsApp: +258 84 951 7611", "https://wa.me/258849517611"),
      link("terms", "Termos de utilização", "/assets/termos-de-utilizacao.pdf"),
      link("privacy", "Política de privacidade", "/assets/politica-de-privacidade.pdf"),
    ],
    social: { facebook: "", instagram: "", youtube: "" },
  },
  heroes: {
    pages: {
      about: {
        imageUrl: "/assets/agency/hero.png",
        title: "Sobre nós",
        description:
          "A REDE de Cinema e Audiovisual PALOP+TL é uma iniciativa criada em 2018 por jovens realizadores, produtores e diretores de festivais dos Países Africanos de Língua Oficial Portuguesa. Procuramos formas de contribuir para a melhoria do ecossistema do setor audiovisual destes países, através de ações complementares, com vários focos de atuação.",
      },
      agency: {
        imageUrl: "/assets/agency/hero.png",
        title: "Agência",
        description:
          "A Agência de Curta-metragem PALOP+TL apoia a nova geração do audiovisual, promovendo filmes, criadores e oportunidades que reforçam a colaboração, a mobilidade cultural e a presença internacional das nossas cinematografias.",
      },
      news: {
        imageUrl: "/assets/news/hero.jpg",
        title: "Notícias",
        description:
          "Encontra aqui as últimas notícias sobre as atividades da REDE de Cinema e Audiovisual PALOP+TL e sobre os profissionais, empresas e organizações do setor audiovisual nestes seis países.",
      },
      newsletter: {
        imageUrl: "/assets/newsletter/hero.png",
        title: "Newsletters",
        description: "Acesse todas as edições da nossa newsletter",
      },
      opportunities: {
        imageUrl: "/assets/opportunities/hero.jpg",
        title: "Oportunidades",
        description: "Oportunidades que transformam ideias em projetos sustentáveis.",
      },
      "film-commission": {
        imageUrl: "/assets/film-commission/hero.jpg",
        title: "Film Commission",
        description:
          "Estamos a estudar como pode funcionar um modelo de Film Commission nos PALOP e em Timor-Leste — e a preparar, entretanto, as ferramentas práticas de que o setor precisa.",
      },
      resources: {
        imageUrl: "/assets/resources/hero.jpg",
        title: "Recursos",
        description:
          "Nesta página encontras recursos adicionais como legislação setorial dos PALOP+TL e estudos de referência, desenvolvidos por várias entidades, sobre as ICC e o setor audiovisual.",
      },
    },
    fallbackImageUrl: "/assets/opportunities/hero.jpg",
  },
  home: {
    cards: [
      {
        id: "network",
        title: "REDE",
        hoverTitle: "Explorar a Rede",
        description:
          "Encontra, conecta-te e colabora com profissionais dos PALOP, enquanto aumentas a tua presença na rede — AQUI.",
        imageUrl: "/assets/home/hero-1.png",
        imageAlt: "Profissionais da REDE de Cinema e Audiovisual PALOP e Timor-Leste",
        href: "/network",
      },
      {
        id: "agency",
        title: "Agência",
        hoverTitle: "Explorar a Agência",
        description: "Faz o teu trabalho chegar mais longe, junto de quem o pode projetar e partilhar — AQUI.",
        imageUrl: "/assets/home/hero-2.jpeg",
        imageAlt: "Profissionais da Agência de Cinema e Audiovisual",
        href: "/agency",
      },
    ],
    newsletterImageUrl: "/assets/home/hero-3.png",
  },
  partners: {
    groups: [
      {
        id: "initiative",
        title: "UMA INICIATIVA",
        side: "left",
        logos: [{ id: "museu-cinema", imageUrl: "/assets/partners/museu-cinema.png", alt: "Museu do Cinema" }],
      },
      {
        id: "implementation",
        title: "PARCEIROS DE IMPLEMENTAÇÃO",
        side: "right",
        logos: [
          { id: "ekran-eventos", imageUrl: "/assets/partners/ekran-eventos.png", alt: "Ekran Eventos" },
          { id: "paralax", imageUrl: "/assets/partners/paralax.png", alt: "Paralax" },
          { id: "tela-digital", imageUrl: "/assets/partners/tela-digital.png", alt: "Tela Digital" },
        ],
      },
      {
        id: "camoes",
        title: "FINANCIADO PELA COOPERAÇÃO PORTUGUESA — CAMÕES, I.P.",
        side: "left",
        logos: [
          {
            id: "camoes",
            imageUrl: "/assets/partners/camoes.png",
            alt: "Camões — Instituto da Cooperação e da Língua, I.P.",
          },
        ],
      },
      {
        id: "institutional",
        title: "PARCEIROS INSTITUCIONAIS",
        side: "right",
        logos: [
          { id: "inic", imageUrl: "/assets/partners/inic.png", alt: "INIC" },
          { id: "ministerio-da-cultura", imageUrl: "/assets/partners/ministerio-da-cultura.png", alt: "Ministério da Cultura" },
        ],
      },
      {
        id: "other-funding",
        title: "OUTROS APOIOS FINANCEIROS",
        side: "left",
        logos: [
          { id: "cultivarte", imageUrl: "/assets/partners/cultivarte.png", alt: "Cultiv'Arte" },
          { id: "ministerio-da-educacao", imageUrl: "/assets/partners/ministerio-da-educacao.png", alt: "Ministério da Educação" },
          { id: "uniao", imageUrl: "/assets/partners/uniao.png", alt: "União Europeia" },
          { id: "expertise-france", imageUrl: "/assets/partners/expertise-france.png", alt: "Expertise France" },
        ],
      },
      {
        id: "previous-phases",
        title: "FASES ANTERIORES DESTE PROJECTO TIVERAM APOIO FINANCEIRO",
        side: "left",
        logos: [
          { id: "uniao-europeia", imageUrl: "/assets/partners/uniao-europeia.png", alt: "União Europeia" },
          { id: "palop-tl-ue", imageUrl: "/assets/partners/palop-tl-ue.png", alt: "PALOP-TL UE" },
        ],
      },
      {
        id: "france",
        title: "IMPLEMENTADO COM O APOIO DA EMBAIXADA DE FRANÇA EM MOÇAMBIQUE",
        side: "right",
        logos: [
          { id: "ccfm", imageUrl: "/assets/partners/ccfm.png", alt: "Centro Cultural Franco-Moçambicano" },
          { id: "france-2", imageUrl: "/assets/partners/france-2.png", alt: "França" },
        ],
      },
    ],
  },
  auth: {
    loginImageUrl: "/assets/login/login.png",
    signupImageUrl: "/assets/signup/signup.png",
  },
  placeholders: {
    newsImageUrl: "/assets/home/news/news-1.png",
    opportunityImageUrl: "/assets/opportunities/hero.jpg",
    newsletterImageUrl: "/assets/newsletter.png",
    profileImageUrl: "/assets/profile/profile.png",
    profileCoverUrl: "/assets/profile/hero.png",
    avatarUrl: "/assets/avatar.png",
    filmCoverUrl: "/assets/placeholder-img.jpg",
  },
  about: {
    // O nome do ficheiro tem o acento decomposto (NFD): tem de ficar igual.
    strategyPdfUrl: "/assets/Estrate\u0301gia_C&V_SITE.pdf",
    governancePdfUrl: "/assets/governação_digital_V0_19-07-26_terms.pdf",
    teamIntroLeft:
      "A equipa é formada por Diana Manhiça — coordenadora-geral e de comunicação — e António Maxlhaieie — assessor de coordenação e diretor de produção do FilmLab —, que representam Moçambique através da AAMCM — Associação dos Amigos do Museu do Cinema em Moçambique. Contam ainda com o apoio de uma gestora de projeto e de uma estagiária de mapeamento e administração.\n\nEm Cabo Verde, a equipa é formada pelas realizadoras e produtoras Samira Vera-Cruz — coordenadora local, coordenadora de formação e de parcerias internacionais — e Emília Wojciechowska — coordenadora local e de curadoria.",
    teamIntroRight:
      "Em São Tomé e Príncipe, a equipa é representada pela realizadora e produtora Katya Aragão, diretora do São Tomé FilmLab, na qualidade de coordenadora local.\n\nNa Guiné-Bissau e em Timor-Leste, a equipa conta com dois pontos focais: o ator e realizador Welket Bungué e o músico e produtor Kay Seran Limak, respetivamente.\n\nAtualmente, a equipa não tem representação em Angola.",
    team: [
      {
        id: "diana",
        name: "Diana Manhiça",
        role: "Coordenação-geral e comunicação",
        location: "Moçambique",
        imageUrl: "/assets/team/diana.jpeg",
        bio: "Diana Manhiça (n.1975, Lisboa) é bacharel em Artes Plásticas pela Faculdade de Belas-Artes de Lisboa, mestre em Comunicação Educacional e Media Digitais pela Universidade Aberta, doutoranda em Media-Arte Digital pela Universidade do Algarve e em Educação à Distância e e-Learning pela Universidade do Minho.\n\nDesde 2005, está envolvida na produção cinematográfica de ficção e não ficção, em várias funções. Faz a curadoria de festivais de cinema, desenvolve propostas educativas, curriculares e iniciativas de mapeamento e networking, e gere a comunicação digital de projetos culturais.\n\nDesenvolve investigação sobre história(s) do cinema em Moçambique, património audiovisual, domínio público e acesso, com atividades de reutilização, advocacia, conteúdos e contextos educativos assistidos por tecnologia.\n\nEstá associada à criação e produção de: a produtora audiovisual Zoom - Produção Gráfica & Vídeo; o KUGOMA - Fórum de Cinema Moçambique; a Semana de Cinema Africano Moçambique; a Associação Amigos do Museu do Cinema em Moçambique; a UPCycles - Residência Criativa Audiovisual; os Encontros do Património Audiovisual e a Rede de Cinema e Audiovisual PALOP+TL.\n\nDiana Manhiça (b.1975, Lisbon) holds a Bachelor's degree in Visual Arts from the Faculty of Fine Arts of Lisbon and a Master's in Educational Communication and Digital Media from Universidade Aberta. She is a PhD student in Digital Media-Art and in Distance Education and eLearning.\n\nSince 2005, she has been involved in fiction and non-fiction film production in various capacities.\n\nShe curates film festivals, develops educational proposals, curricula, mapping and networking initiatives, and manages the digital communication of cultural projects.\n\nShe develops research on the history of cinema in Mozambique and access to audiovisual heritage, with reuse activities, advocacy, content and educational contexts assisted by technology.\n\nShe is associated with the creation and production of: the audiovisual production company Zoom - Produção Gráfica & Vídeo; the KUGOMA  - Mozambique Film Forum; the Mozambique African Film Week; the Friends of the Cinema Museum Association in Mozambique; UPCycles - Audiovisual Creative Residence; The Film Heritage Meetings, and the PALOP+TL Film and Audiovisual Network.",
      },
      {
        id: "antonio",
        name: "António Maxlhaieie",
        role: "Assessoria de coordenação-geral",
        location: "Moçambique",
        imageUrl: "/assets/team/antonio.jpeg",
        bio: "António Simião Maxlhaieie é licenciado em Artes Cénicas - Especialização em Educação Musical (2025), e Mestrando em Artes Cénicas e Estudos Culturais, ambos pela Universidade Pedagógica de Maputo. Estudou Design (2015) e Audiovisual e Cinema (2013) no ISArC - Instituto Superior de Artes e Cultura. Tem formação complementar em temas transversais.\n\nIniciou a sua trajetória profissional em 2008, no Teatro do Oprimido. Em televisão, começou a sua experiência na TIM, onde chegou a coordenador de pós-produção e foi editor de vídeo no Big Brother Angola (Endemol Shine Group).\n\nCineasta moçambicano, atua nas áreas de realização, produção, edição de imagem, caracterização e gestão cultural. Atualmente, concilia a prática criativa e empresarial na Maxfilm Creative e na direção de produção das actividades da AAMCM - Associação dos Amigos do Museu do  Cinema de Moçambique.\n\nNa AAMCM, desde 2020, dirige a produção do KUGOMA - Fórum de Cinema Moçambique, da UPCycles e do FilmLab Moçambique - REDE de Cinema e Audiovisual PALOP+TL. Foi curador da secção de cinema do Mercado das Indústrias Culturais e Criativas de Moçambique (2026).\n\nDinamiza oficinas práticas de audiovisual, animação stop motion, técnicas de câmara para jovens e caracterização para cinema e televisão.",
      },
      {
        id: "telma",
        name: "Telma Costa",
        role: "Gestão de projetos e subvenções",
        location: "Moçambique",
        imageUrl: "/assets/team/telma.png",
        bio: "Socióloga moçambicana com 20 anos de experiência em elaboração, gestão e avaliação de projetos. Experiência com projetos de Cooperação para o Desenvolvimento, Ação Humanitária e Investigação em países como Moçambique, São Tomé e Príncipe, Guiné-Bissau, Brasil, Haiti e Portugal. Responsável pela gestão de projectos e fundos de financiadores como UE, USAID, ONU, Camões I.P., AECID, EDCTP e BMGF. Consultora para o desenvolvimento e implementação de procedimentos e ferramentas de gestão de ONG e recrutamento e seleção de Recursos Humanos.",
      },
      {
        id: "katya",
        name: "Katya Aragão",
        role: "Coordenação local",
        location: "São Tomé e Príncipe",
        imageUrl: "/assets/team/katya.png",
        bio: "Katya Aragão é guionista, realizadora e produtora. É também membro fundadora da Rede de Cinema e Audiovisual PALOP-TL e Diretora do São Tomé Film Lab. Licenciada em Ciências da Comunicação e Cultura pela Universidade Lusófona (ULHT), descobriu o fascínio pelo cinema ainda em criança em São Tomé, inspirada pelas histórias do pai e pelo encantamento dos filmes da Disney. Após mais de 10 anos como jornalista e produtora de televisão, estreou-se na realização em 2017. Em 2022 foi uma das 20 cineastas selecionadas para o concurso “African Folktales, Reimagined” da Netflix & UNESCO. A sua filmografia inclui Ximidô (2026), Mais do que Sobreviver (2025), A Batalha dos Gigantes (2023), Agora Podemos (2021), Nas Nossas Mãos (2019) e Mina Kiá (2017).",
      },
      {
        id: "emilia",
        name: "Emília Wojciechowska",
        role: "Coordenação local e curadoria",
        location: "Cabo Verde",
        imageUrl: "/assets/team/emilia.jpeg",
        bio: "Cineasta e produtora de origem polaca, reside e trabalha em Cabo Verde. Promotora da iniciativa Filmes na Mochila, dedicada a exibições itinerantes, e colabora como curadora na circulação internacional de cinema africano. Assistente de Abderrahmane Sissako no filme Black Tea, produtora do premiado filme Pirinha, de Natasha Craveiro.\n\nEm 2022, realizou a sua primeira curta-metragem Sonho d’Narrador. Tem também trabalhado como mentora no São Tomé e Príncipe Film Lab (2022), no Klaket (2025) e no Filma Kabu Verdi (2026), entre outros. É cofundadora do Kuletivu Nhanha, do Kafuka African Film Festival e Cineclub Mankara.",
      },
      {
        id: "samira",
        name: "Samira Vera-Cruz",
        role: "Coordenação local, formação e parcerias",
        location: "Cabo Verde",
        imageUrl: "/assets/team/samira.png",
        bio: "Samira Vera-Cruz é uma cineasta cabo-verdiana multipremiada, comunicadora de ciência e diretora de fotografia subaquática. Formada em cinema pela American University of Paris, o seu trabalho explora as interseções entre ambiente, memória, identidade e histórias pós-coloniais através de uma narrativa poética centrada nas personagens. As suas curtas-metragens documentário, incluindo Sumara Maré (2023), foram exibidas e premiadas internacionalmente.\n\nMembro fundadora da Rede de Cinema e Audiovisual PALOP-TL, Samira é também mentora e júri em várias iniciativas cinematográficas internacionais. Encontra-se atualmente a desenvolver a sua primeira longa-metragem documentário híbrida, Plastic Atlantis, com o apoio da Generation Africa 2.0, Visions du Réel e NEWF. O projeto, atualmente em pós-produção, recebeu seis prémios de destaque no Durban FilmMart Finance & Pitch Forum 2025, incluindo o Sundance Documentary Fund New Voices Award e o Sheffield DocFest Award, tendo posteriormente sido distinguido com o World Cinema Fund – TUI Care Foundation Award.",
      },
      {
        id: "fabio",
        name: "Fábio Ribeiro",
        role: "Assessoria do estudo sobre Film Commissions",
        location: "Moçambique",
        imageUrl: "/assets/team/fabio.png",
        bio: "Fábio Ribeiro é realizador, diretor de fotografia e produtor, com particular foco em documentário e animação, tendo nos seus filmes autorais um interesse particular pela identidade, memória e pelos arquivos pessoais da (des)colonização, e num plano mais abrangente, o desenvolvimento de pensamento crítico através do processo de criação, exibição e diálogo com o cinema. É coordenador do departamento de audiovisual do coletivo moçambicano ANIMA Estúdio Criativo e membro da REDE de Cinema e Audiovisual dos PALOP+TL, tendo tido ao longo da sua carreira profissional, a oportunidade de filmar um pouco por todo mundo, com particular foco no continente africano e nos países de língua portuguesa. É licenciado em Cinematografia pela Escola Superior de Teatro e Cinema de Lisboa e mestre em Antropologia Visual e dos Media pela Freie Universität de Berlim.",
      },
      {
        id: "kay",
        name: "Kay Seran Limak",
        role: "Ponto focal",
        location: "Timor-Leste",
        imageUrl: "/assets/team/kay.jpeg",
        bio: "Kay Seran Limak é músico, compositor, produtor, multi-instrumentista, professor de música, investigador e agente cultural timorense. Natural de Díli, desenvolveu a sua formação e percurso profissional entre Timor-Leste, Portugal, Reino Unido e Áustria, com estudos em música contemporânea e jazz, Ciências Musicais, composição, improvisação e produção musical.\n\nA sua prática artística cruza jazz, improvisação, música contemporânea e tradições musicais timorenses. Multi-instrumentista, toca guitarra, teclado, baixo, bateria e diversos instrumentos tradicionais de Timor-Leste. Paralelamente à sua atividade artística, tem desempenhado um papel ativo na criação de plataformas dedicadas à promoção e desenvolvimento da música e das indústrias criativas timorenses.\n\nÉ fundador do Dili Jazz Festival, do Timor-Leste Blues Festival, do Timor-Leste Music Awards, do Garden Fest, da Timor-Leste Music Expo e do Festival Nacional de Música, iniciativas dedicadas à promoção da música timorense e da música produzida em Timor-Leste. É igualmente fundador do Youth Collective Timor-Leste, uma plataforma de promoção, capacitação e formação de jovens líderes no âmbito da Política Nacional da Juventude de Timor-Leste.\n\nKay Seran Limak é também fundador do Projeto Beialafonia, uma iniciativa de investigação e criação dedicada ao estudo e desenvolvimento de um sistema musical timorense. O projeto inclui a proposta de uma orquestra de instrumentos tradicionais, o desenvolvimento de sistemas próprios de notação e grafia musical e a criação do Lafa-Lian, um instrumento de treze cordas inspirado nas práticas musicais, na simbologia e no património cultural de Timor-Leste. É autor de um tratado sobre o sistema musical timorense, desenvolvido no âmbito do Projeto Beialafonia.\n\nO Lafa-Lian e a investigação associada ao instrumento têm vindo a afirmar-se como uma proposta de diálogo entre património cultural imaterial, inovação criativa e desenvolvimento das indústrias culturais. Em 2025, Kay Seran Limak apresentou o Lafa-Lian 7.0 na República da Coreia, no âmbito de uma conferência internacional da UNESCO dedicada ao património cultural imaterial e à sua relação com a indústria criativa.\n\nÉ também autor de Timorcentrismo: Uma Nova Epistemologia de Timor, um ensaio que propõe uma reflexão sobre Timor como sujeito epistemológico e sobre a necessidade de pensar e produzir conhecimento a partir das suas próprias referências históricas, culturais e civilizacionais.\n\nAo longo da sua carreira, Kay Seran Limak tem desenvolvido projetos de formação musical, investigação, produção artística, liderança juvenil e consultoria cultural, trabalhando com comunidades, jovens criadores, músicos, instituições culturais e entidades públicas. O seu trabalho procura contribuir para o desenvolvimento de uma expressão contemporânea enraizada nas referências culturais timorenses e para o fortalecimento do ecossistema musical, cultural e criativo de Timor-Leste.",
      },
      {
        id: "welket",
        name: "Welket Bungué",
        role: "Ponto focal",
        location: "Guiné-Bissau",
        imageUrl: "/assets/team/welket.jpeg",
        bio: "",
      },
    ],
  },
  agency: {
    packagesIntro: "Pacotes selecionados de curtas-metragens para distribuição e licenciamento.",
    packages: [
      {
        id: "curadoria-1",
        title: "Curadoria 1",
        type: "Uso comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
      {
        id: "curadoria-2",
        title: "Curadoria 2",
        type: "Uso não comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
      {
        id: "curadoria-3",
        title: "Curadoria 3",
        type: "Uso não comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
      {
        id: "curadoria-4",
        title: "Curadoria 4",
        type: "Uso comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
      {
        id: "curadoria-5",
        title: "Curadoria 5",
        type: "Uso não comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
      {
        id: "curadoria-6",
        title: "Curadoria 6",
        type: "Uso não comercial",
        description: "",
        features: ["Ideal para festivais", "Direitos de distribuição", "Exibição paga", "Licença temporária"],
      },
    ],
    licensingItems: [
      {
        id: "duracao",
        title: "Duração da Licença",
        content: "Licença válida conforme os termos acordados entre as partes.",
      },
      {
        id: "territorio",
        title: "Território",
        content: "Disponível para licenciamento nacional ou internacional.",
      },
      {
        id: "custos",
        title: "Custos e Taxas",
        content: "Os custos variam de acordo com o tipo de utilização pretendida.",
      },
      {
        id: "requisitos",
        title: "Requisitos Técnicos",
        content: "Entrega em formato ProRes, H264 ou DCP, dependendo da finalidade.",
      },
    ],
  },
  filmCommission: {
    doing: {
      title: "O que estamos a fazer",
      text: "A REDE está a desenvolver um estudo que dará origem a um documento de recomendações sobre a implementação do modelo de Film Commissions nos PALOP e em Timor-Leste.\n\nO trabalho junta três coisas: analisar a legislação em vigor em cada país, estudar exemplos internacionais que funcionam, e ouvir quem produz — para perceber como as coisas acontecem na prática, e não apenas como estão escritas.\n\nNão partimos de um modelo pré-definido. As tipologias em estudo estão descritas abaixo e serão avaliadas com base na evidência recolhida.",
      documents: [],
      documentsPosition: "end",
    },
    where: {
      title: "Onde estamos",
      text: "Existe uma análise preliminar da legislação de cinema e audiovisual dos países da rede, que identifica três estágios distintos de maturidade regulatória. Essa base está agora a ser aprofundada, validada e completada com os coordenadores nacionais.",
      documents: [],
      documentsPosition: "end",
      stagesTitle: "Três estágios identificados",
      stages: [
        { id: "lei-setorial", title: "Lei setorial em vigor", text: "Existe uma lei setorial em vigor" },
        {
          id: "instituto-sem-lei",
          title: "Instituto do setor sem enquadramento legal atualizado",
          text: "Existe estrutura institucional, mas o quadro legal não acompanhou.",
        },
        { id: "sem-lei", title: "Sem lei nem\ninstituto do setor", text: "A actividade decorre sem enquadramento próprio." },
      ],
    },
    fronts: {
      title: "As frentes\nde trabalho",
      text: "Cinco frentes que sustentam o estudo e o documento de recomendações.",
      documents: [],
      documentsPosition: "end",
      items: [
        {
          id: "literatura",
          title: "Literatura",
          text: "Revisão de literatura académica e técnica sobre tipologias e boas práticas de Film Commissions.",
        },
        { id: "casos", title: "Casos internacionais", text: "Identificação e análise de exemplos\ninternacionais a consultar." },
        {
          id: "legislacao",
          title: "Legislação",
          text: "Análise técnica da legislação e das políticas públicas de Cultura e Turismo nos países da rede.",
        },
        {
          id: "manual",
          title: "Manual de Procedimentos",
          text: "Produção dos conteúdos de um Manual de Procedimentos de Produção para Moçambique.",
        },
        { id: "estudo-caso", title: "Estudo de caso", text: "Elaboração de uma proposta preliminar\nde estudo de caso em Inhambane." },
      ],
    },
    hypotheses: {
      title: "Hipóteses em\nestudo",
      text: "Três tipologias de recomendação, identificadas nas notas de trabalho da equipa. Nenhuma está escolhida — serão desenvolvidas, aprofundadas e testadas ao longo do estudo.",
      documents: [],
      documentsPosition: "end",
      items: [
        { id: "nacional", title: "Comissão\nnacional", text: "Estrutura de âmbito nacional, em cada país." },
        {
          id: "regional",
          title: "Rede regional\nPALOP+TL",
          text: "Estrutura supranacional de cooperação — «vários países, uma região de produção» — assente em pontos focais e film desks nacionais apoiados por um secretariado regional.",
        },
        {
          id: "regional-interna",
          title: "Comissão\nregional interna",
          text: "Estrutura subnacional, nas variantes pública, privada ou mista.",
        },
      ],
    },
    network: {
      title: "Rede regional,\npontes estratégicas",
      subtitle: "Posicionamento em estudo",
      text: "O posicionamento proposto é o de uma **rede regional com pontes estratégicas para os ecossistemas francófono e anglófono**, refletindo as esferas reais de influência cultural e económica dos sete países da rede.",
      documents: [],
      documentsPosition: "end",
      items: [
        { id: "franca", title: "França · CNC · AFD · OIF", text: "ecossistema francófono" },
        { id: "africa-do-sul", title: "África do Sul", text: "ecossistema anglófono" },
        { id: "australia", title: "Austrália", text: "via Timor-Leste" },
      ],
    },
    manual: {
      title: "Manual de\nProcedimentos\nde Moçambique",
      text: "A metodologia é qualitativa, comparativa e orientada para a decisão, estando organizada em cinco fases parcialmente sobrepostas. Em paralelo com o estudo, estamos a preparar um **Manual de Procedimentos de Produção Audiovisual para Moçambique**: um guia prático sobre como se filma legalmente no país, dirigido a quem produz cá dentro e a quem chega de fora.\n\nO trabalho assenta em duas fontes. Por um lado, a legislação em vigor — o Decreto n.o 57/2024, que regula a actividade audiovisual e cinematográfica, e o regime dos levantamentos e cinematografia aéreos. Por outro, entrevistas a produtores e fixers com experiência de produção nacional e internacional em Moçambique.\n\nO Manual está organizado em três camadas: um roadmap com o circuito essencial, fichas de procedimento por matéria, e anexos com tabelas, contactos e modelos. **Os procedimentos descritos estão em processo de validação junto das instituições competentes**. O Manual será publicado quando essa validação estiver concluída.",
      documents: [],
      documentsPosition: "end",
    },
    follow: {
      title: "Acompanhar o\nTrabalho",
      text: "Estamos a ouvir profissionais do setor em todos os países da rede. Se produz, presta serviços de produção ou trabalha com equipas internacionais, o seu contributo é útil.\n\nEscreva-nos: redecinemapaloptl@gmail.com",
      // Sem endereco ate se carregar o PDF no painel: ate la nao aparecem.
      documents: [
        { id: "manual-mocambique", label: "Manual de Procedimentos de Produção em Moçambique", url: "" },
        { id: "estudo-film-commissions", label: "Estudo PALOP+TL Film Commissions", url: "" },
      ],
      documentsPosition: "afterTitle",
    },
  },
  resources: {
    comingSoonLabel: "Em breve",
    sections: [
      {
        id: "legislacao",
        isVisible: true,
        title: "Legislação",
        text: "Encontras aqui toda a legislação disponível sobre o setor, no quadro legal dos nossos seis países.\n\nPodes consultar os documentos que te sejam úteis, e comparar as diferentes conjunturas que regulam o setor audiovisual nos PALOP e em Timor-Leste.",
        layout: "accordion",
        linkStyle: "button",
        buttonLabel: "Ler documento",
        sort: "manual",
        showSortOptions: false,
        showSearch: false,
        showDates: false,
        initialCount: 0,
        coverTitle: "above",
        groups: [
          resourceGroup("angola", "Angola", [
            resourceDocument("angola-lei-cinema", "Lei do Cinema e Audiovisual"),
            resourceDocument("angola-direitos-autor", "Lei dos Direitos de Autor"),
            resourceDocument("angola-lei-trabalho", "Lei do Trabalho"),
            resourceDocument("angola-estatuto-artista", "Estatuto do Artista"),
            resourceDocument("angola-cinematografia-aerea", "Lei da Cinematografia Aérea para fins civis"),
          ]),
          resourceGroup("cabo-verde", "Cabo Verde", []),
          resourceGroup("guine-bissau", "Guiné-Bissau", []),
          resourceGroup("mocambique", "Moçambique", []),
          resourceGroup("sao-tome-e-principe", "São Tomé e Príncipe", []),
          resourceGroup("timor-leste", "Timor-Leste", []),
        ],
      },
      {
        id: "estudos-setoriais",
        isVisible: true,
        title: "Estudos Setoriais",
        text: "Encontras aqui uma compilação de estudos sobre o setor, de âmbito nacional, regional e internacional.\n\nPodes consultar os documentos que te sejam úteis, e comparar as diferentes conjunturas que regulam o setor audiovisual nos PALOP e em Timor-Leste.",
        layout: "covers",
        linkStyle: "button",
        buttonLabel: "Ler documento",
        sort: "recent",
        showSortOptions: true,
        showSearch: true,
        showDates: true,
        initialCount: 6,
        coverTitle: "above",
        groups: [
          resourceGroup("estudos", "", [
            resourceDocument("unesco-african-film-industry", "The African Film Industry (UNESCO)", {
              date: "2021",
              coverUrl: "/assets/resources/estudos/unesco-african-film-industry.jpg",
            }),
            resourceDocument("icc-angola", "Mapping the cultural and creative industries in Angola (UNCTAD)", {
              url: "/assets/resources/estudos/icc-angola.pdf",
              date: "2023",
              coverUrl: "/assets/resources/estudos/icc-angola.jpg",
            }),
          ]),
        ],
      },
      {
        id: "outros",
        isVisible: true,
        title: "Outros",
        text: "Há muita informação e conhecimento relevantes para o setor.\nAqui podes encontrar algumas dessas publicações.\n\nPodes também partilhar connosco outros recursos que consideras serem úteis para que os disponibilizemos neste espaço.\n\n**Usa o email:**\nredecinemapaloptl@gmail.com",
        layout: "covers",
        linkStyle: "button",
        buttonLabel: "Ler documento",
        sort: "recent",
        showSortOptions: true,
        showSearch: true,
        showDates: true,
        initialCount: 6,
        coverTitle: "above",
        groups: [resourceGroup("outros", "", [])],
      },
    ],
  },
  seo: {
    siteName: "Rede Cinema PALOP-TL",
    description:
      "Plataforma da rede de cinema e audiovisual dos países africanos de língua oficial portuguesa e Timor-Leste: profissionais, notícias, oportunidades e agência.",
    shareImageUrl: "/assets/home/hero-1.png",
    googleSiteVerification: "",
  },
};

/**
 * Completa um valor gravado com os valores por omissao: campos que faltam (ex:
 * uma seccao gravada antes de um campo novo existir) ou com o tipo errado
 * ficam com o valor original. Listas vem inteiras do valor gravado.
 */
export function withDefaults<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) ? value : defaults) as T;

  if (defaults !== null && typeof defaults === "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return defaults;

    const merged: Record<string, unknown> = { ...(value as Record<string, unknown>) };

    for (const [key, fallback] of Object.entries(defaults)) {
      merged[key] = withDefaults(fallback, (value as Record<string, unknown>)[key]);
    }

    return merged as T;
  }

  return (typeof value === typeof defaults ? value : defaults) as T;
}

const resourceSectionDefaults: ResourceSection = {
  id: "",
  isVisible: true,
  title: "",
  text: "",
  layout: "list",
  linkStyle: "button",
  buttonLabel: "Ler documento",
  sort: "manual",
  showSortOptions: false,
  showSearch: false,
  showDates: false,
  initialCount: 0,
  coverTitle: "above",
  groups: [],
};

const resourceGroupDefaults: ResourceGroup = { id: "", title: "", isVisible: true, documents: [] };

/**
 * Completa cada seccao, grupo e documento da pagina Recursos com os valores
 * por omissao (ex: gravados antes de um campo novo existir).
 */
export function normalizeResources(value: ResourcesSettings): ResourcesSettings {
  return {
    ...value,
    sections: value.sections.map((section) => ({
      ...withDefaults(resourceSectionDefaults, section),
      groups: withDefaults<ResourceGroup[]>([], section?.groups).map((group) => ({
        ...withDefaults(resourceGroupDefaults, group),
        documents: withDefaults<ResourceDocument[]>([], group?.documents).map((document) =>
          withDefaults(resourceDocument("", ""), document)
        ),
      })),
    })),
  };
}
