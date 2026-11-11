import { CompanyType, User } from "@/types/User";

// Foto por omissao de um perfil sem foto. A silhueta de pessoa (configuravel no
// painel) so faz sentido num perfil individual; os outros tipos tem imagem
// propria, fixa no front.
const companyPlaceholders: Record<CompanyType, string> = {
  empresa: "/assets/profile/placeholder-empresa.svg",
  festival: "/assets/profile/placeholder-festival.svg",
  instituicao: "/assets/profile/placeholder-instituicao.svg",
};

export function profileImagePlaceholder(
  profileData: Pick<User["profileData"], "accountType" | "companyType"> | undefined,
  individualPlaceholder: string,
): string {
  if (profileData?.accountType !== "company") return individualPlaceholder;

  // Contas de empresa antigas nao tem companyType gravado: valem por 'empresa'.
  return companyPlaceholders[profileData.companyType ?? "empresa"] ?? companyPlaceholders.empresa;
}
