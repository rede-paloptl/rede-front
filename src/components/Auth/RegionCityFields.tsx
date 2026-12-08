"use client"

import { ComponentProps, useMemo, useState } from "react";
import { DIASPORA, getProfileCityOptions, getProfileRegionOf, getProfileRegionOptions, getTaxonomy, isDiaspora } from "@/lib/taxonomy";
import { Select } from "../ui/select";

type SelectExtras = Omit<ComponentProps<typeof Select>, "options" | "value" | "onChange" | "placeholder" | "disabled">;

type RegionCityFieldsProps = {
    country: string;
    city: string;
    disabled?: boolean;
    onCityChange: (value: string) => void;
    /** Desenha cada campo (rótulo + controlo) como o formulário que o usa. */
    renderField: (label: string, control: React.ReactNode) => React.ReactNode;
    selectProps?: SelectExtras;
};

/**
 * Região e Localidade/Cidade de um perfil. A região só ajuda a escolher (não é
 * gravada: sai da cidade); "Diáspora" é a primeira de ambas as listas.
 */
export const RegionCityFields: React.FC<RegionCityFieldsProps> = ({ country, city, disabled, onCityChange, renderField, selectProps }) => {
    // Parte da cidade gravada; volta ao início quando o país muda.
    const [regionState, setRegionState] = useState({ country, region: getProfileRegionOf(city) });
    const region = regionState.country === country ? regionState.region : getProfileRegionOf(city);

    const regionOptions = getProfileRegionOptions(country);

    // Uma cidade gravada que entretanto saiu da lista continua visível.
    const cityOptions = useMemo(() => {
        const options = getProfileCityOptions(country, region);

        return city && !options.some((option) => option.value === city)
            ? [{ label: getTaxonomy().label(city, ["city"]), value: city }, ...options]
            : options;
    }, [country, region, city]);

    const handleRegionChange = (value: string) => {
        setRegionState({ country, region: value });

        if (isDiaspora(value)) {
            onCityChange(DIASPORA.value);
            return;
        }

        // A cidade escolhida só fica se pertencer à nova região.
        const stillInside = getProfileCityOptions(country, value).some((option) => option.value === city);
        if (!stillInside || isDiaspora(city)) onCityChange("");
    };

    const handleCityChange = (value: string) => {
        const cityRegion = getProfileRegionOf(value);
        if (cityRegion) setRegionState({ country, region: cityRegion });
        onCityChange(value);
    };

    const noCountry = !country;

    return (
        <>
            {renderField(
                "Região",
                <Select
                    variant="secondary"
                    {...selectProps}
                    options={regionOptions}
                    value={region}
                    placeholder={noCountry ? "Selecione o país primeiro" : "Selecione a região"}
                    disabled={disabled || noCountry}
                    onChange={handleRegionChange}
                />,
            )}
            {renderField(
                "Localidade/Cidade",
                <Select
                    variant="secondary"
                    {...selectProps}
                    options={cityOptions}
                    value={city}
                    placeholder={noCountry ? "Selecione o país primeiro" : "Selecione a localidade"}
                    disabled={disabled || noCountry}
                    onChange={handleCityChange}
                />,
            )}
        </>
    );
};
