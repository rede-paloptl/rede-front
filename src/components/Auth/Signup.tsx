"use client"

import { customBlur } from '@/app/fonts';
import {
    confirmPhoneSignup,
    getWhatsAppAvailability,
    startPhoneSignup,
    type PhoneCodeSent,
    type SignupPayload,
    type WhatsAppAvailability,
} from '@/actions/authentication';
import { User } from '@/types/User';
import { Heading } from "../ui/heading"
import { Text } from '../ui/text';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ChevronRight, MailCheck } from 'lucide-react';
import { Input } from '../ui/Input';
import { useAuth } from '@/hooks/useAuth';
import type { GoogleSignInResult } from '@/lib/googleAuth';
import { ResendConfirmation } from './ResendConfirmation';
import { GoogleSignInButton } from './GoogleSignInButton';
import { POST_AUTH_REDIRECT } from './GuestOnly';
import { TURNSTILE_SITE_KEY, TurnstileHandle, TurnstileWidget } from './TurnstileWidget';
import { useSiteSettings } from '@/components/contexts/SiteSettingsContext';
import { findLinkHref } from '@/lib/siteSettings';
import { emptyPhone, isPhoneComplete, PhoneInput, toE164, type PhoneValue } from '@/components/ui/phone-input';
import { NotOnWhatsAppNotice, WhatsAppCodeForm } from './WhatsAppCodeForm';
import { AuthMethodTabs, type AuthMethod } from './AuthMethodTabs';

type SignupMethod = AuthMethod;

// Erros em que o WhatsApp nao serve agora: o site sugere o email.
const USE_EMAIL_ERRORS = new Set(["OTP_MONTHLY_LIMIT_REACHED", "WHATSAPP_UNAVAILABLE"]);

const normalizeUsernameBase = (value: string) => {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24);
};

const generateUsername = (user: User) => {
    const emailName = user.email.split("@")[0] ?? "";
    const base = normalizeUsernameBase(user.name || emailName || "utilizador");
    const suffix = Math.random().toString(36).slice(2, 8);

    return `${base || "utilizador"}-${suffix}`;
};

