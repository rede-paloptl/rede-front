"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";

import {
  createAssociatedProfile,
  deleteAssociatedProfile,
  getAssociatedProfiles,
  type AssociatedProfile,
  type GetAssociatedProfilesResponseType,
} from "@/actions/users";
import { companyTypeOptions } from "@/components/Auth/data";
import { ContentState } from "@/components/ContentState";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import CustomImage from "@/components/CustomImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import type { CompanyType } from "@/types/User";

const typeLabel = (profile: AssociatedProfile) =>
  companyTypeOptions.find((option) => option.value === profile.profileData?.companyType)?.label ?? "Empresa";

const avatarOf = (profile: AssociatedProfile) => profile.profileData?.imageUrl || profile.imageUrl || "";

/**
 * Perfis associados da conta: Empresas, Festivais e Instituicoes que a conta
 * Individual cria e gere. Editar troca o perfil activo e abre o /profile.
 */
export const AssociatedProfiles: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated, loading, expireSession, activeProfile, switchProfile } = useAuth();
  const { placeholders } = useSiteSettings();

  const [profiles, setProfiles] = useState<AssociatedProfile[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<CompanyType>("empresa");
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [profileToDelete, setProfileToDelete] = useState<AssociatedProfile | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Contas Empresa anteriores aos perfis associados nao os podem criar.
  const canCreate = user?.profileData?.accountType !== "company";

  const applyProfiles = useCallback((response: GetAssociatedProfilesResponseType) => {
    if (response.unauthorized) {
      expireSession(response.message);
      return;
    }

    if (response.error || !response.data) {
      setErrorMessage(response.message || "Não foi possível carregar os perfis associados.");
      setStatus("error");
      return;
    }

    setProfiles(response.data.profiles);
    setStatus("ready");
  }, [expireSession]);

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    void getAssociatedProfiles().then(applyProfiles);
  }, [loading, isAuthenticated, applyProfiles, router]);

  const openCreate = () => {
    setNewName("");
    setNewType("empresa");
    setCreateError("");
    setIsCreateOpen(true);
  };

  const closeCreate = useCallback(() => {
    if (!isCreating) setIsCreateOpen(false);
  }, [isCreating]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newName.trim().length < 2 || isCreating) return;

    setCreateError("");
    setIsCreating(true);

    const response = await createAssociatedProfile({ name: newName.trim(), companyType: newType });

    if (response.unauthorized) {
      expireSession(response.message);
      return;
    }

    if (response.error || !response.data) {
      setCreateError(response.message || "Não foi possível criar o perfil.");
      setIsCreating(false);
      return;
    }

    // O perfil novo passa a ser o activo e completa-se no onboarding de entidade.
    switchProfile(response.data.profile);
    router.push("/onboarding");
  };

  const handleEdit = (profile: AssociatedProfile) => {
    switchProfile(profile);
    router.push("/profile");
  };

  const openDelete = (profile: AssociatedProfile) => {
    setDeleteError("");
    setProfileToDelete(profile);
  };

  const closeDelete = useCallback(() => {
    if (!isDeleting) setProfileToDelete(null);
  }, [isDeleting]);

  const handleDelete = async () => {
    if (!profileToDelete || isDeleting) return;

    setDeleteError("");
    setIsDeleting(true);

    const response = await deleteAssociatedProfile(profileToDelete.id);

    setIsDeleting(false);

    if (response.unauthorized) {
      expireSession(response.message);
      return;
    }

    // 404: ja tinha sido apagado; o resultado para quem ve a lista e o mesmo.
    if (response.error && !response.notFound) {
      setDeleteError(response.message || "Não foi possível apagar o perfil.");
      return;
    }

    if (activeProfile?.id === profileToDelete.id) {
      switchProfile(null);
    }

    setProfiles((current) => current.filter((profile) => profile.id !== profileToDelete.id));
    setProfileToDelete(null);
  };

  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-rede-white">Perfis Associados</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-rede-bg-200">
            Empresas, festivais e instituições que gere com a sua conta. Aparecem na Rede como qualquer outro perfil.
          </p>
        </div>

        {canCreate && (
          <Button
            size="sm"
            icon={<Plus aria-hidden="true" width={14} height={14} />}
            className="text-rede-surface"
            onClick={openCreate}
          >
            Criar Perfil
          </Button>
        )}
      </header>

      {status === "error" ? (
        <ContentState variant="error" message={errorMessage} onRetry={() => {
          setStatus("loading");
          void getAssociatedProfiles().then(applyProfiles);
        }} />
      ) : status === "loading" ? (
        <ContentState variant="loading" message="A carregar os perfis…" />
      ) : !canCreate ? (
        <ContentState variant="empty" message="Só uma conta Individual pode criar perfis associados." />
      ) : profiles.length === 0 ? (
        <ContentState variant="empty" message="Ainda não tem perfis associados." />
      ) : (
        <ul className="flex flex-col gap-3">
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
            >
              <CustomImage
                src={avatarOf(profile)}
                fallbackSrc={placeholders.avatarUrl}
                alt={`Fotografia de perfil de ${profile.name}`}
                height={56}
                width={56}
                className="h-14 w-14 shrink-0 rounded-full object-cover"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-rede-white">{profile.name}</p>
                <p className="truncate text-sm text-rede-bg-200">
                  {typeLabel(profile)}
                  {activeProfile?.id === profile.id && <span className="text-rede-yellow"> · Em uso</span>}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  aria-label={`Editar ${profile.name}`}
                  title="Editar"
                  onClick={() => handleEdit(profile)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-rede-white text-rede-white transition-colors hover:bg-rede-white hover:text-rede-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow"
                >
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Apagar ${profile.name}`}
                  title="Apagar"
                  onClick={() => openDelete(profile)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-rede-red-500 text-rede-white transition-colors hover:bg-rede-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-yellow"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={isCreateOpen} onClose={closeCreate} closeOnBackdropClick={false} wrapperClassName="max-w-md">
        <form onSubmit={handleCreate} className="flex flex-col gap-5">
          <h2 className="text-xl font-semibold text-rede-white">Criar Perfil</h2>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-rede-white">Tipo de perfil</label>
            <Select
              variant="secondary"
              options={companyTypeOptions}
              value={newType}
              onChange={(value) => setNewType(value as CompanyType)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-rede-white" htmlFor="associatedProfileName">Nome</label>
            <Input
              variant="secondary"
              id="associatedProfileName"
              placeholder="Nome da entidade"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              autoFocus
            />
          </div>

          {createError && <p role="alert" className="text-sm text-rede-red">{createError}</p>}

          <Button
            type="submit"
            containerClassName="w-full"
            className="text-rede-surface"
            disabled={newName.trim().length < 2 || isCreating}
          >
            {isCreating ? "A criar perfil..." : "Criar e continuar"}
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(profileToDelete)} onClose={closeDelete} wrapperClassName="max-w-md">
        <div className="flex flex-col gap-5">
          <h2 className="text-xl font-semibold text-rede-white">Apagar perfil</h2>
          <p className="text-sm leading-6 text-rede-bg-200">
            Vai apagar <span className="font-semibold text-rede-white">{profileToDelete?.name}</span> e todo o
            seu conteúdo. Deixa de aparecer na Rede. Esta acção não pode ser desfeita.
          </p>

          {deleteError && <p role="alert" className="text-sm text-rede-red">{deleteError}</p>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="secondary" containerClassName="w-full" onClick={closeDelete} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button variant="danger" containerClassName="w-full" onClick={() => void handleDelete()} disabled={isDeleting}>
              {isDeleting ? "A apagar..." : "Apagar"}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
};
