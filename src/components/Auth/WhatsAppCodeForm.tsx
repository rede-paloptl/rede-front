"use client"

import { FormEvent, useEffect, useState } from "react";
import { getPhoneCodeStatus, resendPhoneCode, type PhoneCodeSent } from "@/actions/authentication";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { Text } from "../ui/text";
import { NewPasswordFields, validateNewPassword } from "./NewPasswordFields";
import { maskPhone } from "@/components/ui/phone-input";

/** Quanto tempo esperamos pela Meta para saber se o numero tem WhatsApp. */
const STATUS_POLL_MS = 2000;
const STATUS_POLL_LIMIT = 15;

type WhatsAppCodeFormProps = {
    phone: string;
    sent: PhoneCodeSent;
    submitLabel: string;
    submittingLabel: string;
    /** Devolve a mensagem de erro, ou nada quando correu bem. */
    onSubmit: (input: { otpId: string; code: string; password: string }) => Promise<string | void>;
    /** A Meta disse que o numero nao tem WhatsApp. */
    onNotOnWhatsApp: () => void;
    onChangeNumber: () => void;
};

/**
 * Passo do codigo enviado por WhatsApp: codigo de 6 digitos e a palavra-passe
 * da conta. Enquanto espera, pergunta a API se a mensagem foi entregue: um
 * "falhou" significa que o numero nao tem WhatsApp.
 */
export const WhatsAppCodeForm: React.FC<WhatsAppCodeFormProps> = ({
    phone,
    sent: initialSent,
    submitLabel,
    submittingLabel,
    onSubmit,
    onNotOnWhatsApp,
    onChangeNumber,
}) => {
    const [sent, setSent] = useState(initialSent);
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [message, setMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [cooldown, setCooldown] = useState(initialSent.resendInSeconds);

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    // Ja falhou no envio (simulado ou recusa imediata da Meta).
    useEffect(() => {
        if (sent.notOnWhatsApp) onNotOnWhatsApp();
    }, [sent.notOnWhatsApp, onNotOnWhatsApp]);

    // Espera pelo estado vindo do webhook: entregue, lido ou falhou.
    useEffect(() => {
        if (sent.status !== "sent") return;

        let attempts = 0;
        let isCurrent = true;

        const timer = setInterval(async () => {
            attempts += 1;
            const status = await getPhoneCodeStatus(sent.otpId);

            if (!isCurrent) return;

            if (status?.notOnWhatsApp) {
                clearInterval(timer);
                onNotOnWhatsApp();
                return;
            }

            if (status?.status === "failed") {
                setMessage("Não foi possível entregar o código neste número. Reenvie o código ou use outro número.");
            }

            if ((status && status.status !== "sent") || attempts >= STATUS_POLL_LIMIT) {
                clearInterval(timer);
            }
        }, STATUS_POLL_MS);

        return () => {
            isCurrent = false;
            clearInterval(timer);
        };
    }, [sent.otpId, sent.status, onNotOnWhatsApp]);

    const handleResend = async () => {
        if (isResending || cooldown > 0) return;

        setIsResending(true);
        setMessage("");

        const response = await resendPhoneCode(sent.otpId);

        setIsResending(false);

        if (response.error || !response.data) {
            setMessage(response.message || "Não foi possível reenviar o código.");
            return;
        }

        setSent(response.data);
        setCooldown(response.data.resendInSeconds);
        setCode("");
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSaving) return;

        if (!/^\d{6}$/.test(code.trim())) {
            setMessage("Indique o código de 6 dígitos que recebeu no WhatsApp.");
            return;
        }

        const passwordError = validateNewPassword(password, confirmation);
        if (passwordError) {
            setMessage(passwordError);
            return;
        }

        setMessage("");
        setIsSaving(true);

        const error = await onSubmit({ otpId: sent.otpId, code: code.trim(), password });

        if (error) {
            setMessage(error);
            setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className='w-full flex flex-col gap-6'>
                <Text className='text-[14px] leading-5 text-center'>
                    Enviámos um código por WhatsApp para
                    <br /><span className='font-bold text-rede-yellow'>{maskPhone(phone)}</span>.
                    <br />O código expira em {Math.round(sent.expiresInSeconds / 60)} minutos.
                </Text>

                <div className='flex flex-col gap-2'>
                    <label className='text-[20px] leading-7' htmlFor='otpCodeField'>Código</label>
                    <Input
                        variant={"secondary"}
                        id='otpCodeField'
                        inputMode='numeric'
                        autoComplete='one-time-code'
                        maxLength={6}
                        placeholder='000000'
                        className='w-full tracking-[0.4em]'
                        value={code}
                        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                </div>

                <NewPasswordFields
                    password={password}
                    confirmation={confirmation}
                    onPasswordChange={setPassword}
                    onConfirmationChange={setConfirmation}
                />

                {message && (
                    <Text role="alert" className='text-[14px] leading-5 text-center text-rede-red'>{message}</Text>
                )}

                <Button type='submit' containerClassName='w-full' className='text-rede-surface' disabled={isSaving}>
                    {isSaving ? submittingLabel : submitLabel}
                </Button>

                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <button
                        type='button'
                        onClick={handleResend}
                        disabled={isResending || cooldown > 0}
                        className='text-[14px] leading-5 font-bold text-rede-yellow disabled:text-rede-white/40 disabled:cursor-not-allowed cursor-pointer'
                    >
                        {isResending ? "A reenviar..." : cooldown > 0 ? `Reenviar código (${cooldown}s)` : "Reenviar código"}
                    </button>
                    <button
                        type='button'
                        onClick={onChangeNumber}
                        className='text-[14px] leading-5 font-bold text-rede-white/70 hover:text-rede-white cursor-pointer'
                    >
                        Usar outro número
                    </button>
                </div>
            </div>
        </form>
    );
};

type NotOnWhatsAppNoticeProps = {
    phone: string;
    onUseEmail: () => void;
    onTryAnotherNumber: () => void;
};

/** O numero nao tem WhatsApp: email, ou criar a conta WhatsApp e tentar de novo. */
export const NotOnWhatsAppNotice: React.FC<NotOnWhatsAppNoticeProps> = ({ phone, onUseEmail, onTryAnotherNumber }) => (
    <div className='w-full flex flex-col gap-5'>
        <Text role="alert" className='text-[14px] leading-5 text-center text-rede-red'>
            O número <span className='font-bold'>{maskPhone(phone)}</span> não tem WhatsApp.
        </Text>
        <Text className='text-[14px] leading-5 text-center'>
            Crie a conta com o seu email ou instale o WhatsApp neste número e tente novamente.
        </Text>
        <Button type='button' containerClassName='w-full' className='text-rede-surface' onClick={onUseEmail}>
            Usar email
        </Button>
        <Button type='button' variant='secondary' containerClassName='w-full' onClick={onTryAnotherNumber}>
            Tentar outro número
        </Button>
    </div>
);
