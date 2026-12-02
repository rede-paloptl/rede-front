import type { SocialLinks, SocialNetwork } from "@/types/Profile";

// As mesmas regras da API (rede-back, user.schemas.ts): o que passa aqui não
// pode ser recusado lá com um "Payload invalido.".

/** Expressão do email do zod, que a API usa. */
const EMAIL = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9-]*\.)+[A-Z]{2,}$/i;

export const isValidEmail = (value?: string) => EMAIL.test(value?.trim() ?? "");

/** yyyy-mm-dd: o campo de data deixa escrever anos com mais de 4 algarismos. */
export const isValidDate = (value?: string) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "");

const socialDomains: Record<SocialNetwork, string> = {
  website: "",
  facebook: "facebook.com",
  instagram: "instagram.com",
  linkedin: "linkedin.com/in",
  youtube: "youtube.com",
  tiktok: "tiktok.com",
  imdb: "imdb.com/name",
};

// O YouTube e o TikTok mantêm o @ no endereço (youtube.com/@canal); as outras
// redes usam só o nome.
const networksThatKeepHandlePrefix: SocialNetwork[] = ["tiktok", "youtube"];

/** Um nome de utilizador sem @ ("nome", "nome.apelido"), e não um endereço. */
const isBareHandle = (value: string, domain: string) =>
  !/[/:\s]/.test(value) && !/^www\./i.test(value) && value.toLowerCase() !== domain.split("/")[0];

/**
 * Aceita o que a pessoa escrever: um endereço completo fica como está, "@nome"
 * ou "nome" vira o perfil da rede respetiva e um domínio solto ganha o https://.
 */
export const toSocialUrl = (network: SocialNetwork, value: string) => {
  const trimmedValue = value.trim();

  if (!trimmedValue) return "";
  if (/^https?:\/\//i.test(trimmedValue)) return trimmedValue;

  const domain = socialDomains[network];

  if (domain && (trimmedValue.startsWith("@") || isBareHandle(trimmedValue, domain))) {
    const name = trimmedValue.replace(/^@/, "");

    return `https://${domain}/${networksThatKeepHandlePrefix.includes(network) ? "@" : ""}${name}`;
  }

  return `https://${trimmedValue}`;
};

/** Vazio conta como válido: as redes são opcionais. */
export const isValidSocialLink = (network: SocialNetwork, value?: string) => {
  const link = toSocialUrl(network, value ?? "");

  if (!link) return true;
  // Com espaços não é um endereço; só "@" não diz qual é o perfil.
  if (/\s/.test(link) || value?.trim() === "@") return false;

  try {
    return new URL(link).hostname.includes(".");
  } catch {
    return false;
  }
};

export const areSocialLinksValid = (socialLinks?: SocialLinks) =>
  Object.entries(socialLinks ?? {}).every(([network, value]) => isValidSocialLink(network as SocialNetwork, value));
