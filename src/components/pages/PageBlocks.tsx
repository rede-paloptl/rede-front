"use client";

/* eslint-disable @next/next/no-img-element -- imagens carregadas no painel (R2), de tamanho desconhecido */

import { useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";

import { customBlur } from "@/app/fonts";
import { TeamMemberModal } from "@/components/about/TeamSection";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Tag } from "@/components/ui/tag";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import type { ColumnsBlock, DocumentBlock, HighlightsBlock, PageBlock, PeopleBlock } from "@/types/Page";
import type { TeamMember } from "@/types/SiteSettings";

/**
 * Blocos das paginas criadas no painel (Paginas). Cada um repete o desenho de
 * uma secao da pagina "Sobre nos" (components/about), com o conteudo vindo do painel.
 */

const sectionInner = "relative mx-auto flex h-auto min-h-30 w-full max-w-6xl flex-col px-4 py-14 sm:px-6 sm:py-16 lg:px-0 lg:pb-20 lg:pt-20";
const bigTitle = `${customBlur.className} text-[56px] font-medium leading-none text-rede-yellow sm:text-[72px] lg:text-[96px] lg:leading-[96px]`;
const bodyText = "text-[14px] leading-relaxed font-medium";

/**
 * Texto simples do painel: uma linha em branco separa paragrafos e as linhas
 * comecadas por "- " formam uma lista. Nunca e tratado como HTML.
 */
function RichText({ text, className }: { text: string; className?: string }) {
  const chunks = text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  if (chunks.length === 0) return null;

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {chunks.map((chunk, index) => {
        const lines = chunk.split("\n");
        const isList = lines.every((line) => /^\s*[-•]\s+/.test(line));

        if (isList) {
          return (
            <ul key={index} className={`ml-5 list-disc space-y-1 ${bodyText}`}>
              {lines.map((line, lineIndex) => (
                <li key={lineIndex} className="pl-1 lg:indent-2.5">{line.replace(/^\s*[-•]\s+/, "")}</li>
              ))}
            </ul>
          );
        }

        return (
          <Text key={index} className={`whitespace-pre-line ${bodyText}`}>
            {chunk}
          </Text>
        );
      })}
    </div>
  );
}

/** "Duas colunas": como Equipa e Projeto. */
function Columns({ block }: { block: ColumnsBlock }) {
  return (
    <div className={sectionInner}>
      {block.title && (
        <div className="mb-8 h-auto w-full lg:w-1/2 lg:px-4">
          <Heading className={bigTitle}>{block.title}</Heading>
        </div>
      )}

      <div className="flex flex-col gap-10 lg:flex-row lg:gap-0">
        <div className="h-auto w-full lg:w-1/2 lg:px-4">
          <RichText text={block.left} />
        </div>

        <div className="h-auto w-full lg:w-1/2 lg:px-4">
          <RichText text={block.right} />
          {block.imageUrl && (
            <img src={block.imageUrl} alt="" loading="lazy" className="mt-8 h-auto max-h-[250px] w-full object-contain lg:mt-10" />
          )}
        </div>
      </div>
    </div>
  );
}

