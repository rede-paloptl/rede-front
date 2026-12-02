import type { ProfileSection, User } from "@/types/User";

// Sem "use client": o perfil público chama isto no servidor.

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
