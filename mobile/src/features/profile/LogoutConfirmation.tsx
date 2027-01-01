import React, { useCallback, useState } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useT } from '../../i18n';
import { logout } from './logout';

export function useLogoutConfirmation() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const askLogout = useCallback(() => setOpen(true), []);
  const logoutDialog = (
    <ConfirmDialog
      visible={open}
      title={t.logoutConfirmTitle}
      message={t.logoutConfirmMessage}
      confirmLabel={t.logoutConfirm}
      destructive
      onConfirm={() => {
        setOpen(false);
        void logout();
      }}
      onCancel={() => setOpen(false)}
      testID="logout-dialog"
    />
  );
  return { askLogout, logoutDialog };
}
