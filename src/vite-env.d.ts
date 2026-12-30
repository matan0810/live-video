/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base address of the Cloudflare Worker API. Without it the only list is the published copy. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The version in package.json, injected at build time. */
declare const __APP_VERSION__: string;
/** When the site was built, in ms: it is published within minutes. */
declare const __BUILT_AT__: number;

/** The part of Trusted Types the site uses (not yet in TypeScript's DOM types). */
interface TrustedTypePolicyFactory {
  createPolicy(name: string, rules: { createScriptURL?: (input: string) => string }): unknown;
}

interface Window {
  readonly trustedTypes?: TrustedTypePolicyFactory;
}

/**
 * Chrome's automatic picture in picture: the browser calls this action when the viewer
 * switches tab while a video plays (not yet in TypeScript's DOM types).
 */
interface MediaSession {
  setActionHandler(action: 'enterpictureinpicture', handler: (() => void) | null): void;
}

/** Chrome's offer to install the site as an app (not yet in TypeScript's DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent;
}
