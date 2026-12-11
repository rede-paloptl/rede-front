"use client"

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validateEmail } from "@/actions";
import {
    getWhatsAppAvailability,
    requestPasswordReset,
    requestPhonePasswordReset,
    resetPassword,
    resetPasswordWithPhone,
    type PhoneCodeSent,
    type WhatsAppAvailability,
} from "@/actions/authentication";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { Text } from "../ui/text";
import { NewPasswordFields, validateNewPassword } from "./NewPasswordFields";
import { TURNSTILE_SITE_KEY, TurnstileHandle, TurnstileWidget } from "./TurnstileWidget";
import { AuthMethodTabs, type AuthMethod } from "./AuthMethodTabs";
import { emptyPhone, isPhoneComplete, PhoneInput, toE164, type PhoneValue } from "@/components/ui/phone-input";
import { NotOnWhatsAppNotice, WhatsAppCodeForm } from "./WhatsAppCodeForm";

// Igual ao intervalo minimo entre pedidos no back-end.
const COOLDOWN_SECONDS = 60;

type Feedback = { ok: boolean; message: string };

const FeedbackText: React.FC<{ feedback: Feedback | null }> = ({ feedback }) =>
    feedback ? (
        <Text role={feedback.ok ? "status" : "alert"} className={`text-[14px] leading-5 text-center ${feedback.ok ? "text-rede-yellow" : "text-rede-red"}`}>
            {feedback.message}
        </Text>
    ) : null;

const BackToLogin: React.FC = () => (
    <div className='w-full flex justify-center mt-8 mb-2'>
        <Text className='text-[14px] leading-5 font-bold text-center flex items-center gap-2.5'>
            Lembrou-se da palavra-passe?
            <Link href="/login" className='text-[14px] leading-5 font-bold text-rede-yellow'>
                Fazer Login
            </Link>
        </Text>
    </div>
);

/** Passo 1: o email da conta, para onde segue o link. */
const RequestResetForm: React.FC<{ intro: string }> = ({ intro }) => {
    const [email, setEmail] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [turnstileToken, setTurnstileToken] = useState("");
    const turnstileRef = useRef<TurnstileHandle>(null);

    const needsTurnstile = Boolean(TURNSTILE_SITE_KEY);

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSending || cooldown > 0) return;

        const normalizedEmail = email.trim();
        if (!validateEmail(normalizedEmail)) {
            setFeedback({ ok: false, message: "Indique um email válido." });
            return;
        }

        setIsSending(true);
        setFeedback(null);

        const response = await requestPasswordReset(normalizedEmail, turnstileToken);

        // Cada token do captcha so vale uma vez.
        turnstileRef.current?.reset();
        setIsSending(false);

        if (response.error) {
            setFeedback({ ok: false, message: response.message || "Não foi possível enviar o pedido." });
            return;
        }

        setFeedback({ ok: true, message: response.message || "Se existir uma conta com este email, enviámos um link." });
        setCooldown(COOLDOWN_SECONDS);
    };

    const canSubmit = !isSending && cooldown === 0 && (!needsTurnstile || turnstileToken.length > 0);

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className='w-full flex flex-col gap-6'>
                <Text className='text-[14px] leading-5 text-center'>{intro}</Text>

                <div className='flex flex-col gap-2'>
                    <label className='text-[20px] leading-7' htmlFor='resetEmailField'>Email</label>
                    <Input variant={"secondary"} type='email' autoComplete='email' placeholder='seu@email.com' className='w-full' id='resetEmailField' value={email} onChange={(event) => setEmail(event.target.value)} />
                </div>

                <FeedbackText feedback={feedback} />

                {needsTurnstile && <TurnstileWidget ref={turnstileRef} onTokenChange={setTurnstileToken} />}

                <Button type='submit' containerClassName='w-full' className='text-rede-surface' disabled={!canSubmit}>
                    {isSending ? "A enviar..." : cooldown > 0 ? `Enviar novamente (${cooldown}s)` : "Enviar link"}
                </Button>
            </div>
            <BackToLogin />
        </form>
    );
};

