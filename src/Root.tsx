import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useIsAdminOpen } from './hooks/useAddress';
import { useQuietUnder } from './hooks/useQuietUnder';
import { useSettings } from './hooks/useSettings';
import { loadAdminPage } from './loadAdminPage';
import { SettingsContext } from './settings/context';
import { Site } from './Site';
import { SourcesProvider } from './sources/SourcesProvider';

const AdminPage = lazy(loadAdminPage);

/**
 * The site, or the admin area over it when the address says so. A site that was open stays,
 * out of sight, with the minutes it can be rewound by: picture in picture goes on, and anything
 * else that plays waits for the way back.
 */
export function Root() {
  const isAdmin = useIsAdminOpen();
  const settings = useSettings();
  const [hasSite, setHasSite] = useState(!isAdmin);
  if (!isAdmin && !hasSite) setHasSite(true);
  const siteRef = useRef<HTMLDivElement>(null);
  useQuietUnder(siteRef, isAdmin);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // A window left open there would still hold the whole page, though out of sight.
    if (isAdmin) siteRef.current?.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  }, [isAdmin]);

  return (
    <SettingsContext value={settings}>
      <SourcesProvider>
        {hasSite && (
          <div ref={siteRef} hidden={isAdmin}>
            <Site />
          </div>
        )}
        {isAdmin && (
          // Its own, so that what breaks here does not take the site under it along.
          <ErrorBoundary>
            <Suspense fallback={null}>
              <AdminPage />
            </Suspense>
          </ErrorBoundary>
        )}
      </SourcesProvider>
    </SettingsContext>
  );
}
