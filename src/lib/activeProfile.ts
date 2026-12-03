import type { LoggedUser } from "@/types/User";

/**
 * Perfil associado (Empresa, Festival, Instituicao) que a conta esta a gerir.
 * Ausente = a propria conta Individual.
 *
 * Fica no localStorage, como a sessao: o AuthContext le-o ao arrancar e o
 * upload de ficheiros usa o id para guardar as imagens no perfil certo.
 */
export const ACTIVE_PROFILE = "rede.active-profile";

export const readActiveProfile = (): LoggedUser | null => {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(ACTIVE_PROFILE);

    return stored ? JSON.parse(stored) as LoggedUser : null;
  } catch {
    return null;
  }
};

export const writeActiveProfile = (profile: LoggedUser | null) => {
  if (typeof window === "undefined") return;

  try {
    if (profile) {
      window.localStorage.setItem(ACTIVE_PROFILE, JSON.stringify(profile));
    } else {
      window.localStorage.removeItem(ACTIVE_PROFILE);
    }
  } catch {
    // localStorage indisponivel: o perfil activo dura so esta pagina.
  }
};

export const getActiveProfileId = () => readActiveProfile()?.id;
