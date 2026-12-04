"use client";

import { useState } from "react";
import { useSiteSettings } from "@/components/contexts/SiteSettingsContext";
import type { TeamMember } from "@/types/SiteSettings";
import { Modal } from "../ui/modal";
import { Tag } from "../ui/tag";
import { Text } from "../ui/text";

type TeamMemberModalProps = {
  member: TeamMember | null;
  onClose: () => void;
};


export const TeamMemberModal: React.FC<TeamMemberModalProps> = ({ member, onClose }) => {
  return (
    <Modal
      open={Boolean(member)}
      onClose={onClose}
      className="items-start justify-end bg-rede-surface/70 p-4 sm:px-13 sm:py-10"
      wrapperClassName="h-full w-full max-w-[680px] motion-safe:animate-[teamModalSlideIn_280ms_cubic-bezier(0.22,1,0.36,1)]"
      panelClassName="h-full max-h-[calc(100vh-2rem)] w-full max-w-[680px] overflow-y-auto rounded-none border-[1.3px] border-white/90 bg-rede-surface p-0 sm:max-h-[calc(100vh-5rem)]"
      closeButtonClassName="!left-auto !right-4 !top-4 !ml-0 !border-0 !bg-rede-surface !text-rede-white hover:!bg-rede-white hover:!text-rede-surface sm:!right-full sm:!top-6"
    >
      {member && (
        <div className="relative min-h-full bg-rede-surface px-5 pb-18 pt-18 text-rede-white sm:grid sm:grid-cols-[250px_minmax(0,1fr)] sm:gap-8 sm:px-5 sm:pb-24 sm:pt-5">
          <p className="absolute -top-7 left-0 hidden text-[12px] leading-4 text-rede-bg-200 sm:block">
            Bio
          </p>

          <div className="flex flex-col sm:pt-[380px]">
            <h3 className="text-[16px] font-semibold leading-5 text-rede-white">
              {member.name}
            </h3>
            <p className="mt-1 text-[12px] font-medium leading-4 text-rede-white/80">
              {member.role}
            </p>
            <div className="mt-4 flex">
              <Tag className="inline-flex w-auto shrink-0 whitespace-nowrap border-rede-white/35 text-rede-white" variant="card" interactive={false}>
                {member.location}
              </Tag>
            </div>
          </div>

          <div className="min-w-0">
            <div className="h-[300px] w-full overflow-hidden bg-rede-bg-600 sm:h-[340px]">
              <img
                src={member.imageUrl}
                alt={`Retrato de ${member.name}`}
                className="h-full w-full object-cover grayscale"
              />
            </div>

            <div className="mt-7 max-w-[315px] text-rede-white">
              <Text className="mt-8 whitespace-pre-line text-[14px] leading-relaxed font-medium">{member.bio}</Text>
            </div>
          </div>
        </div>
      )}
      <style jsx global>{`
        @keyframes teamModalSlideIn {
          from {
            opacity: 0;
            transform: translateX(72px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </Modal>
  );
};


export const TeamSection: React.FC = () => {
  const { about } = useSiteSettings();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  if (about.team.length === 0) return null;

  return (
    <section className="bg-rede-bg py-12 sm:py-16">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-4">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {about.team.map((member) => (
            <button
              type="button"
              key={member.id}
              className="flex h-auto min-h-95 cursor-pointer flex-col overflow-hidden bg-rede-surface text-left transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-rede-white/80 lg:h-95 lg:min-h-0"
              onClick={() => setSelectedMember(member)}
              aria-label={`Abrir biografia de ${member.name}`}
            >
              <span className="relative block aspect-4/3 w-full shrink-0 overflow-hidden">
                <img
                  src={member.imageUrl}
                  alt={`Retrato de ${member.name}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>

              <span className="flex w-full flex-1 flex-col px-4 pb-4 pt-2">
                <span className="text-base font-semibold text-rede-white">
                  {member.name}
                </span>

                <span className="mb-3 mt-1 text-[12px] font-medium leading-4 text-rede-white/80">
                  {member.role}
                </span>

                <span className="mt-auto flex">
                  <Tag className="inline-flex w-auto shrink-0 whitespace-nowrap" variant="card" interactive={false}>
                    {member.location}
                  </Tag>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <TeamMemberModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </section>
  );
};