/** "Destaques": como Objetivos. */
function Highlights({ block }: { block: HighlightsBlock }) {
  return (
    <div className={sectionInner}>
      {block.title && (
        <div className="mb-12 h-auto w-full lg:mb-[100px] lg:px-4">
          <Heading className={bigTitle}>{block.title}</Heading>
        </div>
      )}

      {block.imageUrl && (
        <div className="h-auto w-full lg:px-4">
          <img src={block.imageUrl} alt="" loading="lazy" className="mx-auto h-auto w-full object-contain" />
        </div>
      )}

      {block.items.length > 0 && (
        <div className={cn("flex h-auto w-full flex-col gap-8 lg:gap-10 lg:px-4", block.imageUrl && "mt-14 lg:mt-20")}>
          {block.items.map((item, index) => (
            <div key={item.id} className="flex flex-col gap-8 lg:gap-10">
              {index > 0 && <hr className="w-full border-[1.3px] border-rede-white" />}
              <div className="flex flex-col gap-5 lg:flex-row lg:gap-10">
                <div className="w-full lg:w-1/2">
                  <Text
                    className={`${customBlur.className} text-[34px] font-medium leading-[40px] sm:text-[40px] sm:leading-[48px] lg:text-[48px] lg:leading-[56px]`}
                  >
                    {item.title}
                  </Text>
                </div>
                <div className="w-full lg:w-1/2">
                  <RichText text={item.text} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** "Documento": como Quadro de Governacao Digital e Estrategia de Comunicacao. */
function DocumentSection({ block }: { block: DocumentBlock }) {
  const imageLeft = block.imageSide === "left";

  return (
    <div className={cn(sectionInner, "gap-12 lg:flex-row lg:gap-0")}>
      <div className={cn("flex h-auto w-full flex-col gap-5 lg:w-1/2", imageLeft ? "order-1 lg:order-2" : "lg:pr-4")}>
        {block.title && (
          <Heading
            className={`${customBlur.className} text-[52px] font-medium leading-[56px] text-rede-yellow sm:text-[72px] sm:leading-[76px] lg:text-[96px] lg:leading-[96px]`}
          >
            {block.title}
          </Heading>
        )}

        <RichText text={block.text} />

        {block.documentUrl && (
          <Link href={block.documentUrl} data-pdf-title={block.title || block.buttonLabel} target="_blank" rel="noopener noreferrer">
            <Button
              className="w-full sm:max-w-[200px]"
              variant="primary"
              icon={<Eye width={12} height={12} aria-hidden="true" />}
              iconPosition="left"
            >
              {block.buttonLabel || "Ler documento"}
            </Button>
          </Link>
        )}
      </div>

      {block.imageUrl && (
        <div className={cn("h-auto w-full lg:w-1/2", imageLeft ? "order-2 lg:order-1" : "")}>
          <img
            src={block.imageUrl}
            alt=""
            loading="lazy"
            className="mx-auto h-auto max-h-[544px] w-full max-w-[448px] object-contain lg:mt-10"
          />
        </div>
      )}
    </div>
  );
}

/** "Pessoas": cartoes como os da equipa, que abrem a biografia. */
function People({ block, onSurface }: { block: PeopleBlock; onSurface: boolean }) {
  const { placeholders } = useSiteSettings();
  const [selected, setSelected] = useState<TeamMember | null>(null);

  const members: TeamMember[] = block.people.map((person) => ({
    ...person,
    imageUrl: person.imageUrl || placeholders.avatarUrl,
  }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-4">
      {block.title && <Heading className={`${bigTitle} mb-8`}>{block.title}</Heading>}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          <button
            type="button"
            key={member.id}
            className={cn("flex h-auto min-h-95 cursor-pointer flex-col overflow-hidden text-left transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-rede-white/80 lg:h-95 lg:min-h-0", onSurface ? "bg-rede-bg" : "bg-rede-surface")}
            onClick={() => setSelected(member)}
            aria-label={`Abrir biografia de ${member.name}`}
          >
            <span className="relative block aspect-4/3 w-full shrink-0 overflow-hidden">
              <img src={member.imageUrl} alt={`Retrato de ${member.name}`} loading="lazy" className="h-full w-full object-cover" />
            </span>

            <span className="flex w-full flex-1 flex-col px-4 pb-4 pt-2">
              <span className="text-base font-semibold text-rede-white">{member.name}</span>
              {member.role && <span className="mb-3 mt-1 text-[12px] font-medium leading-4 text-rede-white/80">{member.role}</span>}
              {member.location && (
                <span className="mt-auto flex">
                  <Tag className="inline-flex w-auto shrink-0 whitespace-nowrap" variant="card" interactive={false}>
                    {member.location}
                  </Tag>
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      <TeamMemberModal member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

const isEmpty = (block: PageBlock) => {
  switch (block.type) {
    case "columns":
      return !block.title && !block.left.trim() && !block.right.trim() && !block.imageUrl;
    case "highlights":
      return !block.title && !block.imageUrl && block.items.length === 0;
    case "document":
      return !block.title && !block.text.trim() && !block.imageUrl && !block.documentUrl;
    case "people":
      return block.people.length === 0;
  }
};

/** Os blocos alternam o fundo, como as secoes da pagina "Sobre nos". */
export const PageBlocks: React.FC<{ blocks: PageBlock[] }> = ({ blocks }) => {
  const visible = blocks.filter((block) => !isEmpty(block));

  return (
    <>
      {visible.map((block, index) => (
        <section key={block.id} className={cn("h-auto w-full", index % 2 === 0 ? "bg-rede-bg" : "bg-rede-surface")}>
          {block.type === "columns" && <Columns block={block} />}
          {block.type === "highlights" && <Highlights block={block} />}
          {block.type === "document" && <DocumentSection block={block} />}
          {block.type === "people" && <People block={block} onSurface={index % 2 === 1} />}
        </section>
      ))}
    </>
  );
};