/** Passo 2: a nova palavra-passe, a partir do link do email. */
const NewPasswordForm: React.FC<{ token: string }> = ({ token }) => {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [isDone, setIsDone] = useState(false);
    // O back recusou o link (expirado ou ja usado): so resta pedir um novo.
    const [rejectedMessage, setRejectedMessage] = useState("");

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSaving) return;

        const passwordError = validateNewPassword(password, confirmation);
        if (passwordError) {
            setFeedback({ ok: false, message: passwordError });
            return;
        }

        setIsSaving(true);
        setFeedback(null);

        const response = await resetPassword(token, password);

        setIsSaving(false);

        if (response.error === "RESET_TOKEN_INVALID") {
            setRejectedMessage(response.message || "Este link já não é válido.");
            return;
        }

        if (response.error) {
            setFeedback({ ok: false, message: response.message || "Não foi possível atualizar a palavra-passe." });
            return;
        }

        setIsDone(true);
    };

    if (rejectedMessage) {
        return <RequestResetForm intro={`${rejectedMessage} Indique o email da sua conta para receber um novo link.`} />;
    }

    if (isDone) {
        return (
            <div className='w-full flex flex-col gap-6'>
                <Text role="status" className='text-[14px] leading-5 text-center text-rede-yellow'>
                    Palavra-passe atualizada com sucesso. Já pode entrar com a nova palavra-passe.
                </Text>
                <Button type='button' containerClassName='w-full' className='text-rede-surface' onClick={() => router.push("/login")}>
                    Fazer Login
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className='w-full flex flex-col gap-6'>
                <Text className='text-[14px] leading-5 text-center'>
                    Escolha a nova palavra-passe da sua conta.
                </Text>

                <NewPasswordFields
                    password={password}
                    confirmation={confirmation}
                    onPasswordChange={setPassword}
                    onConfirmationChange={setConfirmation}
                />

                <FeedbackText feedback={feedback} />

                <Button type='submit' containerClassName='w-full' className='text-rede-surface' disabled={isSaving}>
                    {isSaving ? "A guardar..." : "Guardar palavra-passe"}
                </Button>
            </div>
        </form>
    );
};

/** Contacto do suporte: o primeiro email (mailto:) dos contactos do rodapé. */
const useSupportHref = () => {
    const { footer } = useSiteSettings();

    return footer.contactLinks.find((link) => link.isVisible && link.href.startsWith("mailto:"))?.href;
};

/**
 * Recuperar por WhatsApp: número, código e nova palavra-passe. Cada conta pode
 * concluir no máximo 3 recuperações (para sempre); depois disso, só pelo suporte.
 */
