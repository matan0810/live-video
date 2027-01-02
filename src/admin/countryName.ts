const names = new Intl.DisplayNames(['he'], { type: 'region' });

/** Any country's name in Hebrew, also of one the site has no channel from. */
export const countryName = (code: string) => names.of(code) ?? code;
