"use client"

import { useState } from "react";

import { Input } from "../ui/Input";
import { InputSelect } from "../ui/input-select";

/**
 * Indicativos mais prováveis: os países da REDE primeiro, depois diáspora e
 * vizinhos. Qualquer outro pode ser escrito directamente no campo ("+33").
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
    /** "+244"; enquanto o utilizador escreve pode ser texto livre ("Fra"). */
    dialCode: string;
    number: string;
};

export const emptyPhone: PhoneValue = { dialCode: "+244", number: "" };

/** Texto escrito no campo do indicativo: "351", "+351" ou "00351" valem como +351. */
const toDialCode = (input: string) => {
    if (dialCodeOptions.some((option) => option.value === input)) return input;

    const digits = input.trim().replace(/^00/, "").replace(/^\+/, "");

    return /^\d{1,4}$/.test(digits) ? `+${digits}` : input;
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

type PhoneInputProps = {
    id: string;
    value: PhoneValue;
    onChange: (value: PhoneValue) => void;
    disabled?: boolean;
};

export const PhoneInput: React.FC<PhoneInputProps> = ({ id, value, onChange, disabled }) => (
    <div className='grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2'>
        <InputSelect
            variant={"secondary"}
            options={dialCodeOptions}
            value={value.dialCode}
            onChange={(dialCode) => onChange({ ...value, dialCode: toDialCode(dialCode) })}
            selectedText='value'
            placeholder='+351'
            emptyMessage='Escreva o indicativo, ex.: +33'
            triggerClassName='min-w-0 px-4'
            popoverClassName='min-w-64 [&>ul]:max-h-[250px]'
            disabled={disabled}
        />
        <Input
            variant={"secondary"}
            type='tel'
            inputMode='tel'
            autoComplete='tel-national'
            placeholder='923 000 000'
            className='w-full'
            id={id}
            value={value.number}
            disabled={disabled}
            onChange={(event) => onChange({ ...value, number: event.target.value })}
        />
    </div>
);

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