export const Signup: React.FC = () => {
    const { sigNup, signInUsingGoogle, updaInternalDataState } = useAuth();

    // if (loading) {
    //     return <div>Loading...</div>;
    // }

    // if (!isAuthenticated) {
    //     return <div>Não autenticado</div>;
    // }


    const { footer } = useSiteSettings();
    // Os mesmos PDFs do rodapé (Personalizar > Rodapé > Contactos).
    const termsHref = findLinkHref(footer.contactLinks, "terms", "/assets/termos-de-utilizacao.pdf");
    const privacyHref = findLinkHref(footer.contactLinks, "privacy", "/assets/politica-de-privacidade.pdf");
    const [message, setMessage] = useState("");
    const [showMessaage, setShowMessaage] = useState(false);
    const [requireConfirmation, setRequireConfirmation] = useState(false);
    // ID token do Google, enviado no signup para o backend o verificar.
    const [googleIdToken, setGoogleIdToken] = useState<string>();
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    // Email da conta criada que aguarda confirmacao: troca o formulario pelo ecra "verifique o seu email"
    const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);

    // Conta por email (com Google) ou por numero de WhatsApp.
    const [method, setMethod] = useState<SignupMethod>("email");
    const [whatsApp, setWhatsApp] = useState<WhatsAppAvailability>({ enabled: false, limitReached: false });
    const [phone, setPhone] = useState<PhoneValue>(emptyPhone);
    const [phoneSent, setPhoneSent] = useState<{ phone: string; sent: PhoneCodeSent } | null>(null);
    const [notOnWhatsAppPhone, setNotOnWhatsAppPhone] = useState<string | null>(null);

    useEffect(() => {
        let isCurrent = true;

        void getWhatsAppAvailability("signup").then((availability) => {
            if (isCurrent) setWhatsApp(availability);
        });

        return () => {
            isCurrent = false;
        };
    }, []);

    const [googleProfile, setGoogleProfile] = useState<{
        name: string;
        image: string;
        email: string;
    }>();

    // Captcha so no signup por email; no Google a prova e o ID token.
    const [turnstileToken, setTurnstileToken] = useState("");
    const turnstileRef = useRef<TurnstileHandle>(null);
    const needsTurnstile = Boolean(TURNSTILE_SITE_KEY) && !googleProfile;

    const [register, setRegister] = useState<User>({
        name: "",
        email: "",

        loginType: "normal",
        userType: "normal",

        profileData: {
            accountType: 'individual',
            artisticName: "",
            birthDate: "",
            city: "",
            commercialName: "",
            country: "",
            creationDate: "",
            isRegistered: false,
            otherService: "",
            professionalEmail: "",
            professionalPhone: "",
            services: [],
            coverImageUrl: "",
            imageUrl: "",
            username: ""
        }
    });
    // Nome com pelo menos 2 caracteres e email valido, como exige a API.
    const hasRequiredFields = register.name.trim().length >= 2 && (
        method === "whatsapp"
            ? isPhoneComplete(phone)
            : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(register.email.trim())
    );
    const canAdvance = hasRequiredFields && acceptedTerms && (!needsTurnstile || turnstileToken.length > 0);

    const showError = (text: string) => {
        setRequireConfirmation(false);
        setShowMessaage(true);
        setMessage(text);

        setTimeout(() => {
            setShowMessaage(false);
            setMessage("");
        }, 3000);
    }

    const switchMethod = (next: SignupMethod) => {
        setMethod(next);
        setShowMessaage(false);
        setMessage("");
        setPhoneSent(null);
        setNotOnWhatsAppPhone(null);
    };

    const handleNotOnWhatsApp = useCallback(() => {
        if (!phoneSent) return;

        setNotOnWhatsAppPhone(phoneSent.phone);
        setPhoneSent(null);
    }, [phoneSent]);

    /** Passo 1 por WhatsApp: envia o codigo. A conta so nasce quando o codigo esta certo. */
    const startWhatsAppSignup = async () => {
        const fullPhone = toE164(phone);
        const response = await startPhoneSignup({
            name: register.name.trim(),
            phone: fullPhone,
            turnstileToken: turnstileToken || undefined,
        });

        // O token do captcha ja foi gasto nesta tentativa.
        turnstileRef.current?.reset();

        if (response.error || !response.data) {
            showError(
                USE_EMAIL_ERRORS.has(response.error ?? "")
                    ? `${response.message} <br/>Pode criar a conta com o email.`
                    : response.message || "Não foi possível enviar o código."
            );
            if (response.error === "OTP_MONTHLY_LIMIT_REACHED") setWhatsApp((current) => ({ ...current, limitReached: true }));
            return;
        }

        if (response.data.notOnWhatsApp) {
            setNotOnWhatsAppPhone(fullPhone);
            return;
        }

        setPhoneSent({ phone: fullPhone, sent: response.data });
    };

    const handleConfirmWhatsApp = async (input: { otpId: string; code: string; password: string }) => {
        const response = await confirmPhoneSignup(input);

        if (!response.user || !response.token) {
            return response.message || "Não foi possível criar a conta.";
        }

        // Como no Google: com a sessao criada, o GuestOnly segue para o onboarding.
        try {
            window.sessionStorage.setItem(POST_AUTH_REDIRECT, "/onboarding");
        } catch {
            // sessionStorage indisponivel: o GuestOnly manda para o perfil.
        }

        updaInternalDataState({ profileData: response.user, token: response.token });
    };

    // So preenche nome e email com os dados do Google; o utilizador segue o fluxo normal.
    const handleGoogleSignup = ({ idToken, profile }: GoogleSignInResult) => {
        setMethod("email");
        setShowMessaage(false);
        setGoogleIdToken(idToken);
        setGoogleProfile(profile);
        setRegister((lastState) => ({
            ...lastState,
            name: profile.name || lastState.name,
            email: profile.email || lastState.email,
            loginType: "google",
            // Foto do Google como foto de perfil inicial; pode ser trocada depois.
            imageUrl: profile.image || lastState.imageUrl,
        }));
    }

    const handleCancelGoogle = () => {
        setGoogleIdToken(undefined);
        setGoogleProfile(undefined);
        setRegister((lastState) => ({
            ...lastState,
            email: "",
            loginType: "normal",
            imageUrl: undefined,
        }));
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canAdvance || isSubmitting) return;

        setShowMessaage(false);
        setIsSubmitting(true);

        if (method === "whatsapp") {
            try {
                await startWhatsAppSignup();
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        try {
            const signupData: SignupPayload = {
                ...register,
                profileData: {
                    ...register.profileData,
                    username: register.profileData.username?.trim() || generateUsername(register),
                },
                confirmationBaseUrl: window.location.origin,
                ...(register.loginType === "google" && googleIdToken ? { idToken: googleIdToken } : {}),
                ...(register.loginType === "normal" && turnstileToken ? { turnstileToken } : {}),
            };
            const responseData = await sigNup(signupData);
            if (responseData?.error) {
                // O token ja foi gasto nesta tentativa: pede um novo.
                turnstileRef.current?.reset();
                setRequireConfirmation(false);
                setShowMessaage(true);
                setMessage(responseData?.message || "Ocorreu um erro ao criar a conta.");

                setTimeout(() => {
                    setShowMessaage(false);
                    setMessage("");
                }, 3000);
                return;
            }

            if (responseData?.data) {
                const { user, requiresEmailConfirmation, devConfirmationToken } = responseData?.data;

                // Desenvolvimento local: sem email, segue logo para definir a
                // palavra-passe e dai para o onboarding.
                if (devConfirmationToken) {
                    window.location.assign(`/confirm-account?confirm=${encodeURIComponent(devConfirmationToken)}`);
                    return;
                }

                setRequireConfirmation(requiresEmailConfirmation);

                if (user.loginType === "google") {
                    // O Google ja confirmou o email: inicia sessao com o mesmo ID token
                    // e segue para o onboarding, como no fim da confirmacao por email.
                    // O GuestOnly faz o redirecionamento assim que a sessao existir.
                    try {
                        window.sessionStorage.setItem(POST_AUTH_REDIRECT, "/onboarding");
                    } catch {
                        // sessionStorage indisponivel: o GuestOnly manda para o perfil.
                    }

                    const loginResponse = googleIdToken ? await signInUsingGoogle({ idToken: googleIdToken }) : undefined;

                    if (loginResponse?.user && loginResponse?.token) return;

                    try {
                        window.sessionStorage.removeItem(POST_AUTH_REDIRECT);
                    } catch {
                        // ignorado
                    }

                    setShowMessaage(true);
                    setMessage("Conta criada com sucesso através do Google.<br/> Inicie sessão para continuar.");

                    setTimeout(() => {
                        setShowMessaage(false);
                        setMessage("");
                        window.location.assign("/login");
                    }, 3000);
                }

                if (user.loginType === "normal" && requiresEmailConfirmation) {
                    setPendingConfirmationEmail(user.email);
                }
            }
        } catch (err) {
            console.log(err);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (pendingConfirmationEmail) {
        return (
            <div className="w-md max-w-[calc(100vw-32px)] bg-rede-surface p-6">
                <div className="w-full h-auto flex flex-col items-center gap-4 text-center">
                    <div className="h-14 w-14 rounded-full bg-rede-yellow/10 text-rede-yellow flex items-center justify-center">
                        <MailCheck width={24} height={24} />
                    </div>
                    <Heading className={`text-rede-white ${customBlur.className} text-[48px] leading-14`}>Verifique o seu email</Heading>
                    <Text className="text-[14px] leading-5 font-medium">
                        Enviamos um link de confirmação para
                        <br/> <span className="text-rede-yellow font-bold break-all">{pendingConfirmationEmail}</span>.
                        <br/>Abra-o para definir a sua palavra-passe e ativar a conta.
                    </Text>
                    <Text className="text-[14px] leading-5 text-rede-white/70">
                        O link expira em 24 horas. Se não o encontrar, verifique a pasta de spam.
                    </Text>
                </div>

                <div className="w-full mt-8">
                    <ResendConfirmation email={pendingConfirmationEmail} startWithCooldown />
                </div>

                <div className='w-full flex justify-center mt-8 mb-2'>
                    <Text className='text-[14px] leading-5 font-bold text-center flex items-center gap-2.5'>
                        Já confirmou?
                        <Link href="/login" className='text-[14px] leading-5 font-bold text-rede-yellow'>
                            Fazer Login
                        </Link>
                    </Text>
                </div>
            </div>
        )
    }

    if (notOnWhatsAppPhone || phoneSent) {
        return (
            <div className="w-md max-w-[calc(100vw-32px)] bg-rede-surface p-6">
                <div className="w-full h-auto flex flex-col items-center gap-4 mb-6">
                    <Heading className={`text-rede-white ${customBlur.className} text-[48px] leading-14`}>Confirmar número</Heading>
                </div>

                {notOnWhatsAppPhone ? (
                    <NotOnWhatsAppNotice
                        phone={notOnWhatsAppPhone}
                        onUseEmail={() => switchMethod("email")}
                        onTryAnotherNumber={() => switchMethod("whatsapp")}
                    />
                ) : phoneSent && (
                    <WhatsAppCodeForm
                        phone={phoneSent.phone}
                        sent={phoneSent.sent}
                        submitLabel="Criar conta"
                        submittingLabel="A criar conta..."
                        onSubmit={handleConfirmWhatsApp}
                        onNotOnWhatsApp={handleNotOnWhatsApp}
                        onChangeNumber={() => switchMethod("whatsapp")}
                    />
                )}
            </div>
        );
    }

    return (
        <div className="w-md max-w-[calc(100vw-32px)] bg-rede-surface p-6">

            <div className="w-full h-auto flex flex-col items-center gap-4">
                <Heading className={`text-rede-white ${customBlur.className} text-[48px] leading-14`}>Criar conta</Heading>
                <Text className="text-[14px] leading-5 font-medium">Crie sua conta na REDE PALOP+TL</Text>
            </div>

            {whatsApp.enabled && (
                <AuthMethodTabs
                    className="mt-6"
                    label="Criar conta com"
                    value={method}
                    onChange={switchMethod}
                    whatsAppUnavailable={whatsApp.limitReached}
                    unavailableText="O registo por WhatsApp está indisponível de momento. Use o email."
                />
            )}

            <form className='w-full h-auto mt-6' onSubmit={handleSubmit}>
                <div className='w-full flex flex-col gap-6'>
                    {/* Uma conta e sempre Individual. Empresas, festivais e instituicoes
                        criam-se depois, em Perfis Associados. */}
                    <div className='flex flex-col gap-2'>
                        <label className='text-[20px] leading-7' htmlFor='nameField'>Nome</label>
                        <Input variant={"secondary"} placeholder='Seu nome' className='w-full' id='nameField' value={register.name} onChange={(event) => setRegister((lastState) => ({ ...lastState, name: event.target.value }))} />
                    </div>

                    {method === "whatsapp" ? (
                        <div className='flex flex-col gap-2'>
                            <label className='text-[20px] leading-7' htmlFor='phoneField'>Número de WhatsApp</label>
                            <PhoneInput id='phoneField' value={phone} onChange={setPhone} />
                            <Text className='text-[12px] leading-4 text-rede-white/60'>
                                Enviamos um código de confirmação por WhatsApp para este número.
                            </Text>
                        </div>
                    ) : (
                        <div className='flex flex-col gap-2'>
                            <label className='text-[20px] leading-7' htmlFor='emailField'>Email</label>
                            <Input variant={"secondary"} type='email' placeholder='seu@email.com' className='w-full' id='emailField' value={register.email} readOnly={register.loginType === "google"} onChange={(event) => setRegister((lastState) => ({ ...lastState, email: event.target.value }))} />
                        </div>
                    )}

                    {googleProfile && (
                        <div className='flex items-center gap-3 rounded-lg border border-rede-white/20 p-3'>
                            <div
                                className='h-10 w-10 rounded-full bg-cover bg-center bg-rede-white/10'
                                style={{ backgroundImage: googleProfile.image ? `url(${googleProfile.image})` : undefined }}
                            />
                            <div className='min-w-0 flex-1'>
                                <Text className='text-[15px] leading-5.5 font-bold truncate'>{googleProfile.name}</Text>
                                <Text className='text-[14px] leading-5 text-rede-white/70 truncate'>{googleProfile.email}</Text>
                            </div>
                            <button type='button' onClick={handleCancelGoogle} className='text-[13px] leading-5 font-bold text-rede-yellow shrink-0 cursor-pointer'>
                                Usar outro email
                            </button>
                        </div>
                    )}

                    {(showMessaage && message.length > 0) &&
                        <Text className={`text-[14px] leading-5 ${requireConfirmation ? "text-rede-yellow" : "text-rede-red"} text-center`} dangerouslySetInnerHTML={{ __html: message }} />
                    }


                    <div className='flex items-start gap-3 rounded-lg border border-rede-white/20 p-3 transition-colors hover:border-rede-white/40'>
                        <input
                            id='acceptedTermsField'
                            type='checkbox'
                            checked={acceptedTerms}
                            onChange={(event) => setAcceptedTerms(event.target.checked)}
                            aria-describedby='termsAgreementText'
                            className='mt-1 h-4 w-4 shrink-0 cursor-pointer accent-rede-yellow-500'
                        />
                        <Text id='termsAgreementText' as='div' className='text-[14px] leading-5 font-medium'>
                            <label htmlFor='acceptedTermsField' className='cursor-pointer'>Aceito</label>&nbsp;
                            <Link href={termsHref} target='_blank' className='text-rede-yellow'>Termos de utilização</Link>
                            &nbsp;e&nbsp;
                            <Link href={privacyHref} target='_blank' className='text-rede-yellow'>Política de privacidade</Link>
                        </Text>
                    </div>

                    {needsTurnstile &&
                        <TurnstileWidget ref={turnstileRef} onTokenChange={setTurnstileToken} />
                    }

                    <Button type='submit' containerClassName='w-full' className='text-rede-surface' icon={<ChevronRight width={14} height={14} />} iconPosition='right' disabled={!canAdvance || isSubmitting}>
                        {method === "whatsapp"
                            ? (isSubmitting ? "A enviar código..." : "Receber código")
                            : (isSubmitting ? "A criar conta..." : "Avançar")}
                    </Button>

                    {!googleProfile &&
                        <GoogleSignInButton text='signup_with' onSuccess={handleGoogleSignup} onError={showError} />
                    }
                </div>
                <div className='w-full flex justify-center mt-8 mb-2'>
                    <Text className='text-[14px] leading-5 font-bold text-center flex items-center gap-2.5'>
                        Já tem uma conta?
                        <Link href="/login" className='text-[14px] leading-5 font-bold text-rede-yellow'>
                            Fazer Login
                        </Link>
                    </Text>
                </div>
            </form>
        </div>
    )
}
