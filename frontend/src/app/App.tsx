import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { STARTER_GIFT_CATALOG } from '@shared/constants/index.js';
import type {
  AppSettings,
  CardTemplate,
  GiftCatalogItem,
  NotificationPreferences,
  Stocking,
  UserProfile,
} from '@shared/types/index.js';
import { SnowfallOverlay } from '@/components/illustrations/ChristmasArt';
import { BottomNav } from '@/components/ui/BottomNav';
import { ShareSheet } from '@/components/ui/ShareSheet';
import { ToastBanner } from '@/components/ui/UiPrimitives';
import { CardGeneratorPage } from '@/pages/CardGeneratorPage';
import { FeedPage } from '@/pages/FeedPage';
import { HomePage } from '@/pages/HomePage';
import { MyGiftsPage } from '@/pages/MyGiftsPage';
import { OpeningCeremonyPage } from '@/pages/OpeningCeremonyPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SendGiftPage } from '@/pages/SendGiftPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SplashPage } from '@/pages/SplashPage';
import { api, ApiError } from '@/services/api';
import {
  cleanupTelegramBackButton,
  configureTelegramBackButton,
  initTelegramMiniApp,
} from '@/telegram/sdk';
import type { AppScreen } from '@/types';

const LazyAdminRoutes = lazy(() =>
  import('@admin/index').then((m) => ({ default: m.AdminRoutes })),
);

