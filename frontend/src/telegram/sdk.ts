import { init, miniApp, viewport, backButton, mainButton, themeParams, swipeBehavior } from '@telegram-apps/sdk-react';
import { parseStartAppParam, parseStartAppThreadsParam } from '@shared/constants/index.js';

export type TelegramPlatform = 'ios' | 'android' | 'tdesktop' | 'macos' | 'weba' | 'webk' | 'unknown';

export interface TelegramWebAppLike {
  initData?: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  platform?: string;
  version?: string;
  themeParams?: Record<string, string>;
  safeAreaInset?: { top?: number; bottom?: number };
  contentSafeAreaInset?: { top?: number; bottom?: number };
  ready?: () => void;
  expand?: () => void;
  disableVerticalSwipes?: () => void;
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged?: () => void;
  };
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  MainButton?: {
    setText: (text: string) => void;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    showProgress: (leaveActive?: boolean) => void;
    hideProgress: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
    color?: string;
    textColor?: string;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppLike;
    };
  }
}

export interface TelegramContextInfo {
  isTelegramEnv: boolean;
  initData: string;
  platform: TelegramPlatform;
  startParam: string | null;
  recipientToken: string | null;
  recipientThreadsUsername: string | null;
  colorScheme: 'light' | 'dark';
}

let sdkInitialized = false;

function getRawWebApp(): TelegramWebAppLike | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.Telegram?.WebApp;
}

export function initTelegramMiniApp(): TelegramContextInfo {
  const webApp = getRawWebApp();
  const urlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

  if (!sdkInitialized) {
    sdkInitialized = true;
    try {
      init();
      if (miniApp.mountSync.isAvailable()) {
        miniApp.mountSync();
      }
      if (miniApp.ready.isAvailable()) {
        miniApp.ready();
      }
      if (viewport.mount.isAvailable()) {
        void viewport.mount().then(() => {
          if (viewport.expand.isAvailable()) {
            viewport.expand();
          }
        });
      }
      if (themeParams.mountSync.isAvailable()) {
        themeParams.mountSync();
      }
      if (backButton.mount.isAvailable()) {
        backButton.mount();
      }
      if (mainButton.mount.isAvailable()) {
        mainButton.mount();
      }
      if (swipeBehavior.mount.isAvailable()) {
        swipeBehavior.mount();
      }
      if (swipeBehavior.disableVertical.isAvailable()) {
        swipeBehavior.disableVertical();
      }
    } catch {
      // Outside native Telegram WebView or partial bridge — fallback to window.Telegram.WebApp
    }
  }

  try {
    webApp?.ready?.();
    webApp?.expand?.();
    webApp?.disableVerticalSwipes?.();
  } catch {
    // Ignore non-Telegram browser errors
  }

  // Apply Telegram safe area insets if provided
  if (typeof document !== 'undefined' && webApp) {
    const root = document.documentElement;
    if (webApp.safeAreaInset?.top !== undefined) {
      root.style.setProperty('--tg-safe-top', `${webApp.safeAreaInset.top}px`);
    }
    if (webApp.safeAreaInset?.bottom !== undefined) {
      root.style.setProperty('--tg-safe-bottom', `${webApp.safeAreaInset.bottom}px`);
    }
    if (webApp.contentSafeAreaInset?.top !== undefined) {
      root.style.setProperty('--tg-content-safe-top', `${webApp.contentSafeAreaInset.top}px`);
    }
    if (webApp.contentSafeAreaInset?.bottom !== undefined) {
      root.style.setProperty('--tg-content-safe-bottom', `${webApp.contentSafeAreaInset.bottom}px`);
    }
  }

  const initDataFromHash =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.hash.replace(/^#/, '')).get('tgWebAppData') ?? ''
      : '';

  const initData = webApp?.initData || initDataFromHash || '';
  const startParam =
    webApp?.initDataUnsafe?.start_param ??
    urlParams.get('tgWebAppStartParam') ??
    urlParams.get('startapp') ??
    null;

  const platform = normalizePlatform(webApp?.platform);
  const isTelegramEnv = Boolean(initData && initData.includes('hash='));

  return {
    isTelegramEnv,
    initData,
    platform,
    startParam,
    recipientToken: parseStartAppParam(startParam),
    recipientThreadsUsername: parseStartAppThreadsParam(startParam),
    colorScheme: 'light',
  };
}

function normalizePlatform(raw?: string): TelegramPlatform {
  switch (raw) {
    case 'ios':
    case 'android':
    case 'tdesktop':
    case 'macos':
    case 'weba':
    case 'webk':
      return raw;
    default:
      return 'unknown';
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' | 'error' = 'light'): void {
  const haptic = getRawWebApp()?.HapticFeedback;
  if (!haptic) return;
  try {
    if (type === 'success' || type === 'warning' || type === 'error') {
      haptic.notificationOccurred?.(type);
    } else {
      haptic.impactOccurred?.(type);
    }
  } catch {
    // Ignore unsupported platform haptic errors
  }
}

export function shareViaTelegram(shareUrl: string, text: string): boolean {
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`;
  const webApp = getRawWebApp();
  if (webApp?.openTelegramLink) {
    webApp.openTelegramLink(telegramShareUrl);
    return true;
  }
  if (typeof window !== 'undefined') {
    window.open(telegramShareUrl, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

export function configureTelegramBackButton(visible: boolean, onBack: () => void): void {
  const webApp = getRawWebApp();
  if (typeof window === 'undefined') return;
  try {
    if (backButton.isSupported() && backButton.isMounted()) {
      if (visible) {
        backButton.show();
        backButton.onClick(onBack);
      } else {
        backButton.hide();
      }
      return;
    }
  } catch {
    // Fallback to raw WebApp
  }

  if (webApp?.BackButton) {
    if (visible) {
      webApp.BackButton.show();
      webApp.BackButton.onClick(onBack);
    } else {
      webApp.BackButton.hide();
    }
  }
}

export function cleanupTelegramBackButton(onBack: () => void): void {
  const webApp = getRawWebApp();
  try {
    if (backButton.isSupported() && backButton.isMounted()) {
      backButton.offClick(onBack);
      backButton.hide();
    }
  } catch {
    // Ignore
  }
  try {
    webApp?.BackButton?.offClick(onBack);
    webApp?.BackButton?.hide();
  } catch {
    // Ignore
  }
}

export function syncTelegramMainButton(options: {
  visible: boolean;
  text?: string;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
}): () => void {
  const webApp = getRawWebApp();
  const handler = options.onClick;

  if (webApp?.MainButton) {
    const mb = webApp.MainButton;
    if (options.visible && options.text) {
      mb.color = '#D94B55';
      mb.textColor = '#FFF7EF';
      mb.setText(options.text);
      if (options.disabled) mb.disable();
      else mb.enable();
      if (options.loading) mb.showProgress(false);
      else mb.hideProgress();
      if (handler) mb.onClick(handler);
      mb.show();
    } else {
      mb.hideProgress();
      mb.hide();
    }
    return () => {
      if (handler) mb.offClick(handler);
      mb.hideProgress();
      mb.hide();
    };
  }

  return () => {};
}
