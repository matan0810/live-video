import '@fontsource-variable/heebo';
import './install';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AccountProvider } from './account/AccountProvider';
import { finishSignIn } from './account/signIn';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ABOUT_HASH } from './hooks/useAboutAddress';
import { LanguageProvider } from './i18n/LanguageProvider';
import { clearOldStorage } from './oldStorage';
import { Root } from './Root';
import './styles/global.css';
import { applyTheme, storedTheme } from './theme';
import { installTrustedTypesPolicy } from './trustedTypes';

installTrustedTypesPolicy();
clearOldStorage();
// Before the first paint, so a light page never flashes dark.
applyTheme(storedTheme());

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

// Before anything reads the address: it may hold what came back from Google.
const finished = finishSignIn();

// The address is read once: moving between the site and the admin area reloads the page. The
// about window opens and closes over the site, whose address goes on being the site's.
const isSiteAddress = (href: string) => ['', ABOUT_HASH].includes(new URL(href).hash);
window.addEventListener('hashchange', ({ oldURL, newURL }) => {
  if (!isSiteAddress(oldURL) || !isSiteAddress(newURL)) window.location.reload();
});

// A saved copy of the site (public/sw.js): opens at once and on a weak connection. Only in
// the built site, so development always shows the current code.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => undefined);
  });
}

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <AccountProvider finished={finished}>
        <ErrorBoundary>
          <Root />
        </ErrorBoundary>
      </AccountProvider>
    </LanguageProvider>
  </StrictMode>,
);
