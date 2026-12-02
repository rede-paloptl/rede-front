"use client";

import { api } from "@/lib/api";
import { CompanyType, LoggedUser, User } from "@/types/User";

export type NetworkUser = Omit<User, "profileData"> & {
  id?: string;
  _id?: string;
  profileData?: User["profileData"] | null;
};

export type UpdateUserInput = {
  name?: string;
  email?: string;
  imageUrl?: string | null;
  password?: string;
  // Parcial: o servidor funde este patch com o perfil ja gravado.
  profileData?: Partial<User["profileData"]> | null;
};

export type GetLoggedUserResponseType = {
  error?: string;
  message?: string;
  /** O servidor recusou o token: a sessao local ja nao vale nada. */
  unauthorized?: boolean;
  data?: {
    user?: User;
  };
};

export type UpdateUserResponseType = {
  error?: string;
  message?: string;
  unauthorized?: boolean;
  /** Campos que a API recusou (ex.: "profileData.professionalEmail"). */
  invalidFields?: string[];
  data?: {
    user?: User;
  };
};

export type DeleteUserResponseType = {
  error?: string;
  message?: string;
  unauthorized?: boolean;
};

export type GetUsersResponseType = {
  error?: string;
  message?: string;
  data?: {
    users: NetworkUser[];
  };
};

type UsersApiResponse = {
  error?: string;
  message?: string;
  users?: NetworkUser[];
  data?: {
    users?: NetworkUser[];
  };
};

type ApiError = {
  response?: {
    status?: number;
    data?: {
      error?: string;
      message?: string;
      details?: { field?: string }[];
    };
  };
};

const getApiError = (err: unknown): ApiError => {
  return typeof err === "object" && err !== null ? err as ApiError : {};
};

/**
 * O token foi recusado pelo servidor (expirou, foi revogado ou nunca seguiu).
 * Nestes casos nao ha nada a tentar de novo: a sessao local tem de cair.
 */
const isUnauthorized = (apiError: ApiError): boolean => {
  const status = apiError.response?.status;

  return status === 401 || status === 403;
};

const normalizeUsersResponse = (data: UsersApiResponse | NetworkUser[]): NetworkUser[] => {
  if (Array.isArray(data)) return data;

  return data.users ?? data.data?.users ?? [];
};

