/** A logo's address: as given when it is on another site, otherwise among the site's files. */
export function logoUrl(logo: string) {
  return logo.startsWith('https://') ? logo : `${import.meta.env.BASE_URL}${logo}`;
}
