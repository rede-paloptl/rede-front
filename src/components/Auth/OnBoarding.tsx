"use client"
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { Text } from "../ui/text";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { Select } from "../ui/select";
import { areSocialLinksValid, isValidDate, isValidEmail } from "@/lib/profileValidation";
import { isStoredPhoneComplete } from "@/components/ui/phone-input";
import { isProfileCountry } from "@/lib/taxonomy";
import { socialFields } from "./data";
import { SocialNetwork } from "@/types/Profile";
import { User } from "@/types/User";
import { customBlur } from "@/app/fonts";
import { Heading } from "../ui/heading";
import { useAuth } from "@/hooks/useAuth";
import { updateLoggedUser } from "@/actions/users";
import { useRouter } from "next/navigation";
import {
    ContactFields,
    FieldError,
    fieldGroupClassName,
    formatDateField,
    hasText,
    labelClassName,
    ProfileData,
    sanitizeProfileData,
    SocialFields,
    StepHeader,
    toTaxonomyIds,
} from "./profileSteps";

/**
 * Onboarding da conta, que e sempre Individual. Empresas, festivais e
 * instituicoes sao perfis associados e preenchem-se no assistente de
 * /associated-profiles.
 */

type OnboardingUser = Partial<Omit<User, "profileData">> & { profileData?: Partial<ProfileData> | null; phone?: string | null };
type MiniStepKey = "identity" | "contact" | "association" | "social";
type MiniStep = {
    key: MiniStepKey;
    title: string;
    description: string;
};
const defaultRegister: User = {
    name: "",
    email: "",
    loginType: "normal",
    userType: "normal",
    profileData: {
        accountType: 'individual',
        artisticName: "",
        birthDate: "",
        city: "",
        commercialName: "",
        country: "",
        creationDate: "",
        isRegistered: false,
        otherService: "",
        professionalEmail: "",
        professionalPhone: "",
        services: [],
        coverImageUrl: "",
        imageUrl: "",
        // Quem se regista entra visivel na Rede; pode esconder-se depois.
        isVisible: true
    }
};
const buildRegisterFromUser = (user?: OnboardingUser | null): User => {
    if (!user) return defaultRegister;

    const userProfileData = user.profileData ?? {};
    const hydratedProfileData: ProfileData = {
        ...defaultRegister.profileData,
        ...userProfileData,
        // Registo antigo pode ter o nome do pais/cidade: converte-se para o id.
        ...toTaxonomyIds(userProfileData),
        accountType: 'individual',
        birthDate: formatDateField(userProfileData.birthDate),
        // Conta por WhatsApp: o numero confirmado ja serve de contacto.
        professionalPhone: userProfileData.professionalPhone || user.phone || "",
    };

    return {
        ...defaultRegister,
        ...user,
        name: user.name ?? "",
        email: user.email ?? "",
        loginType: user.loginType ?? "normal",
        userType: user.userType ?? "normal",
        imageUrl: user.imageUrl,
        profileData: hydratedProfileData,
    };
};
const miniSteps: MiniStep[] = [
    {
        key: "identity",
        title: "Dados artísticos",
        description: "Comece pelos dados essenciais do perfil.",
    },
    {
        key: "contact",
        title: "Localização e contacto",
        description: "Indique onde está e como pode ser contactado.",
    },
    {
        key: "association",
        title: "Associação",
        description: "Pode indicar uma empresa ou um colectivo associado.",
    },
    {
        key: "social",
        title: "Redes sociais",
        description: "Adicione apenas as ligações que pretende apresentar.",
    },
];