export const getUsers = async (): Promise<GetUsersResponseType> => {
  try {
    const responseData = await fetch("/api/users", {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const data = await responseData.json() as UsersApiResponse | NetworkUser[];

    if (!responseData.ok) {
      return {
        error:
          Array.isArray(data)
            ? "Erro desconhecido"
            : data.error || "Erro desconhecido",
        message:
          Array.isArray(data)
            ? "Não foi possível carregar os Usuários."
            : data.message || "Não foi possível carregar os Usuários.",
      };
    }

    return {
      data: {
        users: normalizeUsersResponse(data),
      },
    };
  } catch (err: unknown) {
    const apiError = getApiError(err);

    return {
      error:
        apiError.response?.data?.error ||
        "Erro desconhecido",
      message:
        apiError.response?.data?.message ||
        "Não foi possível carregar os Usuários.",
    };
  }
};

/**
 * Le o perfil do utilizador autenticado directamente da API.
 *
 * E a fonte da verdade: o localStorage pode estar desactualizado (outro
 * dispositivo, outro separador, sessao antiga) e nunca deve servir de base
 * para gravar.
 */
export const getLoggedUser = async (): Promise<GetLoggedUserResponseType> => {
  try {
    const responseData = await api.get("/api/v1/users/me");

    return {
      data: responseData.data?.user
        ? {
          user: responseData.data.user,
        }
        : undefined,
      message: responseData.data?.message,
    };
  } catch (err: unknown) {
    const apiError = getApiError(err);

    return {
      error:
        apiError.response?.data?.error ||
        "Erro desconhecido",
      message:
        apiError.response?.data?.message ||
        "Não foi possível carregar os dados do perfil.",
      unauthorized: isUnauthorized(apiError),
    };
  }
};

export const updateLoggedUser = async (
  data: UpdateUserInput
): Promise<UpdateUserResponseType> => {
  try {
    const responseData = await api.patch(
      "/api/v1/users/me",
      data
    );

    return {
      data: responseData.data?.user
        ? {
          user: responseData.data.user,
        }
        : undefined,
      message:
        responseData.data?.message ||
        "Dados atualizados com sucesso.",
    };
  } catch (err: unknown) {
    const apiError = getApiError(err);

    return {
      error:
        apiError.response?.data?.error ||
        "Erro desconhecido",
      message:
        apiError.response?.data?.message ||
        "Não foi possível atualizar os dados.",
      unauthorized: isUnauthorized(apiError),
      invalidFields: apiError.response?.data?.details?.flatMap((detail) => detail.field ?? []),
    };
  }
};

export const deleteLoggedUser = async (): Promise<DeleteUserResponseType> => {
  try {
    const responseData = await api.delete(
      "/api/v1/users/me"
    );

    return {
      message:
        responseData.data?.message ||
        "Usuário apagado com sucesso.",
    };
  } catch (err: unknown) {
    const apiError = getApiError(err);

    return {
      error:
        apiError.response?.data?.error ||
        "Erro desconhecido",
      message:
        apiError.response?.data?.message ||
        "Não foi possível apagar o Usuário.",
      unauthorized: isUnauthorized(apiError),
    };
  }
};

// --- Perfis associados (Empresa, Festival, Instituicao) da conta autenticada.

export type AssociatedProfile = LoggedUser;

export type GetAssociatedProfilesResponseType = {
  error?: string;
  message?: string;
  unauthorized?: boolean;
  data?: {
    profiles: AssociatedProfile[];
  };
};

export type CreateAssociatedProfileInput = {
  name: string;
  companyType: CompanyType;
  username?: string;
  /** Dados do assistente de criacao; gravados com o perfil, de uma so vez. */
  profileData?: Partial<User["profileData"]>;
};

export type CreateAssociatedProfileResponseType = {
  error?: string;
  message?: string;
  unauthorized?: boolean;
  data?: {
    profile: AssociatedProfile;
  };
};

/** Respostas de um perfil associado concreto: notFound = apagado ou nao e desta conta. */
type AssociatedProfileFlags = {
  notFound?: boolean;
};

const toAssociatedProfileError = (err: unknown, fallbackMessage: string) => {
  const apiError = getApiError(err);

  return {
    error: apiError.response?.data?.error || "Erro desconhecido",
    message: apiError.response?.data?.message || fallbackMessage,
    // Uma conta Empresa antiga recebe 403 ao criar: nao e sessao expirada.
    unauthorized:
      isUnauthorized(apiError) &&
      apiError.response?.data?.error !== "INDIVIDUAL_ACCOUNT_REQUIRED",
    notFound: apiError.response?.status === 404,
  };
};

export const getAssociatedProfiles = async (): Promise<GetAssociatedProfilesResponseType> => {
  try {
    const responseData = await api.get("/api/v1/users/me/profiles");

    return {
      data: {
        profiles: responseData.data?.profiles ?? [],
      },
    };
  } catch (err: unknown) {
    return toAssociatedProfileError(err, "Não foi possível carregar os perfis associados.");
  }
};

export const createAssociatedProfile = async (
  data: CreateAssociatedProfileInput
): Promise<CreateAssociatedProfileResponseType> => {
  try {
    const responseData = await api.post("/api/v1/users/me/profiles", data);

    return {
      data: responseData.data?.profile
        ? { profile: responseData.data.profile }
        : undefined,
      message: responseData.data?.message || "Perfil criado com sucesso.",
    };
  } catch (err: unknown) {
    return toAssociatedProfileError(err, "Não foi possível criar o perfil.");
  }
};

/** Mesmo formato do getLoggedUser, para a pagina de perfil tratar os dois casos igual. */
export const getAssociatedProfile = async (
  id: string
): Promise<GetLoggedUserResponseType & AssociatedProfileFlags> => {
  try {
    const responseData = await api.get(`/api/v1/users/me/profiles/${encodeURIComponent(id)}`);

    return {
      data: responseData.data?.profile
        ? { user: responseData.data.profile }
        : undefined,
    };
  } catch (err: unknown) {
    return toAssociatedProfileError(err, "Não foi possível carregar os dados do perfil.");
  }
};

export const updateAssociatedProfile = async (
  id: string,
  data: UpdateUserInput
): Promise<UpdateUserResponseType & AssociatedProfileFlags> => {
  try {
    const responseData = await api.patch(`/api/v1/users/me/profiles/${encodeURIComponent(id)}`, data);

    return {
      data: responseData.data?.profile
        ? { user: responseData.data.profile }
        : undefined,
      message: responseData.data?.message || "Dados atualizados com sucesso.",
    };
  } catch (err: unknown) {
    return toAssociatedProfileError(err, "Não foi possível atualizar os dados.");
  }
};

export const deleteAssociatedProfile = async (
  id: string
): Promise<DeleteUserResponseType & AssociatedProfileFlags> => {
  try {
    const responseData = await api.delete(`/api/v1/users/me/profiles/${encodeURIComponent(id)}`);

    return {
      message: responseData.data?.message || "Perfil apagado com sucesso.",
    };
  } catch (err: unknown) {
    return toAssociatedProfileError(err, "Não foi possível apagar o perfil.");
  }
};
