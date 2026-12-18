"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";

import { createAssociatedProfile, type AssociatedProfile } from "@/actions/users";
import { companyTypeOptions } from "@/components/Auth/data";
import {
  ContactFields,
  fieldGroupClassName,
  hasText,
  labelClassName,
  sanitizeProfileData,
  SocialFields,
  StepHeader,
  type ProfileData,
} from "@/components/Auth/profileSteps";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/select";
import { Tag } from "@/components/ui/tag";
import { Text } from "@/components/ui/text";
import { areSocialLinksValid, isValidDate, isValidEmail } from "@/lib/profileValidation";
import { isStoredPhoneComplete } from "@/components/ui/phone-input";
import { getTaxonomy, isProfileCountry } from "@/lib/taxonomy";
import type { SocialNetwork } from "@/types/Profile";
import type { CompanyType } from "@/types/User";

type StepKey = "identity" | "contact" | "services" | "social";

const steps: { key: StepKey; title: string; description: string }[] = [
  { key: "identity", title: "Dados da entidade", description: "Comece pelos dados essenciais do perfil." },
  { key: "contact", title: "Localização e contacto", description: "Indique onde está e como pode ser contactado." },
  { key: "services", title: "Serviços", description: "Indique os serviços disponibilizados pela entidade." },
  { key: "social", title: "Redes sociais", description: "Adicione apenas as ligações que pretende apresentar." },
];

/** Campos de uma entidade (perfil "company"): os mesmos do antigo onboarding de empresa. */
type EntityData = Pick<
  ProfileData,
  | "commercialName"
  | "creationDate"
  | "isRegistered"
  | "country"
  | "city"
  | "professionalEmail"
  | "professionalPhone"
  | "services"
  | "otherService"
  | "rentsEquipment"
  | "socialLinks"
> & { companyType: CompanyType };

const emptyEntity: EntityData = {
  companyType: "empresa",
  commercialName: "",
  creationDate: "",
  isRegistered: false,
  country: "",
  city: "",
  professionalEmail: "",
  professionalPhone: "",
  services: [],
  otherService: "",
  rentsEquipment: undefined,
  socialLinks: undefined,
};

// Cada passo so deixa avancar com os seus campos preenchidos; as redes sociais
// sao opcionais. Campos que so aparecem com "Sim" so contam nesse caso.
const isStepComplete = (key: StepKey, entity: EntityData): boolean => {
  switch (key) {
    case "identity":
      return entity.commercialName.trim().length >= 2 && isValidDate(entity.creationDate);
    case "contact":
      return isProfileCountry(entity.country)
        && Boolean(entity.city)
        && isValidEmail(entity.professionalEmail)
        && isStoredPhoneComplete(entity.professionalPhone);
    case "services":
      return (entity.services.length > 0 || hasText(entity.otherService))
        && (!entity.rentsEquipment?.status || hasText(entity.rentsEquipment.equipmentName));
    case "social":
      return areSocialLinksValid(entity.socialLinks);
  }
};

type AssociatedProfileFormProps = {
  onCreated: (profile: AssociatedProfile) => void;
  /** Sessao recusada pelo servidor. */
  onUnauthorized: (message?: string) => void;
  onBusyChange?: (busy: boolean) => void;
};

/**
 * Assistente de criacao de um perfil associado (Empresa, Festival,
 * Instituicao), com o mesmo comportamento do onboarding: passos com
 * validacao, barra de progresso e tudo gravado de uma vez no fim.
 */
