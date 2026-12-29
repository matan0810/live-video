import { useState } from 'react';
import { Dialog } from '../components/Dialog';
import { useI18n } from '../i18n/context';
import { useAccount } from './context';
import { GoogleSignIn } from './GoogleSignIn';

interface SignInDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

/** The way in. Back from Google without having signed in it is open, saying why. */
export function SignInDialog({ isOpen, onClose }: SignInDialogProps) {
  const { t } = useI18n();
  const { problem } = useAccount();
  const [seenProblem, setSeenProblem] = useState<typeof problem>(null);
  const hasNews = problem !== null && problem !== seenProblem;
  return (
    <Dialog
      isOpen={isOpen || hasNews}
      onClose={() => {
        setSeenProblem(problem);
        onClose();
      }}
      title={t.signIn}
      isNarrow
    >
      <GoogleSignIn />
    </Dialog>
  );
}
