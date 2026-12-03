import { SocialLinks } from "./Profile";

export type LoginType = 'normal' | 'google';
export type AccountType = 'individual' | 'company';

/**
 * Sub-tipo de uma conta de empresa: o slug do tipo de perfil (taxonomia) com
 * que aparece na Rede e de onde saem as competências. Ausente = 'empresa'.
 */
export type CompanyType = 'empresa' | 'festival' | 'instituicao';

export type ProfileAchievement = {
    id: string;
    type: string;
    title: string;
    link?: string;
    /** Filme da filmografia (ou fora da agência) a que esta entrada se refere. */
    filmId?: string;
};

/** Secções do perfil que o dono pode ocultar ao público. */
export type ProfileSection = 'bio' | 'skills' | 'portfolio' | 'filmography' | 'achievements';

export type ProfileFilm = {
    id: string;
    title: string;
    director: string;
    type: string[];
    year: number;
    countries: string[];
    cover: string;
    duration?: string;
    link?: string;
    roles?: string[];
};

export interface User {
    name: string;
    email: string;

    loginType: LoginType; //"normal" | "google"
    userType: "normal";

    imageUrl?: string;
    password?: string; // Opcional, pois login via Google nao tem senha local

    profileData: {
        accountType: AccountType; //"individual" | "company"

        country: string;
        city: string;
        professionalPhone: string;
        professionalEmail: string;
        socialLinks?: SocialLinks; //{ facebook?: string | undefined }
        imageUrl?: string;
        coverImageUrl?: string;

        // Individual
        birthDate: string;
        artisticName: string;
        associatedWithCompany?: { status: boolean, companyName: string };

        // Collective
        companyType?: CompanyType;
        commercialName: string;
        creationDate: string;
        isRegistered: boolean;
        services: string[];
        otherService: string;
        rentsEquipment?: { status: boolean, equipmentName: string }

        profession?: string;
        coreSkills?: string[];
        bio?: string;
        skills?: string[];
        achievements?: ProfileAchievement[];
        filmography?: ProfileFilm[];
        outsideAgency?: ProfileFilm[];
        /** Link para o portfólio em PDF. */
        portfolioUrl?: string;
        /** Ausente ou vazio = todas as secções visíveis. */
        hiddenSections?: ProfileSection[];
        username?: string;

        /**
         * Perfil visivel publicamente: listado na Rede (/network) e acessivel
         * pelo link directo /[username].
         *
         * Opcional de proposito: as contas criadas antes deste campo nao o tem
         * gravado e continuam visiveis — ausente vale por true.
         *
         * Quem filtra e a API (GET /api/v1/users so devolve perfis visiveis),
         * por isso o front nao repete a regra: limita-se a mostrar o que recebe.
         */
        isVisible?: boolean;
    }

    /**
     * Perfil associado (Empresa, Festival, Instituicao): id da conta Individual
     * que o gere. Ausente/null = e uma conta.
     */
    ownerId?: string | null;

    createdAt?: Date;
    updatedAt?: Date;
}


export interface LoggedUser {
    id: string;

    name: string;
    email: string;

    loginType: LoginType; //"normal" | "google"
    userType: "normal";

    imageUrl?: string;
    isActive?: string; // Opcional, pois login via Google nao tem senha local
    isEmailConfirmed: boolean;

    profileData: User["profileData"];

    ownerId?: string | null;

    /** Conta criada por WhatsApp: numero E.164, sem email. */
    phone?: string | null;
    phoneVerified?: boolean;

    createdAt?: Date;
    updatedAt?: Date;
}