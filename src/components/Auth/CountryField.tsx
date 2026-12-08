"use client"

import { ComponentProps, useMemo } from "react";
import { getProfileCountryOptions, getTaxonomy } from "@/lib/taxonomy";
import { Select } from "../ui/select";

type CountryFieldProps = Omit<ComponentProps<typeof Select>, "options" | "value" | "onChange"> & {
    value: string;
    onChange: (value: string) => void;
};

/**
 * País de um perfil: só os da lista. Um país antigo escrito à mão continua
 * visível (no topo) até a pessoa escolher outro.
 */
export const CountryField: React.FC<CountryFieldProps> = ({ value, onChange, ...selectProps }) => {
    const options = useMemo(() => {
        const listed = getProfileCountryOptions();

        return value && !listed.some((option) => option.value === value)
            ? [{ label: getTaxonomy().label(value, ["country"]), value }, ...listed]
            : listed;
    }, [value]);

    return <Select {...selectProps} options={options} value={value} onChange={onChange} />;
};
