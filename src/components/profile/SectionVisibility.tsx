"use client";

import { Text } from "@/components/ui/text";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip } from "@/components/ui/tooltip";
import type { ProfileSection, User } from "@/types/User";

type ProfileData = User["profileData"];

export const isSectionHidden = (profileData: ProfileData, section: ProfileSection) =>
  profileData.hiddenSections?.includes(section) ?? false;

/** Lista de secções ocultas depois de mostrar ou ocultar uma delas. */
export const withSectionVisibility = (
  profileData: ProfileData,
  section: ProfileSection,
  isVisible: boolean,
): ProfileSection[] => {
  const others = (profileData.hiddenSections ?? []).filter((item) => item !== section);

  return isVisible ? others : [...others, section];
};

export type SectionVisibilityProps = {
  /** Título da secção, para o texto de ajuda. */
  title: string;
  isHidden: boolean;
  disabled?: boolean;
  onChange: (isVisible: boolean) => void;
};

/** Toggle de mostrar/ocultar, igual em todas as secções do perfil. Só o dono o vê. */
export const SectionVisibility: React.FC<SectionVisibilityProps> = ({ title, isHidden, disabled, onChange }) => (
  <div className="ml-auto flex shrink-0 items-center gap-2">
    <Text as="span" className="text-[12px] leading-4 font-medium text-rede-white/70">
      {isHidden ? "Oculta" : "Visível"}
    </Text>
    <Toggle
      checked={!isHidden}
      disabled={disabled}
      label={`Mostrar a secção ${title} no perfil público`}
      onChange={onChange}
    />
    <Tooltip
      label={`Ajuda sobre a secção ${title}`}
      text={`Não tem dados para preencher em ${title}? Desligue este botão para ocultar a secção no seu perfil público. O que já preencheu fica guardado e pode voltar a mostrá-la quando quiser.`}
    />
  </div>
);

export const HiddenSectionNotice: React.FC = () => (
  <Text className="text-[14px] leading-relaxed font-medium text-rede-white/60">
    Secção oculta: os visitantes não a veem no seu perfil.
  </Text>
);
