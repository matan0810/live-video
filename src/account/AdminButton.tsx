import { useEffect } from 'react';
import { ADMIN_HASH } from '../adminHash';
import { IconButton } from '../components/IconButton';
import { AdminIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { loadAdminPage } from '../loadAdminPage';
import { openOver } from '../siteAddress';

/** The way to the admin area, for an admin alone. */
export function AdminButton() {
  const { t } = useI18n();
  // On its way before the press. One that fails is asked for again then.
  useEffect(() => {
    loadAdminPage().catch(() => undefined);
  }, []);
  return (
    <IconButton label={t.adminArea} onClick={() => openOver(ADMIN_HASH)}>
      <AdminIcon />
    </IconButton>
  );
}
