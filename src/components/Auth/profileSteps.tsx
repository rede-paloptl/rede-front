"use client"

import { Input } from "../ui/Input";
import { Select } from "../ui/select";
import { socialFields } from "./data";
import { getProfileCityOptions, getProfileCountryOptions, getTaxonomy } from "@/lib/taxonomy";
import { SocialNetwork } from "@/types/Profile";
import { User } from "@/types/User";

/**
 * Peças comuns ao onboarding da conta (Individual) e ao assistente de criação
 * de perfis associados (Empresa, Festival, Instituição): mesmos campos de
 * contacto e redes, mesma validação e o mesmo saneamento antes de gravar.
 */

export type ProfileData = User["profileData"];

export const fieldGroupClassName = "flex flex-col gap-2";
export const labelClassName = "text-[16px] leading-6 font-medium";

export const hasText = (value?: string) => Boolean(value?.trim());
export const isValidEmail = (value?: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value?.trim() ?? "");

export const formatDateField = (value?: string | Date) => {
    if (!value) return "";

    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }

    return String(value).slice(0, 10);
};

const isValidUrl = (value: string) => {
    try {
        new URL(value);
        return true;
    } catch {
        return false;
    }
};

/** Só seguem as redes com um URL válido; sem nenhuma, o campo nem vai. */
export const sanitizeProfileData = <T extends Partial<ProfileData>>(profileData: T): T => {
    const socialLinks = Object.entries(profileData.socialLinks ?? {}).reduce<NonNullable<ProfileData["socialLinks"]>>(
        (links, [key, value]) => {
            const trimmedValue = String(value ?? "").trim();

            if (trimmedValue && isValidUrl(trimmedValue)) {
                links[key as SocialNetwork] = trimmedValue;
            }

            return links;
        },
        {}
    );

    return {
        ...profileData,
        socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
    };
};

/** País e cidade usam os ids das listas geridas no painel (Configurações). */
export const toTaxonomyIds = (profileData: Partial<ProfileData>) => {
    const taxonomy = getTaxonomy();
    const country = profileData.country ? taxonomy.id(profileData.country, ["country"]) : "";
    const city = profileData.city ? taxonomy.id(profileData.city, ["city"], country || null) : "";

    return { country, city };
};

type ContactFieldsProps = {
    profileData: Pick<ProfileData, "country" | "city" | "professionalEmail" | "professionalPhone">;
    isEmailOptional?: boolean;
    onCountryChange: (value: string) => void;
    onFieldChange: (key: "city" | "professionalEmail" | "professionalPhone", value: string) => void;
};

export const ContactFields: React.FC<ContactFieldsProps> = ({ profileData, isEmailOptional, onCountryChange, onFieldChange }) => {
    // Os da lista e, no fim, "Outro"; as cidades terminam em "Outra".
    const countryOptions = getProfileCountryOptions();
    // Todas as cidades do país, em qualquer província.
    const cityOptions = getProfileCityOptions(profileData.country);

    return (
        <div className='grid grid-cols-1 gap-4'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div className={fieldGroupClassName}>
                    <label className={labelClassName}>País</label>
                    <Select variant={"secondary"} options={countryOptions.map(({ label, value }) => ({ label, value }))} value={profileData.country} onChange={onCountryChange} placeholder='Selecione o país' />
                </div>
                <div className={fieldGroupClassName}>
                    <label className={labelClassName}>Cidade</label>
                    <Select variant={"secondary"} options={cityOptions} value={profileData.city} onChange={(value) => onFieldChange("city", value)} placeholder={profileData.country ? 'Selecione a cidade' : 'Selecione o país primeiro'} disabled={!profileData.country} />
                </div>
            </div>
            <div className={fieldGroupClassName}>
                <label className={labelClassName} htmlFor='professionalEmailField'>Email Profissional{isEmailOptional && " (opcional)"}</label>
                <Input variant={"secondary"} type='email' placeholder='profissional@email.com' id='professionalEmailField' value={profileData.professionalEmail} onChange={(event) => onFieldChange("professionalEmail", event.target.value)} />
            </div>
            <div className={fieldGroupClassName}>
                <label className={labelClassName} htmlFor='professionalPhoneField'>Telefone profissional / WhatsApp</label>
                <Input variant={"secondary"} type='tel' placeholder='+670 0000 0000' id='professionalPhoneField' value={profileData.professionalPhone} onChange={(event) => onFieldChange("professionalPhone", event.target.value)} />
            </div>
        </div>
    );
};

type SocialFieldsProps = {
    socialLinks: ProfileData["socialLinks"];
    onChange: (key: SocialNetwork, value: string) => void;
};

export const SocialFields: React.FC<SocialFieldsProps> = ({ socialLinks, onChange }) => (
    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        {socialFields.map((field) => (
            <div className={fieldGroupClassName} key={field.key}>
                <label className={labelClassName} htmlFor={`${field.key}Field`}>{field.label}</label>
                <Input
                    variant={"secondary"}
                    placeholder={field.placeholder}
                    className='w-full'
                    id={`${field.key}Field`}
                    value={socialLinks?.[field.key] ?? ''}
                    onChange={(event) => onChange(field.key, event.target.value)}
                />
            </div>
        ))}
    </div>
);

type StepHeaderProps = {
    steps: { key: string; title: string; description: string }[];
    activeIndex: number;
    canReachStep: (index: number) => boolean;
    onStepClick: (index: number) => void;
};

/** Título do mini-passo, contador e barra de passos clicável. */
export const StepHeader: React.FC<StepHeaderProps> = ({ steps, activeIndex, canReachStep, onStepClick }) => {
    const activeStep = steps[activeIndex] ?? steps[0];

    return (
        <div className='flex flex-col gap-3'>
            <div className='flex items-start justify-between gap-4'>
                <div className='min-w-0'>
                    <p className='text-[18px] leading-6 font-bold text-rede-white'>{activeStep.title}</p>
                    <p className='mt-1 text-[13px] leading-5 text-rede-white/60'>{activeStep.description}</p>
                </div>
                <p className='shrink-0 text-[12px] leading-4 font-bold text-rede-yellow'>
                    {activeIndex + 1}/{steps.length}
                </p>
            </div>
            <div className='grid gap-2' style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                {steps.map((step, index) => (
                    <button
                        type='button'
                        key={step.key}
                        aria-label={`Ir para ${step.title}`}
                        disabled={!canReachStep(index)}
                        onClick={() => onStepClick(index)}
                        className={`h-1.5 rounded-full transition-all duration-300 disabled:cursor-not-allowed ${index <= activeIndex ? 'bg-rede-yellow' : 'bg-rede-white/15'}`}
                    />
                ))}
            </div>
        </div>
    );
};
