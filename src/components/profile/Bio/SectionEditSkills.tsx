import { customBlur } from "@/app/fonts";
import { Tag } from "@/components/ui/tag";
import { Heading } from "@/components/ui/heading";
import { Select, SelectOption } from "@/components/ui/select";
import {
    getProfileCategories,
    getProfileSubCategories,
} from "@/components/network/data";
import { User } from "@/types/User";
import { getTaxonomy, type TaxonomyKind } from "@/lib/taxonomy";
import { X } from "lucide-react";
import { Dispatch, SetStateAction, useMemo } from "react";
import { Text } from "@/components/ui/text";
import { HiddenSectionNotice, SectionVisibility } from "../SectionVisibility";

type ProfileData = User["profileData"];

// As competencias guardam ids das listas (Configuracoes). Registos antigos
// podem ter o nome: comparamos sempre pelo id e mostramos o nome.
const skillKinds: TaxonomyKind[] = ["profile-subcategory", "profile-category"];
export const toSkillId = (value: string) => getTaxonomy().id(value, skillKinds);
export const toSkillLabel = (value: string) => getTaxonomy().label(value, skillKinds);

// As competencias principais (coreSkills) sao a Categoria do perfil, e saem
// da lista de categorias do seu tipo (profissionais, empresa, festival ou
// instituicao).
export const getCoreSkillOptions = (profileData?: ProfileData): SelectOption[] =>
    getProfileCategories(profileData);

// Esta seccao guarda profileData.skills, que e a Sub-categoria com que a
// pesquisa da rede compara. Um perfil de empresa escolhe entre as
// sub-categorias do seu tipo; profissionais nao tem nivel abaixo da
// profissao, por isso continuam a escolher entre as proprias categorias.
export const getSkillOptions = (profileData?: ProfileData): SelectOption[] => {
    const subCategories = getProfileSubCategories(profileData);

    return subCategories.length > 0
        ? subCategories
        : getProfileCategories(profileData);
};

type SectionEditSkillsProps = {
    isAuthenticated?: boolean;
    /** Ja nao ha modo de edicao: mantidos so por compatibilidade com quem chama. */
    isEditingSkils?: boolean;
    setIsEditingSkils?: Dispatch<SetStateAction<boolean>>;
    profileData?: ProfileData;
    skills?: string[];
    isSaving?: boolean;
    onSaveSkills?: (skills: string[]) => void | Promise<void>;
    isHidden?: boolean;
    onVisibilityChange?: (isVisible: boolean) => void;
}

/**
 * Sem passo "Editar": o dono do perfil escolhe uma competencia e ela fica
 * gravada logo; o "x" de uma tag remove-a e grava tambem.
 */
export const SectionEditSkills: React.FC<SectionEditSkillsProps> = ({
    isAuthenticated,
    profileData,
    skills = [],
    isSaving = false,
    onSaveSkills,
    isHidden = false,
    onVisibilityChange,
}) => {
    const skillIds = useMemo(() => skills.map(toSkillId), [skills]);

    const skillOptions = useMemo(
        () => getSkillOptions(profileData).filter((option) => !skillIds.includes(option.value)),
        [profileData, skillIds],
    );

    const removeSkill = (skill: string) => {
        if (isSaving) return;

        void onSaveSkills?.(skillIds.filter((item) => item !== toSkillId(skill)));
    };

    const addSkill = (value: string) => {
        if (isSaving || !value || skillIds.includes(value)) return;

        void onSaveSkills?.([...skillIds, value]);
    };

    return (
        <div className="flex h-auto w-full flex-col lg:w-1/2">
            <div className="flex flex-wrap items-center gap-4">
                <Heading className={`${customBlur.className} text-[32px] leading-9 sm:text-[40px] sm:leading-11 lg:text-[48px] lg:leading-12`}>
                    Competências
                </Heading>
                {isAuthenticated && onVisibilityChange && (
                    <SectionVisibility title="Competências" isHidden={isHidden} disabled={isSaving} onChange={onVisibilityChange} />
                )}
            </div>

            {isHidden && <div className="mt-5"><HiddenSectionNotice /></div>}

            <div className={isHidden ? "hidden" : "w-full flex flex-col gap-4"}>
                <div className="flex flex-wrap gap-2.5 pt-5 pb-5 border-b border-b-white/900">
                    {skills.length > 0 ? skills.map((skill) => (
                        <Tag key={skill} className="flex gap-1 items-center">
                            {toSkillLabel(skill)}
                            {isAuthenticated && (
                                <button
                                    type="button"
                                    aria-label={`Remover ${toSkillLabel(skill)}`}
                                    disabled={isSaving}
                                    onClick={() => removeSkill(skill)}
                                    className="inline-flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <X width={12} height={12} color="#ffffff" />
                                </button>
                            )}
                        </Tag>
                    )) :
                        <Text className="text-[14px] leading-relaxed font-medium">
                            Ainda não existem competências.
                        </Text>
                    }
                </div>

                {isAuthenticated && (
                    <Select
                        variant="secondary"
                        value=""
                        placeholder={isSaving ? "A guardar..." : "Adicionar competência"}
                        options={skillOptions}
                        disabled={isSaving}
                        triggerClassName="border-[1.3px] border-white px-3 text-rede-white outline-none"
                        popoverClassName="rounded-[8px] border-[1.3px] border-white px-3 text-rede-white outline-none mt-[10px]"
                        satelliteClassName="border-[1.3px] border-white"
                        onChange={addSkill}
                    />
                )}
            </div>
        </div>
    );
};
