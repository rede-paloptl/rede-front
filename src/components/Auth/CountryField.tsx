"use client"

import { ComponentProps } from "react";
import { getProfileCountryOptions, getTaxonomy, OTHER_COUNTRY } from "@/lib/taxonomy";
import { Input } from "../ui/Input";
import { Select } from "../ui/select";

type CountryFieldProps = Omit<ComponentProps<typeof Select>, "options" | "value" | "onChange"> & {
    value: string;
    onChange: (value: string) => void;
};

/**
 * País de um perfil: um da lista ou, com "Outro", escrito à mão. O texto fica
 * gravado no perfil e aparece no painel, onde pode ser corrigido.
 */
export const CountryField: React.FC<CountryFieldProps> = ({ value, onChange, disabled, ...selectProps }) => {
    const options = getProfileCountryOptions();
    const isListed = options.some((option) => option.value === value && option.value !== OTHER_COUNTRY.value);
    const isOther = Boolean(value) && !isListed;
    const typed = value === OTHER_COUNTRY.value ? "" : value;

    return (
        <div className='flex flex-col gap-2'>
            <Select
                {...selectProps}
                options={options}
                value={isOther ? OTHER_COUNTRY.value : value}
                disabled={disabled}
                onChange={onChange}
            />
            {isOther && (
                <Input
                    variant={"secondary"}
                    placeholder='Escreva o nome do país'
                    aria-label='Nome do país'
                    maxLength={60}
                    value={typed}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.value || OTHER_COUNTRY.value)}
                    // Um nome que já está na lista ("angola") passa a ser esse país.
                    onBlur={() => {
                        if (typed.trim()) onChange(getTaxonomy().id(typed.trim(), ["country"]));
                    }}
                />
            )}
        </div>
    );
};
