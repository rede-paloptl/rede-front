'use server'

import { api } from '@/lib/api'
import { LoggedUser, User } from '@/types/User'
import { headers } from 'next/headers'
import { isAxiosError } from 'axios'

export type ConfirmationBaseUrlPayload = {
  confirmationBaseUrl?: string;
}

export type SignupPayload = User & ConfirmationBaseUrlPayload & {
  // Presente quando loginType === "google"; o backend verifica-o.
  idToken?: string;
  // Cloudflare Turnstile, exigido no signup por email.
  turnstileToken?: string;
};

const getRequestBaseUrl = async () => {
  try {
    const requestHeaders = await headers();
    const origin = requestHeaders.get("origin");

    if (origin) return origin;

    const referer = requestHeaders.get("referer");

    if (referer) {
      return new URL(referer).origin;
    }

    const forwardedProto = requestHeaders.get("x-forwarded-proto") ?? "https";
    const forwardedHost = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");

    return forwardedHost ? `${forwardedProto}://${forwardedHost}` : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Estas actions correm no servidor do Next, por isso a API veria o IP e a
 * localizacao da Vercel. Reencaminhamos os do browser para o historico de
 * sessoes e o email de alerta. O segredo prova a API que vem de nos.
 */
const getClientForwardHeaders = async (): Promise<Record<string, string>> => {
  try {
    const requestHeaders = await headers();
    const forwarded: Record<string, string> = {};

    const set = (name: string, value: string | null | undefined) => {
      if (value) forwarded[name] = value;
    };

    const clientIp =
      requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      requestHeaders.get("x-real-ip");

    set("x-client-ip", clientIp);
    set("x-client-user-agent", requestHeaders.get("user-agent"));
    set("x-client-country", requestHeaders.get("x-vercel-ip-country"));
    set("x-client-region", requestHeaders.get("x-vercel-ip-country-region"));
    set("x-client-city", requestHeaders.get("x-vercel-ip-city"));
    set("x-client-origin", await getRequestBaseUrl());
    set("x-internal-secret", process.env.INTERNAL_API_SECRET);

    return forwarded;
  } catch {
    return {};
  }
}

export type SignupResponseType = {
  error?: string;
  message?: string;
  data?: {
    user: User;
    requiresEmailConfirmation: boolean;
    /** So em desenvolvimento local: a API nao envia o email e devolve o token. */
    devConfirmationToken?: string;
  };
}

export const signup = async (user: SignupPayload): Promise<SignupResponseType> => {
  try {
    const responseData = await api.post("/api/v1/auth/signup", {
      ...user,
      confirmationBaseUrl: user.confirmationBaseUrl ?? await getRequestBaseUrl(),
    });
    if (responseData.data) {
      const { user, requiresEmailConfirmation, devConfirmationToken } = responseData.data;
      return {
        data: { user, requiresEmailConfirmation, devConfirmationToken }
      }
    }

    return {
      message: "Erro desconhecido",
      error: "",
      data: undefined
    };
  } catch (err: any) {
    const data = err.response?.data;
    console.error("[signup] falhou:", err.response?.status ?? err.code, data ?? err.message);

    // Sem resposta = a API nao respondeu (desligada / URL errada).
    if (!err.response) {
      return {
        error: "NETWORK_ERROR",
        message: "Não foi possível ligar ao servidor. Tente novamente dentro de instantes."
      }
    }

    const fieldErrors = Array.isArray(data?.details)
      ? data.details.map((detail: { field?: string; message?: string }) => detail.field || detail.message).filter(Boolean).join(", ")
      : "";

    return {
      error: data?.error || "Erro desconhecido",
      message: data?.message
        ? fieldErrors ? `${data.message} (${fieldErrors})` : data.message
        : "Não foi possível realizar o cadastro"
    }
  }
}


export type ResendConfirmationResponseType = {
  message?: string;
  error?: string;
}

export const resendConfirmationEmail = async (email: string, payload: ConfirmationBaseUrlPayload = {}): Promise<ResendConfirmationResponseType> => {
  try {
    const responseData = await api.post<ResendConfirmationResponseType>("/api/v1/auth/resend-confirmation", {
      email,
      confirmationBaseUrl: payload.confirmationBaseUrl ?? await getRequestBaseUrl(),
    });
    return { message: responseData.data?.message }
  } catch (err: any) {
    return {
      error: err.response?.data?.error || "Erro desconhecido",
      message: err.response?.data?.message || "Não foi possível reenviar o email de confirmação"
    }
  }
}


type ConfirmResponseType = {
  user?: LoggedUser;
  token?: string;
  message?: string;
  error?: string;
}

export const confirmAccountAndChangePassword = async (token: string, password: string): Promise<ConfirmResponseType> => {
  try {
    const responseData = await api.post<ConfirmResponseType>("/api/v1/auth/confirm-email-setpassword", { token, password }, {
      headers: await getClientForwardHeaders(),
    });
    if (responseData.data) {
      const { user, token } = responseData.data;
      return { user, token }
    }

    return {
      message: "Erro desconhecido",
      error: "",
      user: undefined
    };
  } catch (err: any) {
    return {
      error: err.response?.data?.error || "Erro desconhecido",
      message: err.response?.data?.message || "Não foi possível realizar a operação"
    }
  }
}


export type LoginUsingEmailAndPassResponseType = {
  user?: LoggedUser;
  token?: string;
  message?: string;
  error?: string;
}

export const loginUsingEmailAndPassword = async (email: string, password: string, turnstileToken?: string): Promise<LoginUsingEmailAndPassResponseType> => {
  try {
    // "email" pode ser um email ou um numero de WhatsApp: a API decide.
    const responseData = await api.post<LoginUsingEmailAndPassResponseType>("/api/v1/auth/login-using-email-and-password", { identifier: email, password, turnstileToken: turnstileToken || undefined }, {
      headers: await getClientForwardHeaders(),
    });
    const { data: user, token } = responseData.data as LoginUsingEmailAndPassResponseType & { data?: LoggedUser };

    return { user, token }
  } catch (err: any) {
    return {
      error: err.response?.data?.error || "Erro desconhecido",
      message: err.response?.data?.message || "Não foi possível iniciar sessão"
    }
  }
}


export type GoogleLoginPayload = {
  idToken: string;
}

export const loginUsingGoogle = async ({ idToken }: GoogleLoginPayload): Promise<LoginUsingEmailAndPassResponseType> => {
  try {
    const responseData = await api.post<LoginUsingEmailAndPassResponseType>("/api/v1/auth/login-using-google", { idToken }, {
      headers: await getClientForwardHeaders(),
    });
    const { data: user, token } = responseData.data as LoginUsingEmailAndPassResponseType & { data?: LoggedUser };

    return { user, token }
  } catch (err: any) {
    return {
      error: err.response?.data?.error || "Erro desconhecido",
      message: err.response?.data?.message || "Não foi possível iniciar sessão com o Google"
    }
  }
}

export type PasswordResetResponseType = {
  message?: string;
  error?: string;
}

const toPasswordResetError = (err: unknown, fallbackMessage: string): PasswordResetResponseType => {
  const data = isAxiosError(err) ? err.response?.data : undefined;

  return {
    error: data?.error || "Erro desconhecido",
    message: data?.message || fallbackMessage,
  }
}

/** Pede o email com o link para definir uma nova palavra-passe. */
export const requestPasswordReset = async (email: string, turnstileToken?: string): Promise<PasswordResetResponseType> => {
  try {
    const responseData = await api.post<PasswordResetResponseType>("/api/v1/auth/request-password-reset", {
      email,
      resetBaseUrl: await getRequestBaseUrl(),
      turnstileToken: turnstileToken || undefined,
    }, {
      headers: await getClientForwardHeaders(),
    });

    return { message: responseData.data?.message }
  } catch (err: unknown) {
    return toPasswordResetError(err, "Não foi possível enviar o pedido. Tente novamente.")
  }
}

/** Define a nova palavra-passe com o token do link do email. */
export const resetPassword = async (token: string, password: string): Promise<PasswordResetResponseType> => {
  try {
    const responseData = await api.post<PasswordResetResponseType>("/api/v1/auth/reset-password", { token, password });

    return { message: responseData.data?.message }
  } catch (err: unknown) {
    return toPasswordResetError(err, "Não foi possível atualizar a palavra-passe.")
  }
}


// --- Contas por WhatsApp (codigo OTP no registo e na recuperacao)

export type WhatsAppAvailability = {
  enabled: boolean;
  limitReached: boolean;
}

export type PhoneCodeSent = {
  otpId: string;
  expiresInSeconds: number;
  resendInSeconds: number;
  status: "sent" | "delivered" | "read" | "failed";
  /** O numero nao tem WhatsApp: o site sugere o email. */
  notOnWhatsApp: boolean;
  /** So na recuperacao: recuperacoes que a conta ainda pode concluir, contando com esta. */
  resetsLeft?: number;
}

export type PhoneCodeResponseType = {
  error?: string;
  message?: string;
  data?: PhoneCodeSent;
}

export type PhoneSignupPayload = {
  name: string;
  phone: string;
  username?: string;
  turnstileToken?: string;
}

export type PhoneConfirmPayload = {
  otpId: string;
  code: string;
  password: string;
}

const toAuthError = (err: unknown, fallbackMessage: string) => {
  const data = isAxiosError(err) ? err.response?.data : undefined;

  return {
    error: data?.error || (isAxiosError(err) && !err.response ? "NETWORK_ERROR" : "Erro desconhecido"),
    message: data?.message || fallbackMessage,
  }
}

/** Se o site deve oferecer a opcao WhatsApp (envio configurado e margem no mes). */
/** Paginas onde o painel pode esconder a opcao WhatsApp. */
export type WhatsAppFlow = "login" | "signup" | "reset";

type WhatsAppAvailabilityResponse = WhatsAppAvailability & { show?: Partial<Record<WhatsAppFlow, boolean>> };

/** `enabled` ja diz se esta pagina mostra a opcao (envio configurado e visivel no painel). */
export const getWhatsAppAvailability = async (flow: WhatsAppFlow): Promise<WhatsAppAvailability> => {
  try {
    const { data } = await api.get<WhatsAppAvailabilityResponse>("/api/v1/auth/phone/availability");
    // Uma API antiga nao manda `show`: tudo visivel, como antes.
    return { enabled: data.enabled && data.show?.[flow] !== false, limitReached: data.limitReached };
  } catch {
    return { enabled: false, limitReached: false };
  }
}

export const startPhoneSignup = async (payload: PhoneSignupPayload): Promise<PhoneCodeResponseType> => {
  try {
    const responseData = await api.post<PhoneCodeSent>("/api/v1/auth/phone/signup", payload);
    return { data: responseData.data };
  } catch (err: unknown) {
    return toAuthError(err, "Não foi possível enviar o código.");
  }
}

export const resendPhoneCode = async (otpId: string): Promise<PhoneCodeResponseType> => {
  try {
    const responseData = await api.post<PhoneCodeSent>("/api/v1/auth/phone/resend", { otpId });
    return { data: responseData.data };
  } catch (err: unknown) {
    return toAuthError(err, "Não foi possível reenviar o código.");
  }
}

export const getPhoneCodeStatus = async (otpId: string): Promise<Pick<PhoneCodeSent, "status" | "notOnWhatsApp"> | null> => {
  try {
    const responseData = await api.get(`/api/v1/auth/phone/otp/${encodeURIComponent(otpId)}/status`);
    return responseData.data;
  } catch {
    return null;
  }
}

export const confirmPhoneSignup = async (payload: PhoneConfirmPayload): Promise<ConfirmResponseType> => {
  try {
    const responseData = await api.post<ConfirmResponseType>("/api/v1/auth/phone/signup/confirm", payload, {
      headers: await getClientForwardHeaders(),
    });
    const { user, token } = responseData.data;
    return { user, token };
  } catch (err: unknown) {
    return toAuthError(err, "Não foi possível criar a conta.");
  }
}

export const requestPhonePasswordReset = async (phone: string, turnstileToken?: string): Promise<PhoneCodeResponseType> => {
  try {
    const responseData = await api.post<PhoneCodeSent>("/api/v1/auth/phone/request-reset", {
      phone,
      turnstileToken: turnstileToken || undefined,
    }, {
      headers: await getClientForwardHeaders(),
    });
    return { data: responseData.data };
  } catch (err: unknown) {
    return toAuthError(err, "Não foi possível enviar o código.");
  }
}

export const resetPasswordWithPhone = async (payload: PhoneConfirmPayload): Promise<PasswordResetResponseType> => {
  try {
    const responseData = await api.post<PasswordResetResponseType>("/api/v1/auth/phone/reset", payload);
    return { message: responseData.data?.message }
  } catch (err: unknown) {
    return toAuthError(err, "Não foi possível atualizar a palavra-passe.");
  }
}
