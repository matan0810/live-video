/** The privacy page itself: its address, and the one place its words are. */
export const PRIVACY_PAGE = `${import.meta.env.BASE_URL}privacy.html`;

const TIMEOUT_MS = 10_000;

/**
 * The page as a document, for the window that shows it. Asked for this way because the browser
 * reads it by itself, with no script run: turning text into HTML is what the site's policy
 * refuses (src/trustedTypes.ts).
 */
export function loadPrivacyPage(): Promise<Document> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const fail = () => reject(new Error('The privacy page did not load'));
    request.open('GET', PRIVACY_PAGE);
    request.responseType = 'document';
    request.timeout = TIMEOUT_MS;
    request.onload = () => {
      const page = request.responseXML;
      if (request.status === 200 && page?.querySelector('main')) resolve(page);
      else fail();
    };
    request.onerror = fail;
    request.ontimeout = fail;
    request.send();
  });
}
