"use client";

import type { ReactNode } from "react";

import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import { cn } from "@/lib/utils";

type AuthBackgroundProps = {
    /** "signup" serve o registo, o onboarding, confirmar conta e recuperar a palavra-passe. */
    variant: "login" | "signup";
    className?: string;
    children: ReactNode;
};

/**
 * Fundo das páginas de conta, gerido no painel (Personalizar > Login e registo).
 *
 * Todas as páginas de conta usam o mesmo molde: o cartão fica centrado no ecrã
 * e, quando não cabe (ecrãs baixos ou o formulário cresce), é a própria página
 * que rola. Sem contentor com scroll próprio, nunca aparece uma segunda barra
 * nem o topo do cartão fica cortado.
 */
export const AuthBackground = ({ variant, className, children }: AuthBackgroundProps) => {
    const { auth } = useSiteSettings();
    const imageUrl = variant === "login" ? auth.loginImageUrl : auth.signupImageUrl;

    return (
        <div
            className={cn("flex min-h-dvh w-full items-center justify-center bg-cover bg-center px-4 py-6", className)}
            style={{ backgroundImage: `url("${imageUrl}")` }}
        >
            {children}
        </div>
    );
};