const WhatsAppResetFlow: React.FC<{ onUseEmail: () => void }> = ({ onUseEmail }) => {
    const router = useRouter();
    const supportHref = useSupportHref();
    const [phone, setPhone] = useState<PhoneValue>(emptyPhone);
    const [isSending, setIsSending] = useState(false);
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [limitMessage, setLimitMessage] = useState("");
    const [phoneSent, setPhoneSent] = useState<{ phone: string; sent: PhoneCodeSent } | null>(null);
    const [notOnWhatsAppPhone, setNotOnWhatsAppPhone] = useState<string | null>(null);
    const [isDone, setIsDone] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const turnstileRef = useRef<TurnstileHandle>(null);

    const needsTurnstile = Boolean(TURNSTILE_SITE_KEY);
    const canSubmit = !isSending && isPhoneComplete(phone) && (!needsTurnstile || turnstileToken.length > 0);

    const restart = () => {
        setPhoneSent(null);
        setNotOnWhatsAppPhone(null);
        setFeedback(null);
    };

    const handleNotOnWhatsApp = useCallback(() => {
        if (!phoneSent) return;

        setNotOnWhatsAppPhone(phoneSent.phone);
        setPhoneSent(null);
    }, [phoneSent]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canSubmit) return;

        setIsSending(true);
        setFeedback(null);

        const fullPhone = toE164(phone);
        const response = await requestPhonePasswordReset(fullPhone, turnstileToken);

        turnstileRef.current?.reset();
        setIsSending(false);

        if (response.error === "RESET_LIMIT_REACHED") {
            setLimitMessage(response.message || "Atingiu o limite de recuperações por WhatsApp. Contacte o suporte.");
            return;
        }

        if (response.error || !response.data) {
            setFeedback({ ok: false, message: response.message || "Não foi possível enviar o código." });
            return;
        }

        if (response.data.notOnWhatsApp) {
            setNotOnWhatsAppPhone(fullPhone);
            return;
        }

        setPhoneSent({ phone: fullPhone, sent: response.data });
    };

    const handleReset = async (input: { otpId: string; code: string; password: string }) => {
        const response = await resetPasswordWithPhone(input);

        if (response.error) return response.message || "Não foi possível atualizar a palavra-passe.";

        setIsDone(true);
    };

    if (limitMessage) {
        return (
            <div className='w-full flex flex-col gap-6'>
                <Text role="alert" className='text-[14px] leading-5 text-center text-rede-red'>{limitMessage}</Text>
                {supportHref && (
                    <a href={supportHref} className='text-center text-[14px] leading-5 font-bold text-rede-yellow'>
                        Contactar o suporte
                    </a>
                )}
                <BackToLogin />
            </div>
        );
    }

    if (isDone) {
        return (
            <div className='w-full flex flex-col gap-6'>
                <Text role="status" className='text-[14px] leading-5 text-center text-rede-yellow'>
                    Palavra-passe atualizada com sucesso. Já pode entrar com o seu número e a nova palavra-passe.
                </Text>
                <Button type='button' containerClassName='w-full' className='text-rede-surface' onClick={() => router.push("/login")}>
                    Fazer Login
                </Button>
            </div>
        );
    }

    if (notOnWhatsAppPhone) {
        return <NotOnWhatsAppNotice phone={notOnWhatsAppPhone} onUseEmail={onUseEmail} onTryAnotherNumber={restart} />;
    }

    if (phoneSent) {
        return (
            <>
                {phoneSent.sent.resetsLeft !== undefined && (
                    <Text className='mb-4 text-center text-[12px] leading-4 text-rede-white/60'>
                        {phoneSent.sent.resetsLeft > 1
                            ? `Esta conta ainda pode ser recuperada ${phoneSent.sent.resetsLeft} vezes por WhatsApp.`
                            : "Esta é a última recuperação por WhatsApp disponível para esta conta."}
                    </Text>
                )}
                <WhatsAppCodeForm
                    phone={phoneSent.phone}
                    sent={phoneSent.sent}
                    submitLabel="Guardar palavra-passe"
                    submittingLabel="A guardar..."
                    onSubmit={handleReset}
                    onNotOnWhatsApp={handleNotOnWhatsApp}
                    onChangeNumber={restart}
                />
            </>
        );
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className='w-full flex flex-col gap-6'>
                <Text className='text-[14px] leading-5 text-center'>
                    Indique o número de WhatsApp da sua conta. Enviamos um código para definir uma nova palavra-passe.
                </Text>

                <div className='flex flex-col gap-2'>
                    <label className='text-[20px] leading-7' htmlFor='resetPhoneField'>Número de WhatsApp</label>
                    <PhoneInput id='resetPhoneField' value={phone} onChange={setPhone} />
                </div>

                <FeedbackText feedback={feedback} />

                {needsTurnstile && <TurnstileWidget ref={turnstileRef} onTokenChange={setTurnstileToken} />}

                <Button type='submit' containerClassName='w-full' className='text-rede-surface' disabled={!canSubmit}>
                    {isSending ? "A enviar..." : "Enviar código"}
                </Button>
            </div>
            <BackToLogin />
        </form>
    );
};

/** Sem token: escolher email (link) ou WhatsApp (código), quando o WhatsApp está disponível. */
const RecoverAccess: React.FC = () => {
    const [method, setMethod] = useState<AuthMethod>("email");
    const [whatsApp, setWhatsApp] = useState<WhatsAppAvailability>({ enabled: false, limitReached: false });

    useEffect(() => {
        let isCurrent = true;

        void getWhatsAppAvailability("reset").then((availability) => {
            if (isCurrent) setWhatsApp(availability);
        });

        return () => {
            isCurrent = false;
        };
    }, []);

    return (
        <>
            {whatsApp.enabled && (
                <AuthMethodTabs
                    className='mb-6'
                    label="Recuperar com"
                    value={method}
                    onChange={setMethod}
                    whatsAppUnavailable={whatsApp.limitReached}
                    unavailableText="A recuperação por WhatsApp está indisponível de momento. Use o email."
                />
            )}

            {method === "whatsapp" ? (
                <WhatsAppResetFlow key="whatsapp" onUseEmail={() => setMethod("email")} />
            ) : (
                <RequestResetForm key="email" intro="Indique o email da sua conta. Enviamos um link para definir uma nova palavra-passe." />
            )}
        </>
    );
};

/**
 * Recuperar o acesso: sem token, pede o email (link) ou o número de WhatsApp
 * (código); com o token do link do email, define a nova palavra-passe.
 */
export const ResetPassword: React.FC<{ token: string }> = ({ token }) =>
    token ? <NewPasswordForm token={token} /> : <RecoverAccess />;
