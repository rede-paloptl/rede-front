"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Plus, RefreshCcw } from "lucide-react";

import { getAssociatedProfiles, type AssociatedProfile } from "@/actions/users";
import { companyTypeOptions } from "@/components/Auth/data";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { LoggedUser } from "@/types/User";

import CustomImage from "./CustomImage";

const avatarOf = (profile: LoggedUser) => profile.profileData?.imageUrl || profile.imageUrl || "";

const typeLabelOf = (profile: LoggedUser) =>
  profile.ownerId
    ? companyTypeOptions.find((option) => option.value === profile.profileData?.companyType)?.label ?? "Empresa"
    : "Perfil pessoal";

type ProfileSwitcherProps = {
  /** Os perfis so sao pedidos a API quando o menu esta aberto. */
  isOpen: boolean;
  /** Chamado depois de trocar de perfil (o menu fecha-se). */
  onSwitched: () => void;
};

/**
 * Trocador de perfis no menu do avatar, a maneira do Facebook: um cartao com o
 * perfil activo e um botao de trocar; "Ver todos os perfis" abre a lista da
 * conta e dos perfis associados. Com um so perfil associado, o botao alterna
 * directamente entre os dois.
 */
export const ProfileSwitcher: React.FC<ProfileSwitcherProps> = ({ isOpen, onSwitched }) => {
  const { user, activeProfile, switchProfile } = useAuth();
  const { placeholders } = useSiteSettings();

  const [profiles, setProfiles] = useState<AssociatedProfile[] | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);

  // Contas Empresa anteriores aos perfis associados nao os podem ter.
  const canHaveProfiles = user?.profileData?.accountType !== "company";
  const shouldLoad = isOpen && canHaveProfiles && profiles === null;

  useEffect(() => {
    if (!shouldLoad) return;

    let isCurrent = true;

    // Sem a lista (erro de rede, sessao a expirar), o cartao mostra-se na mesma.
    void getAssociatedProfiles().then((response) => {
      if (isCurrent) setProfiles(response.data?.profiles ?? []);
    });

    return () => {
      isCurrent = false;
    };
  }, [shouldLoad]);

  if (!user) return null;

  const account = user as LoggedUser;
  const current: LoggedUser = activeProfile ?? account;
  const allProfiles: LoggedUser[] = [account, ...(profiles ?? [])];
  const otherProfiles = allProfiles.filter((profile) => profile.id !== current.id);

  const handleSwitch = (profile: LoggedUser) => {
    switchProfile(profile.ownerId ? profile : null);
    setIsListOpen(false);
    onSwitched();
  };

  // Como no Facebook: com um so perfil para onde ir, o botao troca logo.
  const handleQuickSwitch = () => {
    if (otherProfiles.length === 1) {
      handleSwitch(otherProfiles[0]);
    } else {
      setIsListOpen((open) => !open);
    }
  };

  return (
    <div className="m-2 rounded-xl border border-white/10 bg-white/[0.04] shadow-lg">
      <div className="flex items-center gap-3 p-3">
        <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow">
          <CustomImage
            src={avatarOf(current)}
            fallbackSrc={placeholders.avatarUrl}
            alt={`Fotografia de perfil de ${current.name}`}
            height={40}
            width={40}
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-rede-white">{current.name}</span>
            <span className="block truncate text-xs text-rede-gray">{typeLabelOf(current)}</span>
          </span>
        </Link>

        {otherProfiles.length > 0 && (
          <button
            type="button"
            onClick={handleQuickSwitch}
            aria-label={
              otherProfiles.length === 1 ? `Mudar para ${otherProfiles[0].name}` : "Mudar de perfil"
            }
            title={otherProfiles.length === 1 ? `Mudar para ${otherProfiles[0].name}` : "Mudar de perfil"}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-rede-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow"
          >
            <RefreshCcw aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      {canHaveProfiles && profiles !== null && (
        <div className="border-t border-white/10 mx-3">
          {profiles.length > 0 ? (
            <button
              type="button"
              onClick={() => setIsListOpen((open) => !open)}
              aria-expanded={isListOpen}
              className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm font-medium text-rede-yellow focus-visible:outline-none focus-visible:underline"
            >
              <span className="flex items-center gap-1.5">
                Ver todos os perfis
                <ChevronDown
                  aria-hidden="true"
                  className={cn("h-4 w-4 transition-transform duration-200", isListOpen && "rotate-180")}
                />
              </span>
              <span className="rounded-full bg-rede-yellow px-2 py-0.5 text-xs font-semibold text-rede-surface">
                {allProfiles.length}
              </span>
            </button>
          ) : (
            <Link
              href="/associated-profiles"
              className="flex items-center gap-1.5 py-2.5 text-sm font-medium text-rede-yellow focus-visible:outline-none focus-visible:underline"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Criar perfil associado
            </Link>
          )}

          {isListOpen && (
            <ul className="flex flex-col gap-0.5 pb-2">
              {allProfiles.map((profile) => {
                const isCurrent = profile.id === current.id;

                return (
                  <li key={profile.id}>
                    <button
                      type="button"
                      onClick={() => !isCurrent && handleSwitch(profile)}
                      aria-current={isCurrent ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow",
                        isCurrent ? "cursor-default bg-white/5" : "hover:bg-white/5",
                      )}
                    >
                      <CustomImage
                        src={avatarOf(profile)}
                        fallbackSrc={placeholders.avatarUrl}
                        alt=""
                        height={32}
                        width={32}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-rede-white">{profile.name}</span>
                        <span className="block truncate text-xs text-rede-gray">{typeLabelOf(profile)}</span>
                      </span>
                      {isCurrent && <Check aria-label="Perfil activo" className="h-4 w-4 shrink-0 text-rede-yellow" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
