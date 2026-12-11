"use client"

import { customBlur } from '@/app/fonts';
import { Heading } from "./ui/heading"
import { Text } from './ui/text';
import { Input } from './ui/Input';
import { EyeOff } from 'lucide-react';
import { SubmitEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from './ui/button';
import { useAuth } from '@/hooks/useAuth';
import type { GoogleSignInResult } from '@/lib/googleAuth';
import { GoogleSignInButton } from './Auth/GoogleSignInButton';
import { TURNSTILE_SITE_KEY, TurnstileHandle, TurnstileWidget } from './Auth/TurnstileWidget';
import { SESSION_EXPIRED_MESSAGE } from '@/actions/constants';
import { getWhatsAppAvailability } from '@/actions/authentication';
import { AuthMethodTabs, type AuthMethod } from './Auth/AuthMethodTabs';
import { AuthBackground } from './Auth/AuthBackground';
import { emptyPhone, isPhoneComplete, PhoneInput, toE164, type PhoneValue } from '@/components/ui/phone-input';


export const Login: React.FC = () => {
    const [message, setMessage] = useState("");
    const { signInUsingEmailAndPassword, signInUsingGoogle } = useAuth();
    const [isError, setIsError] = useState(false);
    const [showMessaage, setShowMessaage] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    const [email, setEmail] = useState<string>("");
    // Contas por email ou por numero de WhatsApp: o seletor so aparece com o WhatsApp ligado.
    const [method, setMethod] = useState<AuthMethod>("email");
    const [phone, setPhone] = useState<PhoneValue>(emptyPhone);
    const [isWhatsAppEnabled, setIsWhatsAppEnabled] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        // O limite mensal so trava o envio de codigos; entrar com o numero funciona sempre.
        void getWhatsAppAvailability("login").then(({ enabled }) => {
            if (isCurrent) setIsWhatsAppEnabled(enabled);
        });

        return () => {
            isCurrent = false;
        };
    }, []);

    const identifier = method === "whatsapp" ? toE164(phone) : email.trim();
    const hasIdentifier = method === "whatsapp" ? isPhoneComplete(phone) : email.trim().length > 0;
    const [password, setPassword] = useState<string>("");
    const [sessionNotice, setSessionNotice] = useState("");
    const [turnstileToken, setTurnstileToken] = useState("");
    const turnstileRef = useRef<TurnstileHandle>(null);


    /**
     * Se chegamos aqui por a sessao ter expirado, explicamos porque e que o
     * utilizador foi posto fora. So depois de montar: sessionStorage nao existe
     * no servidor. O aviso e consumido uma unica vez.
     */
    useEffect(() => {
        try {
            const expiredMessage = window.sessionStorage.getItem(SESSION_EXPIRED_MESSAGE);

            if (!expiredMessage) return;

            window.sessionStorage.removeItem(SESSION_EXPIRED_MESSAGE);

            // eslint-disable-next-line react-hooks/set-state-in-effect -- valor so legivel no browser, depois da hidratacao.
            setSessionNotice(expiredMessage);
        } catch {
            // sessionStorage indisponivel: o login funciona na mesma, sem o aviso.
        }
    }, []);


    const handleSigin = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSessionNotice("");

        if (!hasIdentifier || password.length === 0) {
            setIsError(true);
            setShowMessaage(true);
            setMessage(method === "whatsapp" && password.length > 0 ? "Indique o número de WhatsApp com o indicativo do país." : "Preencha todos os campos.");

            setTimeout(() => {
                setShowMessaage(false);
                setMessage("");
            }, 3000);
            return;
        }

        if (password.length < 8) {
            setIsError(true);
            setShowMessaage(true);
            setMessage("A palavra-passe deve ter min de 8 caracteres.");

            setTimeout(() => {
                setShowMessaage(false);
                setMessage("");
            }, 3000);
            return;
        }

        if (TURNSTILE_SITE_KEY && !turnstileToken) {
            setIsError(true);
            setShowMessaage(true);
            setMessage("Confirme que não é um robô.");

            setTimeout(() => {
                setShowMessaage(false);
                setMessage("");
            }, 3000);
            return;
        }

        try {
            const responseData = await signInUsingEmailAndPassword(identifier, password, turnstileToken);

            if (responseData?.error) {
                // O token ja foi gasto nesta tentativa: pede um novo.
                turnstileRef.current?.reset();
                setIsError(true);
                setShowMessaage(true);
                setMessage(responseData?.message || "Ocorreu um erro ao criar a conta.");

                setTimeout(() => {
                    setShowMessaage(false);
                    setMessage("");
                }, 3000);
                return;
            }

            // Quem encaminha e o GuestOnly da pagina (para o perfil), assim que a
            // sessao existe. Um redirect proprio aqui disparava 3s depois e
            // levava o utilizador para a home.
            if (responseData?.user) {
                setIsError(false);
                setShowMessaage(true);
                setMessage("Sessão iniciada com sucesso! A redirecionar...");
            }

        } catch {
            turnstileRef.current?.reset();
            setIsError(true);
            setShowMessaage(true);
            setMessage("Não foi possível iniciar sessão. Tente novamente.");

            setTimeout(() => {
                setShowMessaage(false);
                setMessage("");
            }, 3000);
        }
    }

    const handleGoogleError = (text: string) => {
        setIsError(true);
        setShowMessaage(true);
        setMessage(text);

        setTimeout(() => {
            setShowMessaage(false);
            setMessage("");
        }, 3000);
    }

    const handleGoogleLogin = async ({ idToken }: GoogleSignInResult) => {
        setSessionNotice("");
        setShowMessaage(false);
        setGoogleLoading(true);

        try {
            const responseData = await signInUsingGoogle({ idToken });

            if (responseData?.error) {
                setIsError(true);
                setShowMessaage(true);
                setMessage(responseData?.message || "Não foi possível iniciar sessão com o Google.");

                setTimeout(() => {
                    setShowMessaage(false);
                    setMessage("");
                }, 3000);
                return;
            }

            if (responseData?.user) {
                setIsError(false);
                setShowMessaage(true);
                setMessage("Sessão iniciada com sucesso! A redirecionar...");
            }
        } catch (err) {
            setIsError(true);
            setShowMessaage(true);
            setMessage(err instanceof Error ? err.message : "Não foi possível iniciar sessão com o Google.");

            setTimeout(() => {
                setShowMessaage(false);
                setMessage("");
            }, 3000);
        } finally {
            setGoogleLoading(false);
        }
    }

    return (
        <AuthBackground variant="login">
            <div className="w-md max-w-[calc(100vw-32px)] bg-rede-surface p-6">
                <div className="w-full h-auto flex flex-col items-center gap-6">
                    <Heading className={`text-rede-white ${customBlur.className} text-[48px] leading-14`}>Login</Heading>
                    <Text className="text-[14px] leading-5 font-medium">Acesse sua conta na REDE PALOP+TL</Text>
                </div>

                <div className='w-full h-auto'>
                    {isWhatsAppEnabled && (
                        <AuthMethodTabs
                            className="mt-6"
                            label="Entrar com"
                            value={method}
                            onChange={setMethod}
                            unavailableText=""
                        />
                    )}

                    <form onSubmit={handleSigin} className='mt-6'>
                        <div className='w-full flex flex-col gap-6'>
                            {method === "whatsapp" ? (
                                <div className='flex flex-col gap-2'>
                                    <label className='text-[20px] leading-7' htmlFor='phoneField'>Número de WhatsApp</label>
                                    <PhoneInput id='phoneField' value={phone} onChange={setPhone} />
                                </div>
                            ) : (
                                <div className='flex flex-col gap-2'>
                                    <label className='text-[20px] leading-7' htmlFor='emailField'>Email</label>
                                    <Input value={email} type='email' autoComplete='username' variant={"secondary"} placeholder='seu@email.com' className='w-full' id='emailField' onChange={({ target }) => setEmail(target.value)} />
                                </div>
                            )}

                            <div className='flex flex-col gap-2'>
                                <label className='text-[20px] leading-7' htmlFor='passField'>Password</label>
                                <Input value={password} minLength={8} variant={"secondary"} type={showPassword ? 'text' : 'password'} placeholder='******' className='w-full' icon={<EyeOff width={12} height={12} />} iconPosition='right' onIconClick={() => setShowPassword((lastState) => (!lastState))} id='passField' onChange={({ target }) => setPassword(target.value)} />
                            </div>
                        </div>

                        <Link href="/reset-password" className='flex justify-end mt-4.5'>
                            <Text className='text-[14px] leading-5 font-bold'>Esqueci a senha</Text>
                        </Link>

                        {sessionNotice.length > 0 &&
                            <Text className="text-[14px] leading-5 text-rede-yellow text-center mt-4">{sessionNotice}</Text>
                        }

                        {(showMessaage && message.length > 0) &&
                            <Text className={`text-[14px] leading-5 ${isError ? "text-rede-red" : "text-rede-yellow"} text-center`} dangerouslySetInnerHTML={{ __html: message }} />
                        }


                        {TURNSTILE_SITE_KEY &&
                            <div className='w-full mt-6'>
                                <TurnstileWidget ref={turnstileRef} onTokenChange={setTurnstileToken} />
                            </div>
                        }

                        <div className='w-full mt-8 mb-8'>
                            <Button type='submit' containerClassName='w-full'>
                                Entrar
                            </Button>
                        </div>
                    </form>

                    <Text className='font-medium leading-7 text-center mt-6 mb-6'>Ou</Text>

                    <div className='w-full h-auto flex flex-col gap-6'>
                        <GoogleSignInButton text='signin_with' label={googleLoading ? "A ligar ao Google..." : "Continue com Google"} disabled={googleLoading} onSuccess={handleGoogleLogin} onError={handleGoogleError} />
                    </div>

                    <div className='w-full flex justify-center mt-6 mb-6'>
                        <Text className='text-[14px] leading-5 font-bold text-center flex items-center gap-2.5'>
                            Ainda não tem conta
                            <Link href="/signup" className='text-[14px] leading-5 font-bold text-rede-yellow'>
                                Criar conta
                            </Link>
                        </Text>
                    </div>

                </div>
            </div>
        </AuthBackground>
    )
}

