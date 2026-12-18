"use client"

import { useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { selectTriggerVariants } from "./input-select";
import { Select } from "./select";

/**
 * Indicativos mais prováveis: os países da REDE primeiro, depois diáspora e
 * vizinhos. Qualquer outro pode ser escrito na pesquisa da lista ("+30").
 */
export const dialCodeOptions = [
    { value: "+244", label: "Angola (+244)" },
    { value: "+238", label: "Cabo Verde (+238)" },
    { value: "+245", label: "Guiné-Bissau (+245)" },
    { value: "+258", label: "Moçambique (+258)" },
    { value: "+239", label: "São Tomé e Príncipe (+239)" },
    { value: "+670", label: "Timor-Leste (+670)" },
    { value: "+351", label: "Portugal (+351)" },
    { value: "+55", label: "Brasil (+55)" },
    { value: "+240", label: "Guiné Equatorial (+240)" },
    { value: "+853", label: "Macau (+853)" },
    { value: "+27", label: "África do Sul (+27)" },
    { value: "+49", label: "Alemanha (+49)" },
    { value: "+966", label: "Arábia Saudita (+966)" },
    { value: "+54", label: "Argentina (+54)" },
    { value: "+61", label: "Austrália (+61)" },
    { value: "+32", label: "Bélgica (+32)" },
    { value: "+237", label: "Camarões (+237)" },
    { value: "+1", label: "Canadá / Estados Unidos (+1)" },
    { value: "+974", label: "Catar (+974)" },
    { value: "+56", label: "Chile (+56)" },
    { value: "+86", label: "China (+86)" },
    { value: "+57", label: "Colômbia (+57)" },
    { value: "+242", label: "Congo (+242)" },
    { value: "+243", label: "Congo, Rep. Democrática (+243)" },
    { value: "+53", label: "Cuba (+53)" },
    { value: "+20", label: "Egipto (+20)" },
    { value: "+971", label: "Emirados Árabes Unidos (+971)" },
    { value: "+34", label: "Espanha (+34)" },
    { value: "+33", label: "França (+33)" },
    { value: "+241", label: "Gabão (+241)" },
    { value: "+233", label: "Gana (+233)" },
    { value: "+224", label: "Guiné (+224)" },
    { value: "+91", label: "Índia (+91)" },
    { value: "+62", label: "Indonésia (+62)" },
    { value: "+353", label: "Irlanda (+353)" },
    { value: "+39", label: "Itália (+39)" },
    { value: "+81", label: "Japão (+81)" },
    { value: "+352", label: "Luxemburgo (+352)" },
    { value: "+265", label: "Malawi (+265)" },
    { value: "+212", label: "Marrocos (+212)" },
    { value: "+52", label: "México (+52)" },
    { value: "+264", label: "Namíbia (+264)" },
    { value: "+234", label: "Nigéria (+234)" },
    { value: "+31", label: "Países Baixos (+31)" },
    { value: "+44", label: "Reino Unido (+44)" },
    { value: "+7", label: "Rússia (+7)" },
    { value: "+221", label: "Senegal (+221)" },
    { value: "+41", label: "Suíça (+41)" },
    { value: "+255", label: "Tanzânia (+255)" },
    { value: "+598", label: "Uruguai (+598)" },
    { value: "+58", label: "Venezuela (+58)" },
    { value: "+260", label: "Zâmbia (+260)" },
    { value: "+263", label: "Zimbabué (+263)" },
];

export type PhoneValue = {
    /** "+244"; vazio num telefone antigo gravado sem indicativo. */
    dialCode: string;
    number: string;
};

/** Sem indicativo escolhido: a pessoa tem de o escolher (aparece "+XXX"). */
export const emptyPhone: PhoneValue = { dialCode: "", number: "" };

/** Indicativo fora da lista: "30", "+30" ou "0030" valem como +30. */
const createDialCodeOption = (query: string) => {
    const digits = query.trim().replace(/^00/, "").replace(/^[+]/, "");
    if (!/^[1-9][0-9]{0,3}$/.test(digits)) return null;

    const value = `+${digits}`;
    return dialCodeOptions.find((option) => option.value === value) ?? { value, label: `Usar ${value}` };
};

/**
 * Número completo no formato da API (E.164), ex.: +244923000000. Um número colado
 * já com indicativo ("+244 923..." ou "00244 923...") vale por si, sem repetir o escolhido.
 */
export const toE164 = ({ dialCode, number }: PhoneValue) => {
    const typed = number.trim();
    const digits = typed.replace(/\D/g, "");

    if (typed.startsWith("+")) return `+${digits}`;
    if (digits.startsWith("00")) return `+${digits.slice(2)}`;

    return `${dialCode}${digits.replace(/^0+/, "")}`;
};

export const isPhoneComplete = (value: PhoneValue) =>
    /^\+\d{1,4}$/.test(value.dialCode) && /^\+[1-9]\d{7,14}$/.test(toE164(value));

/** "+244 9••• 222": para mostrar para onde foi o código. */
export const maskPhone = (phone: string) => `${phone.slice(0, 5)}•••${phone.slice(-3)}`;

const isDialCode = (value: string) => /^\+\d{1,4}$/.test(value);

/** Telefone gravado como texto ("+258 84 123 4567") separado em indicativo e número. */
const fromStoredPhone = (stored: string): PhoneValue => {
    const phone = stored.trim().replace(/^00/, "+");

    if (!phone) return emptyPhone;

    // O indicativo mais comprido que servir: "+244" antes de "+2".
    const known = dialCodeOptions
        .map((option) => option.value)
        .filter((code) => phone.startsWith(code))
        .sort((a, b) => b.length - a.length)[0];
    const dialCode = known ?? /^\+\d{1,4}(?=\s)/.exec(phone)?.[0] ?? "";

    // Registo antigo sem indicativo: fica como está até a pessoa escolher um.
    return { dialCode, number: phone.slice(dialCode.length).trim() };
};

const toStoredPhone = ({ dialCode, number }: PhoneValue) => {
    const typed = number.trim();

    if (!typed) return "";

    return typed.startsWith("+") || !isDialCode(dialCode) ? typed : `${dialCode} ${typed}`;
};

/**
 * Telefone gravado (texto) com indicativo: vazio conta como válido, para os
 * campos opcionais; um número sem indicativo não.
 */
export const isStoredPhoneValid = (stored: string) => {
    const phone = stored.trim();

    return !phone || /^\+\d{1,4}\s*\d/.test(phone);
};

/** Telefone gravado preenchido e com indicativo (campos obrigatórios). */
export const isStoredPhoneComplete = (stored: string) => Boolean(stored.trim()) && isStoredPhoneValid(stored);

export const MISSING_DIAL_CODE_MESSAGE = "Escolha o indicativo do país.";

type PhoneInputProps = {
    id: string;
    value: PhoneValue;
    onChange: (value: PhoneValue) => void;
    disabled?: boolean;
};

/**
 * Telefone em dois campos lado a lado: o indicativo (lista pesquisável, por
 * escolher: "+XXX") e o número. Sem indicativo, o telefone não fica completo.
 */
export const PhoneInput: React.FC<PhoneInputProps> = ({ id, value, onChange, disabled }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    // Um número escrito já com indicativo vale por si (ver toE164).
    const hasOwnDialCode = value.number.trim().startsWith("+");
    const isMissingDialCode = !isDialCode(value.dialCode) && !hasOwnDialCode && value.number.trim().length > 0;

    const handleNumberChange = (number: string) => {
        // Número colado com indicativo: se for conhecido, passa para o prefixo.
        const pasted = /^([+]|00)/.test(number.trim()) ? fromStoredPhone(number) : null;

        onChange(pasted?.dialCode ? pasted : { ...value, number });
    };

    return (
        <div className='flex w-full flex-col gap-1.5'>
            <div className='flex w-full items-start gap-2'>
                <Select
                    id={`${id}DialCode`}
                    variant={isMissingDialCode ? "danger" : "secondary"}
                    className='w-[132px] shrink-0'
                    triggerClassName='px-4'
                    popoverClassName='min-w-[280px]'
                    options={dialCodeOptions}
                    value={value.dialCode}
                    placeholder='+XXX'
                    renderValue={(dialCode) => <span className='tabular-nums'>{dialCode}</span>}
                    ariaLabel={value.dialCode ? `Indicativo do país: ${value.dialCode}` : "Escolher indicativo do país"}
                    onChange={(dialCode) => {
                        onChange({ ...value, dialCode });
                        inputRef.current?.focus();
                    }}
                    createOption={createDialCodeOption}
                    searchPlaceholder='Pesquisar país ou indicativo'
                    emptyMessage='Escreva o indicativo, ex.: +30'
                    disabled={disabled || hasOwnDialCode}
                />
                <input
                    ref={inputRef}
                    type='tel'
                    inputMode='tel'
                    autoComplete='tel-national'
                    placeholder='923 000 000'
                    id={id}
                    aria-invalid={isMissingDialCode || undefined}
                    aria-describedby={isMissingDialCode ? `${id}DialCodeError` : undefined}
                    value={value.number}
                    disabled={disabled}
                    onChange={(event) => handleNumberChange(event.target.value)}
                    className={cn(
                        selectTriggerVariants(),
                        "min-w-0 flex-1 px-4 focus:border-white disabled:cursor-not-allowed",
                    )}
                />
            </div>
            {isMissingDialCode && (
                <p id={`${id}DialCodeError`} role='alert' className='text-[12px] leading-4 text-rede-red'>
                    {MISSING_DIAL_CODE_MESSAGE}
                </p>
            )}
        </div>
    );
};

type PhoneFieldProps = {
    id: string;
    /** Telefone como fica gravado no perfil. */
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
};

/** O mesmo campo de telefone para dados gravados como um único texto. */
export const PhoneField: React.FC<PhoneFieldProps> = ({ id, value, onChange, disabled }) => {
    const [phone, setPhone] = useState(() => fromStoredPhone(value));

    // O valor mudou por fora (outro perfil, dados recarregados).
    const [syncedValue, setSyncedValue] = useState(value);
    if (value !== syncedValue) {
        setSyncedValue(value);
        if (value !== toStoredPhone(phone)) setPhone(fromStoredPhone(value));
    }

    return (
        <PhoneInput
            id={id}
            value={phone}
            disabled={disabled}
            onChange={(next) => {
                setPhone(next);
                onChange(toStoredPhone(next));
            }}
        />
    );
};
