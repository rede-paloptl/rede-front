"use client";

import { useState } from "react";
import { Edit2, Eye, Plus } from "lucide-react";
import { customBlur } from "@/app/fonts";
import { usePdfViewer } from "@/components/contexts/PdfViewerContext";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/text";
import { toExternalUrl } from "@/lib/utils";
import { HiddenSectionNotice, SectionVisibility } from "./SectionVisibility";

type PortfolioProps = {
  isAuthenticated?: boolean;
  portfolioUrl?: string;
  isHidden?: boolean;
  isSaving?: boolean;
  onSavePortfolio?: (portfolioUrl: string) => Promise<boolean>;
  onVisibilityChange?: (isVisible: boolean) => void;
};

const isValidUrl = (value: string) => {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".");
  } catch {
    return false;
  }
};

export const Portfolio: React.FC<PortfolioProps> = ({
  isAuthenticated = false,
  portfolioUrl = "",
  isHidden = false,
  isSaving = false,
  onSavePortfolio,
  onVisibilityChange,
}) => {
  const openPdf = usePdfViewer();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Sem link não há nada para o visitante ver.
  if (!isAuthenticated && (isHidden || !portfolioUrl)) return null;

  const openForm = () => {
    setDraft(portfolioUrl);
    setError("");
  };

  const handleSave = async () => {
    const url = toExternalUrl(draft ?? "");

    // Vazio remove o portfólio.
    if (url && !isValidUrl(url)) {
      setError("Indique um link válido para o PDF.");
      return;
    }

    if (await onSavePortfolio?.(url)) {
      setDraft(null);
    } else {
      setError("Não foi possível guardar o portfólio. Tente novamente.");
    }
  };

  return (
    <section className="h-auto w-full">
      <div className="mx-auto w-full max-w-360 px-4 py-14 sm:px-6 sm:py-16 lg:px-0 lg:py-20">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Heading className={`${customBlur.className} text-[34px] leading-[38px] sm:text-[40px] sm:leading-11 lg:text-[48px] lg:leading-12`}>
            Portfólio
          </Heading>
          {isAuthenticated && onVisibilityChange && (
            <SectionVisibility title="Portfólio" isHidden={isHidden} disabled={isSaving} onChange={onVisibilityChange} />
          )}
        </div>

        {isHidden ? (
          <HiddenSectionNotice />
        ) : draft !== null ? (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleSave();
            }}
            className="flex max-w-2xl flex-col gap-4"
          >
            <label htmlFor="portfolioUrlField" className="text-[14px] leading-5 font-medium text-rede-white/70">
              Link do portfólio (PDF)
            </label>
            <Input
              id="portfolioUrlField"
              variant="secondary"
              type="url"
              inputMode="url"
              placeholder="https://exemplo.com/portfolio.pdf"
              value={draft}
              disabled={isSaving}
              autoFocus
              aria-invalid={Boolean(error)}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
            />
            {error && <Text role="alert" className="text-[14px] leading-5 text-rede-red">{error}</Text>}
            <div className="flex flex-wrap gap-1">
              <Button type="submit" disabled={isSaving}>{isSaving ? "A guardar..." : "Guardar"}</Button>
              <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setDraft(null)}>Cancelar</Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            {portfolioUrl && (
              <Button
                icon={<Eye width={12} height={12} aria-hidden="true" />}
                iconPosition="left"
                onClick={() => openPdf(portfolioUrl, "Portfólio")}
              >
                Ver portfólio
              </Button>
            )}
            {isAuthenticated && (
              <Button
                variant="secondary"
                icon={portfolioUrl
                  ? <Edit2 width={12} height={12} aria-hidden="true" />
                  : <Plus width={12} height={12} aria-hidden="true" />}
                iconPosition="left"
                disabled={isSaving}
                onClick={openForm}
              >
                {portfolioUrl ? "Editar link" : "Adicionar portfólio"}
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
