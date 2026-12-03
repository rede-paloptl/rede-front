"use client"

import { Mail, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Text } from "../ui/text";

export type AuthMethod = "email" | "whatsapp";

type AuthMethodTabsProps = {
    label: string;
    value: AuthMethod;
    onChange: (value: AuthMethod) => void;
    /** Limite mensal de codigos atingido: o WhatsApp fica indisponivel. */
    whatsAppUnavailable?: boolean;
    unavailableText: string;
    className?: string;
};

/** Escolha entre email e WhatsApp, no registo e na recuperacao da conta. */
export const AuthMethodTabs: React.FC<AuthMethodTabsProps> = ({
    label,
    value,
    onChange,
    whatsAppUnavailable,
    unavailableText,
    className,
}) => (
    <div className={className}>
        <div role="tablist" aria-label={label} className='grid grid-cols-2 gap-1 rounded-full border border-rede-white/20 p-1'>
            {([
                { value: "email", label: "Email", icon: <Mail aria-hidden="true" className='h-4 w-4' /> },
                { value: "whatsapp", label: "WhatsApp", icon: <MessageCircle aria-hidden="true" className='h-4 w-4' /> },
            ] as const).map((option) => (
                <button
                    key={option.value}
                    type='button'
                    role="tab"
                    aria-selected={value === option.value}
                    disabled={option.value === "whatsapp" && whatsAppUnavailable}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        'flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[14px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                        value === option.value ? 'bg-rede-yellow text-rede-surface' : 'text-rede-white hover:bg-white/5',
                    )}
                >
                    {option.icon}
                    {option.label}
                </button>
            ))}
        </div>
        {whatsAppUnavailable && (
            <Text className='mt-2 text-center text-[12px] leading-4 text-rede-white/60'>{unavailableText}</Text>
        )}
    </div>
);