export function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [statusMessage, setStatusMessage] = useState('Инициализация Telegram SDK...');
  const [authError, setAuthError] = useState<string | null>(null);
  const [requiresTelegram, setRequiresTelegram] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [stocking, setStocking] = useState<Stocking | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [catalog, setCatalog] = useState<GiftCatalogItem[]>(STARTER_GIFT_CATALOG);
  const [recipientToken, setRecipientToken] = useState<string | null>(null);
  const [recipientThreadsUsername, setRecipientThreadsUsername] = useState<string | null>(null);
  const [cardTemplate, setCardTemplate] = useState<CardTemplate>('waiting_gifts');
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const botUsername = (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined) ?? '';

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 2800);
    },
    [],
  );

  const bootstrap = useCallback(async () => {
    setScreen('splash');
    setAuthError(null);
    setRequiresTelegram(false);
    setStatusMessage('Проверка Telegram SDK...');

    const tg = initTelegramMiniApp();

    if (!tg.isTelegramEnv) {
      setRequiresTelegram(true);
      setAuthError(
        'Приложение работает внутри Telegram Mini Apps. Открой бота в Telegram, чтобы подтвердить профиль и открыть свой новогодний носок.',
      );
      return;
    }

    if (!api.isConfigured()) {
      setAuthError(
        'Сервер Supabase не настроен. Укажите VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в переменных окружения.',
      );
      return;
    }

    try {
      setStatusMessage('Проверка авторизации Telegram...');
      const session = await api.authenticateTelegram(tg.initData, tg.startParam);

      setStatusMessage('Загрузка твоего носка...');
      setUser(session.user);
      setStocking(session.stocking);
      setPreferences(session.preferences);
      setAppSettings(session.appSettings);

      void api
        .getGiftCatalog()
        .then((res) => {
          if (res.catalog.length > 0) setCatalog(res.catalog);
        })
        .catch(() => undefined);

      const wantsAdmin =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

      if (wantsAdmin && session.user.isAdmin) {
        setScreen('admin');
      } else if (tg.recipientToken) {
        setRecipientToken(tg.recipientToken);
        setRecipientThreadsUsername(null);
        setScreen('send');
      } else if (tg.recipientThreadsUsername) {
        setRecipientToken(null);
        setRecipientThreadsUsername(tg.recipientThreadsUsername);
        setScreen('send');
      } else {
        setScreen('home');
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Не удалось авторизоваться через Telegram. Попробуй открыть приложение заново.';
      setAuthError(message);
    }
  }, []);

  useEffect(() => {
    api.setAuthFailureHandler((status, code) => {
      setUser(null);
      setStocking(null);
      setScreen('splash');
      if (status === 403 && code === 'USER_BLOCKED') {
        setAuthError('Ваш аккаунт ограничен администратором.');
      } else {
        setAuthError('Сессия истекла. Нажмите «Попробовать снова», чтобы войти заново.');
      }
    });
    void bootstrap();
    return () => {
      api.setAuthFailureHandler(null);
    };
  }, [bootstrap]);

  // Telegram BackButton integration for nested screens
  const showBack =
    screen === 'settings' ||
    screen === 'opening' ||
    screen === 'send' ||
    screen === 'admin';

  const handleBack = useCallback(() => {
    if (screen === 'settings') setScreen('profile');
    else if (screen === 'opening') setScreen('gifts');
    else if (screen === 'send') {
      setRecipientToken(null);
      setRecipientThreadsUsername(null);
      setScreen('home');
    } else if (screen === 'admin') {
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        window.history.replaceState({}, '', '/');
      }
      setScreen('profile');
    }
  }, [screen]);

  useEffect(() => {
    configureTelegramBackButton(showBack, handleBack);
    return () => {
      cleanupTelegramBackButton(handleBack);
    };
  }, [showBack, handleBack]);

  // Refresh stocking counts when returning to home/gifts
  const refreshStocking = useCallback(async () => {
    if (!api.getSessionToken()) return;
    try {
      const res = await api.getMyStocking();
      setStocking(res.stocking);
      setAppSettings(res.appSettings);
    } catch {
      // Keep current state
    }
  }, []);

  const navigate = useCallback(
    (next: AppScreen) => {
      if (next === 'admin' && !user?.isAdmin) {
        showToast('Доступ запрещён', 'error');
        return;
      }
      if (next === 'home' || next === 'gifts') {
        void refreshStocking();
      }
      setScreen(next);
    },
    [refreshStocking, showToast, user?.isAdmin],
  );

  if (screen === 'splash' || !user || !stocking || !preferences || !appSettings) {
    return (
      <MotionConfig reducedMotion="user">
        <SplashPage
          statusMessage={statusMessage}
          errorMessage={authError}
          requiresTelegram={requiresTelegram}
          botUsername={botUsername}
          onRetry={() => void bootstrap()}
        />
      </MotionConfig>
    );
  }

  if (appSettings.maintenanceMode && !user.isAdmin) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen atelier-canvas flex items-center justify-center p-6 text-center">
          <div className="max-w-sm atelier-surface rounded-[22px] p-6 space-y-2.5">
            <span className="text-[11px] font-bold tracking-wide text-[#7C625D]">
              Новогоднее обновление
            </span>
            <h1 className="font-editorial font-extrabold text-2xl text-[#392B2A]">
              Плановое обновление
            </h1>
            <p className="text-xs text-[#7C625D] leading-relaxed">
              Приложение ненадолго закрыто на техническое обслуживание. Пожалуйста, загляните
              через несколько минут.
            </p>
          </div>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip atelier-canvas text-[#392B2A]">
        <SnowfallOverlay density="light" />
        <ToastBanner message={toast?.message ?? null} tone={toast?.tone} />

        <main className="relative z-10 mx-auto max-w-md px-4 safe-area-top">
          {screen === 'home' && (
            <HomePage
              user={user}
              stocking={stocking}
              appSettings={appSettings}
              onShare={() => setShareOpen(true)}
              onNavigate={navigate}
              onSendToThreads={(username) => {
                setRecipientToken(null);
                setRecipientThreadsUsername(username);
                setScreen('send');
              }}
            />
          )}

          {screen === 'feed' && (
            <FeedPage
              appSettings={appSettings}
              onSendToThreads={(username) => {
                setRecipientToken(null);
                setRecipientThreadsUsername(username);
                setScreen('send');
              }}
              onNotify={showToast}
            />
          )}

          {screen === 'send' && (recipientToken || recipientThreadsUsername) && (
            <SendGiftPage
              recipientToken={recipientToken ?? undefined}
              threadsUsername={recipientThreadsUsername ?? undefined}
              catalog={catalog}
              onDoneGoHome={() => {
                setRecipientToken(null);
                setRecipientThreadsUsername(null);
                navigate('home');
              }}
              onNotify={showToast}
            />
          )}

          {screen === 'gifts' && (
            <MyGiftsPage
              onOpenCeremony={() => navigate('opening')}
              onNotify={showToast}
            />
          )}

          {screen === 'opening' && (
            <OpeningCeremonyPage
              stocking={stocking}
              onBack={() => navigate('gifts')}
              onCreateThankYouCard={() => {
                setCardTemplate('thank_you');
                navigate('cards');
              }}
              onNotify={showToast}
            />
          )}

          {screen === 'cards' && (
            <CardGeneratorPage
              user={user}
              stocking={stocking}
              initialTemplate={cardTemplate}
              onNotify={showToast}
            />
          )}

          {screen === 'profile' && (
            <ProfilePage
              user={user}
              stocking={stocking}
              preferences={preferences}
              onUserUpdated={setUser}
              onStockingUpdated={setStocking}
              onPreferencesUpdated={setPreferences}
              onRefreshStocking={() => void refreshStocking()}
              onOpenSettings={() => navigate('settings')}
              onOpenCards={() => navigate('cards')}
              onOpenAdmin={() => navigate('admin')}
              onNotify={showToast}
            />
          )}

          {screen === 'settings' && (
            <SettingsPage
              user={user}
              stocking={stocking}
              preferences={preferences}
              onBack={() => navigate('profile')}
              onUserUpdated={setUser}
              onStockingUpdated={setStocking}
              onPreferencesUpdated={setPreferences}
              onAccountDeleted={() => {
                setUser(null);
                setStocking(null);
                setScreen('splash');
                setAuthError('Аккаунт удалён. Ты всегда можешь создать новый носок через Telegram.');
              }}
              onNotify={showToast}
            />
          )}

          {screen === 'admin' && user.isAdmin && (
            <Suspense
              fallback={
                <div className="py-12 text-center text-xs font-ui font-semibold text-[#672D3D]">
                  Загрузка панели управления...
                </div>
              }
            >
              <LazyAdminRoutes
                onExit={() => navigate('profile')}
                onNotify={showToast}
              />
            </Suspense>
          )}
        </main>

        {screen !== 'send' && screen !== 'opening' && screen !== 'admin' && (
          <BottomNav
            currentScreen={screen}
            giftCount={stocking.giftCount}
            onNavigate={navigate}
          />
        )}

        <ShareSheet
          open={shareOpen}
          shareUrl={stocking.shareUrl}
          onClose={() => setShareOpen(false)}
          onCopied={() => {
            showToast('Скопировано в буфер обмена', 'success');
            void api.trackLinkCopied();
          }}
          onOpenCardGenerator={() => {
            setCardTemplate('waiting_gifts');
            navigate('cards');
          }}
        />
      </div>
    </MotionConfig>
  );
}
