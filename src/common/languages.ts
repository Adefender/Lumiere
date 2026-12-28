import i18n from 'i18next';
import langs from 'langs';

const all = langs.all().map((lang) => ({
    ...lang,
    code: lang['2'],
    label: lang.local,
    alpha2: lang['1'],
    alpha3: [lang['2'], lang['2B'], lang['2T'], lang['3']],
    ietf: lang['ietf'],
}));

const find = (code: string) => {
    return all.find(({ alpha2, alpha3, ietf }) => [alpha2, ...alpha3, ietf].includes(code));
};

const toCode = (code: string) => {
    const language = find(code);
    return language?.[2] ?? code;
};

// Codes that name a regional variant, which the two-letter code would lose.
const REGIONAL_CODES: Record<string, string> = {
    pob: 'pt-BR',
    spl: 'es-419',
    spn: 'es-419',
};

const displayNames: Record<string, Intl.DisplayNames> = {};

/** The name of a language in the language of the interface, such as "Japanese", or else in English. */
const translatedName = (code: string) => {
    const locale = i18n.language || 'en-US';
    const englishName: string | null = find(code)?.name ?? null;
    const tag = REGIONAL_CODES[code] ?? (code.includes('-') ? code : find(code)?.alpha2 || code);

    try {
        displayNames[locale] ??= new Intl.DisplayNames([locale, 'en-US'], { type: 'language', fallback: 'none' });
        const name = displayNames[locale].of(tag);
        return name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : englishName;
    } catch {
        return englishName;
    }
};

const label = (code: string) => {
    const language = find(code);
    return language ? translatedName(code) ?? language.label : code;
};

/** The translated name with the language's own one, for lists to choose from: "Japanese (日本語)". */
const fullLabel = (code: string, nativeName: string) => {
    const name = translatedName(code);
    if (!name) return nativeName;

    const native = nativeName.replace(/\s*[(（].*$/, '');
    if (name.toLocaleLowerCase() === native.toLocaleLowerCase()) return name;
    return name.includes('(') ? `${name} · ${native}` : `${name} (${native})`;
};

export {
    all,
    find,
    toCode,
    label,
    translatedName,
    fullLabel,
};
