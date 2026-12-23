import { createContext, useContext } from 'react';
import type { SignInProblem } from '../../shared/account';
import type { SignedIn } from './account';

export interface AccountState {
  account: SignedIn | null;
  /** Why signing in did not work, when it was just tried. */
  problem: SignInProblem | null;
  /** Back from Google, the session is on its way. */
  isFinishing: boolean;
  /** Ends the session on this browser; the account stays. */
  signOut: () => void;
  /** Deletes the account on every device; rejects when the server could not be reached. */
  deleteAccount: () => Promise<void>;
}

export const AccountContext = createContext<AccountState>({
  account: null,
  problem: null,
  isFinishing: false,
  signOut: () => undefined,
  deleteAccount: async () => undefined,
});

export function useAccount() {
  return useContext(AccountContext);
}
