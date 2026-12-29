import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useIsAdminOpen } from './hooks/useAddress';
import { Site } from './Site';

// The admin area is a separate chunk, so viewers never download it.
const AdminPage = lazy(() => import('./admin/AdminPage'));

/**
 * The site, or the admin area over it when the address says so. A site that was open stays,
 * out of sight, so that what plays goes on: its sound, picture in picture and the past minutes.
 */
export function Root() {
  const isAdmin = useIsAdminOpen();
  const [hasSite, setHasSite] = useState(!isAdmin);
  if (!isAdmin && !hasSite) setHasSite(true);
  const siteRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // A window left open there would still hold the whole page, though out of sight.
    if (isAdmin) siteRef.current?.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  }, [isAdmin]);

  return (
    <>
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
    </>
  );
}