// Cada mini-step so deixa avancar com os seus campos preenchidos; as redes
// sociais sao opcionais, mas tem de ser validas. Campos que so aparecem com "Sim" so contam nesse caso.
const isMiniStepComplete = (key: MiniStepKey, register: User): boolean => {
    const profileData = register.profileData;
    // Conta por WhatsApp (sem email): o email profissional e opcional, mas tem de ser valido se vier.
    const isEmailOk = isValidEmail(profileData.professionalEmail)
        || (!register.email && !hasText(profileData.professionalEmail));

    switch (key) {
        case "identity":
            return hasText(register.name) && hasText(profileData.artisticName) && isValidDate(profileData.birthDate);
        case "contact":
            return isProfileCountry(profileData.country)
                && Boolean(profileData.city)
                && isEmailOk
                && isStoredPhoneComplete(profileData.professionalPhone);
        case "association":
            return !profileData.associatedWithCompany?.status || hasText(profileData.associatedWithCompany.companyName);
        case "social":
            return areSocialLinksValid(profileData.socialLinks);
    }
};
// Onde esta cada campo que a API pode recusar, para a mensagem o nomear.
const apiFields: Record<string, { label: string; step: MiniStepKey }> = {
    artisticName: { label: "Nome Artistico", step: "identity" },
    birthDate: { label: "Data de Nascimento", step: "identity" },
    country: { label: "País", step: "contact" },
    city: { label: "Localidade/Cidade", step: "contact" },
    professionalEmail: { label: "Email Profissional", step: "contact" },
    professionalPhone: { label: "Telefone profissional", step: "contact" },
    associatedWithCompany: { label: "Empresa ou colectivo", step: "association" },
    ...Object.fromEntries(
        socialFields.map(({ key, label }) => [`socialLinks.${key}`, { label, step: "social" as const }])
    ),
};
const findApiField = (path: string) => {
    const field = path.replace(/^profileData[.]/, "");

    return apiFields[field] ?? apiFields[field.split(".")[0]];
};
export const OnBoarding: React.FC = () => {
    const router = useRouter();
    const { user, updateLoggedUserData, expireSession } = useAuth();
    const [register, setRegister] = useState<User>(() => buildRegisterFromUser(user));
    const [isLoading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [miniStepIndex, setMiniStepIndex] = useState(0);
    const activeMiniStep = miniSteps[miniStepIndex] ?? miniSteps[0];
    const isFirstMiniStep = miniStepIndex === 0;
    const isLastMiniStep = miniStepIndex === miniSteps.length - 1;
    const canContinue = isMiniStepComplete(activeMiniStep.key, register);
    // Um mini-step so e alcancavel com todos os anteriores preenchidos.
    const canReachMiniStep = (index: number) =>
        miniSteps.slice(0, index).every((step) => isMiniStepComplete(step.key, register));


    const updateProfileData = <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => {
        setRegister((lastState) => ({
            ...lastState,
            profileData: {
                ...lastState.profileData,
                [key]: value,
            },
        }));
    };
    const updateCountry = (value: string) => {
        setRegister((lastState) => ({
            ...lastState,
            profileData: {
                ...lastState.profileData,
                country: value,
                city: ''
            }
        }));
    };
    const goToNextMiniStep = () => {
        if (!canContinue) return;

        setMessage("");
        setMiniStepIndex((currentStep) => Math.min(currentStep + 1, miniSteps.length - 1));
    };
    const goToPreviousMiniStep = () => {
        setMiniStepIndex((currentStep) => Math.max(currentStep - 1, 0));
    };
    const updateSocialLink = (key: SocialNetwork, value: string) => {
        setRegister((lastState) => ({
            ...lastState,
            profileData: {
                ...lastState.profileData,
                socialLinks: {
                    ...lastState.profileData.socialLinks,
                    [key]: value,
                }
            }
        }));
    }
    const saveOnboarding = async () => {
        setMessage("");

        if (!isProfileCountry(register.profileData.country)) {
            setMessage("Selecione um país válido.");
            setMiniStepIndex(1);
            return;
        }

        if (!register.profileData.artisticName.trim()) {
            setMessage("Informe o nome artistico.");
            setMiniStepIndex(0);
            return;
        }

        if (!isValidDate(register.profileData.birthDate)) {
            setMessage("Informe uma data de nascimento válida.");
            setMiniStepIndex(0);
            return;
        }

        const invalidStep = miniSteps.findIndex((step) => !isMiniStepComplete(step.key, register));

        if (invalidStep !== -1) {
            setMessage("Preencha ou corrija os campos deste passo.");
            setMiniStepIndex(invalidStep);
            return;
        }

        const profileData = sanitizeProfileData(register.profileData);

        setLoading(true);

        const response = await updateLoggedUser({
            profileData,
        });

        if (response.unauthorized) {
            expireSession(response.message);
            return;
        }

        if (response.error) {
            const invalidFields = (response.invalidFields ?? []).flatMap((path) => findApiField(path) ?? []);

            if (invalidFields.length > 0) {
                setMessage(`Verifique: ${invalidFields.map((field) => field.label).join(", ")}.`);
                setMiniStepIndex(miniSteps.findIndex((step) => step.key === invalidFields[0].step));
            } else {
                setMessage(response.message || "Não foi possivel atualizar os dados.");
            }

            setLoading(false);
            return;
        }

        if (response.data?.user) {
            updateLoggedUserData(response.data.user);
            router.push("/profile");
            return;
        }

        setMessage(response.message || "Não foi possivel atualizar os dados.");
        setLoading(false);
    }
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!isLastMiniStep || isLoading) return;

        void saveOnboarding();
    }
    const renderIdentityStep = () => (
        <div className='grid grid-cols-1 gap-4'>
            <div className={fieldGroupClassName}>
                <label className={labelClassName} htmlFor='nameField'>Nome</label>
                <Input variant={"secondary"} placeholder='Seu nome' id='nameField' value={register.name} onChange={(event) => setRegister((lastState) => ({ ...lastState, name: event.target.value }))} />
            </div>
            <div className={fieldGroupClassName}>
                <label className={labelClassName} htmlFor='artisticNameField'>Nome Artistico</label>
                <Input variant={"secondary"} placeholder='Nome artistico' id='artisticNameField' value={register.profileData.artisticName} onChange={(event) => updateProfileData("artisticName", event.target.value)} />
            </div>
            <div className={fieldGroupClassName}>
                <label className={labelClassName} htmlFor='birthDateField'>Data de Nascimento</label>
                <Input variant={"secondary"} type='date' id='birthDateField' value={register.profileData.birthDate} onChange={(event) => updateProfileData("birthDate", event.target.value)} />
                {register.profileData.birthDate && !isValidDate(register.profileData.birthDate) && (
                    <FieldError>Verifique o ano da data de nascimento.</FieldError>
                )}
            </div>
        </div>
    );
    const renderAssociationStep = () => (
        <div className={fieldGroupClassName}>
            <label className={labelClassName}>Está associado a alguma empresa ou colectivo?</label>
            <Select variant={"secondary"} options={[{ label: 'Não', value: 'no' }, { label: 'Sim', value: 'yes' }]} value={register.profileData.associatedWithCompany?.status ? "yes" : "no"} onChange={(value) => {
                setRegister((lastState) => {
                    return (value === "yes")
                        ? { ...lastState, profileData: { ...lastState.profileData, associatedWithCompany: { status: true, companyName: "" } } }
                        : { ...lastState, profileData: { ...lastState.profileData, associatedWithCompany: undefined } };
                })
            }} />
            {register.profileData.associatedWithCompany && (
                <Input variant={"secondary"} placeholder='Nome da empresa ou colectivo' value={register.profileData.associatedWithCompany?.companyName} onChange={(event) => {
                    updateProfileData("associatedWithCompany", { status: true, companyName: event.target.value });
                }} />
            )}
        </div>
    );
    const renderMiniStepContent = () => {
        switch (activeMiniStep.key) {
            case "identity":
                return renderIdentityStep();
            case "contact":
                return (
                    <ContactFields
                        profileData={register.profileData}
                        isEmailOptional={!register.email}
                        onCountryChange={updateCountry}
                        onFieldChange={(key, value) => updateProfileData(key, value)}
                    />
                );
            case "association":
                return renderAssociationStep();
            case "social":
                return <SocialFields socialLinks={register.profileData.socialLinks} onChange={updateSocialLink} />;
            default:
                return null;
        }
    };
    return (
        <div className="w-[33.5rem] max-w-[calc(100vw-32px)] bg-rede-surface p-6">
            <div className="w-full h-auto flex flex-col items-center gap-4">
                <Heading className={`text-rede-white ${customBlur.className} text-[48px] leading-14`}>Preencher Perfil</Heading>
                <Text className="text-[14px] leading-5 font-medium">Crie sua conta na REDE PALOP+TL</Text>
            </div>
            <form className='w-full h-auto mt-6' onSubmit={handleSubmit}>
                <div className='w-full flex flex-col gap-5'>
                    <StepHeader
                        steps={miniSteps}
                        activeIndex={miniStepIndex}
                        canReachStep={canReachMiniStep}
                        onStepClick={setMiniStepIndex}
                    />
                    <div key={activeMiniStep.key} className='min-h-[230px] motion-safe:animate-[onboardingMiniStep_180ms_ease-out]'>
                        {renderMiniStepContent()}
                    </div>
                    {message.length > 0 && (
                        <Text className='text-[14px] leading-5 text-rede-red text-center'>
                            {message}
                        </Text>
                    )}
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                        <Button type='button' variant={"secondary"} containerClassName='w-full' onClick={goToPreviousMiniStep} disabled={isFirstMiniStep || isLoading}>
                            Voltar
                        </Button>
                        {isLastMiniStep ? (
                            <Button type='button' containerClassName='w-full' className='text-rede-surface' disabled={isLoading} onClick={saveOnboarding}>
                                {isLoading ? 'A processar...' : 'Terminar'}
                            </Button>
                        ) : (
                            <Button type='button' containerClassName='w-full' className='text-rede-surface' onClick={goToNextMiniStep} disabled={!canContinue || isLoading}>
                                Continuar
                            </Button>
                        )}
                    </div>
                </div>
                <div className='w-full flex justify-center mt-8 mb-2'>
                    <Text className='text-[14px] leading-5 font-bold text-center flex items-center gap-2.5'>
                        Ja tem uma conta?
                        <Link href="/login" className='text-[14px] leading-5 font-bold text-rede-yellow'>
                            Fazer Login
                        </Link>
                    </Text>
                </div>
            </form>
            <style jsx>{`
                @keyframes onboardingMiniStep {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </div>
    )
}