export const AssociatedProfileForm: React.FC<AssociatedProfileFormProps> = ({
  onCreated,
  onUnauthorized,
  onBusyChange,
}) => {
  const [entity, setEntity] = useState<EntityData>(emptyEntity);
  const [stepIndex, setStepIndex] = useState(0);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const activeStep = steps[stepIndex] ?? steps[0];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const canContinue = isStepComplete(activeStep.key, entity);
  // Um passo so e alcancavel com todos os anteriores preenchidos.
  const canReachStep = (index: number) => steps.slice(0, index).every((step) => isStepComplete(step.key, entity));

  const serviceOptions = getTaxonomy().services;
  const serviceLabel = (value: string) => getTaxonomy().label(value, ["service"]);
  const availableServiceOptions = serviceOptions.filter((option) => !entity.services.includes(option.value));

  const update = <K extends keyof EntityData>(key: K, value: EntityData[K]) => {
    setEntity((current) => ({ ...current, [key]: value }));
  };

  const updateSocialLink = (key: SocialNetwork, value: string) => {
    setEntity((current) => ({ ...current, socialLinks: { ...current.socialLinks, [key]: value } }));
  };

  const setBusy = (busy: boolean) => {
    setIsSaving(busy);
    onBusyChange?.(busy);
  };

  const goToNextStep = () => {
    if (!canContinue) return;

    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  };

  const save = async () => {
    if (isSaving) return;

    const firstIncomplete = steps.findIndex((step) => !isStepComplete(step.key, entity));

    if (firstIncomplete !== -1) {
      setStepIndex(firstIncomplete);
      setMessage("Preencha ou corrija os campos deste passo.");
      return;
    }

    setMessage("");
    setBusy(true);

    const { companyType, ...profileData } = sanitizeProfileData(entity);
    const name = entity.commercialName.trim();

    const response = await createAssociatedProfile({
      name,
      companyType,
      profileData: { ...profileData, commercialName: name, isVisible: true },
    });

    if (response.unauthorized) {
      onUnauthorized(response.message);
      return;
    }

    if (response.error || !response.data) {
      setMessage(response.message || "Não foi possível criar o perfil.");
      setBusy(false);
      return;
    }

    onCreated(response.data.profile);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLastStep) {
      void save();
    } else {
      goToNextStep();
    }
  };

  const renderIdentityStep = () => (
    <div className="grid grid-cols-1 gap-4">
      <div className={fieldGroupClassName}>
        <label className={labelClassName}>Tipo de perfil</label>
        <Select
          variant="secondary"
          options={companyTypeOptions}
          value={entity.companyType}
          onChange={(value) => update("companyType", value as CompanyType)}
        />
      </div>
      <div className={fieldGroupClassName}>
        <label className={labelClassName} htmlFor="commercialNameField">Nome comercial</label>
        <Input
          variant="secondary"
          placeholder="Nome da entidade"
          id="commercialNameField"
          value={entity.commercialName}
          onChange={(event) => update("commercialName", event.target.value)}
          autoFocus
        />
      </div>
      <div className={fieldGroupClassName}>
        <label className={labelClassName} htmlFor="creationDateField">Data de Criação</label>
        <Input
          variant="secondary"
          type="date"
          id="creationDateField"
          value={entity.creationDate}
          onChange={(event) => update("creationDate", event.target.value)}
        />
      </div>
      <div className={fieldGroupClassName}>
        <label className={labelClassName}>A entidade está formalmente registada?</label>
        <Select
          variant="secondary"
          options={[{ label: "Sim", value: "yes" }, { label: "Não", value: "no" }]}
          value={entity.isRegistered ? "yes" : "no"}
          onChange={(value) => update("isRegistered", value === "yes")}
        />
      </div>
    </div>
  );

  const renderServicesStep = () => (
    <div className="grid grid-cols-1 gap-4">
      <div className={fieldGroupClassName}>
        <label className={labelClassName}>Serviços fornecidos</label>
        <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-[8px] border-[1.3px] border-white px-3 py-2">
          {entity.services.length > 0 ? entity.services.map((service) => (
            <Tag key={service} className="flex items-center gap-1 bg-rede-surface">
              {serviceLabel(service)}
              <button
                type="button"
                aria-label={`Remover ${serviceLabel(service)}`}
                onClick={() => update("services", entity.services.filter((item) => item !== service))}
                className="inline-flex cursor-pointer"
              >
                <X width={12} height={12} color="#ffffff" />
              </button>
            </Tag>
          )) : (
            <Text className="text-[14px] leading-5 text-rede-white/60">Nenhum selecionado</Text>
          )}
        </div>
        <Select
          variant="secondary"
          options={availableServiceOptions}
          value=""
          onChange={(value) => {
            if (value && !entity.services.includes(value)) update("services", [...entity.services, value]);
          }}
          placeholder="Adicionar serviço"
          triggerClassName="border-[1.3px] border-white px-3 text-rede-white outline-none"
          popoverClassName="rounded-[8px] border-[1.3px] border-white px-3 text-rede-white outline-none mt-[10px]"
          satelliteClassName="border-[1.3px] border-white"
        />
      </div>
      <div className={fieldGroupClassName}>
        <label className={labelClassName} htmlFor="otherServiceField">Acrescentar serviço não descrito</label>
        <Input
          variant="secondary"
          placeholder="Outro serviço"
          id="otherServiceField"
          value={entity.otherService}
          onChange={(event) => update("otherService", event.target.value)}
        />
      </div>
      <div className={fieldGroupClassName}>
        <label className={labelClassName}>A entidade fornece aluguer de equipamentos?</label>
        <Select
          variant="secondary"
          options={[{ label: "Não", value: "no" }, { label: "Sim", value: "yes" }]}
          value={entity.rentsEquipment?.status ? "yes" : "no"}
          onChange={(value) => update("rentsEquipment", value === "yes" ? { status: true, equipmentName: "" } : undefined)}
        />
        {entity.rentsEquipment && (
          <textarea
            className="min-h-28 w-full rounded-2xl border-[1.3px] border-white bg-rede-surface px-6 py-4 text-[14px] font-medium text-rede-white outline-none placeholder:text-rede-white/40"
            placeholder="Indique quais equipamentos estão disponíveis para aluguer"
            value={entity.rentsEquipment.equipmentName}
            onChange={(event) => update("rentsEquipment", { status: true, equipmentName: event.target.value })}
          />
        )}
      </div>
    </div>
  );

  const renderStepContent = () => {
    switch (activeStep.key) {
      case "identity":
        return renderIdentityStep();
      case "contact":
        return (
          <ContactFields
            profileData={entity}
            onCountryChange={(value) => setEntity((current) => ({ ...current, country: value, city: "" }))}
            onFieldChange={(key, value) => update(key, value)}
          />
        );
      case "services":
        return renderServicesStep();
      case "social":
        return <SocialFields socialLinks={entity.socialLinks} onChange={updateSocialLink} />;
    }
  };

  const typeLabel = companyTypeOptions.find((option) => option.value === entity.companyType)?.label ?? "Empresa";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold text-rede-white">Criar Perfil</h2>
        <p className="mt-1 text-[14px] leading-5 font-bold text-rede-yellow">Perfil {typeLabel}</p>
      </div>

      <StepHeader steps={steps} activeIndex={stepIndex} canReachStep={canReachStep} onStepClick={setStepIndex} />

      <div key={activeStep.key} className="min-h-[230px]">
        {renderStepContent()}
      </div>

      {message && <p role="alert" className="text-center text-sm text-rede-red">{message}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant="secondary"
          containerClassName="w-full"
          onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
          disabled={isFirstStep || isSaving}
        >
          Voltar
        </Button>
        {isLastStep ? (
          <Button type="button" containerClassName="w-full" className="text-rede-surface" disabled={isSaving} onClick={() => void save()}>
            {isSaving ? "A criar perfil..." : "Criar perfil"}
          </Button>
        ) : (
          <Button type="button" containerClassName="w-full" className="text-rede-surface" onClick={goToNextStep} disabled={!canContinue || isSaving}>
            Continuar
          </Button>
        )}
      </div>
    </form>
  );
};
