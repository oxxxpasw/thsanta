import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { STARTER_GIFT_CATALOG } from '@shared/constants/index.js';
import { BottomNav } from '@/components/ui/BottomNav';
import { FeedPage } from '@/pages/FeedPage';
import { HomePage } from '@/pages/HomePage';
import { MyGiftsPage } from '@/pages/MyGiftsPage';
import { OpeningCeremonyPage } from '@/pages/OpeningCeremonyPage';
import { SendGiftPage } from '@/pages/SendGiftPage';
import { SplashPage } from '@/pages/SplashPage';
import { api, ApiError } from '@/services/api';
import { AdminRoutes } from '@admin/dashboard/AdminRoutes';

describe('Secret Stocking UI screens', () => {
  const sampleUser = {
    id: 'user-1',
    telegramId: 1001,
    username: 'alisa',
    firstName: 'Алиса',
    lastName: null,
    displayName: 'Алиса',
    avatarUrl: null,
    threadsUsername: null,
    showRecipientName: true,
    isBlocked: false,
    isAdmin: false,
    createdAt: '2026-12-01T00:00:00Z',
  };

  const sampleStocking = {
    id: 'stocking-1',
    userId: 'user-1',
    shareToken: 'tok_abcdefghijklmnop',
    shareUrl: 'https://t.me/SecretStockingBot?startapp=santa_tok_abcdefghijklmnop',
    isAcceptingGifts: true,
    themeVariant: 'classic' as const,
    giftCount: 3,
    openedAt: null,
    createdAt: '2026-12-01T00:00:00Z',
  };

  const sampleSettings = {
    openingAt: '2026-12-31T12:00:00Z',
    submissionClosesAt: '2026-12-30T23:59:00Z',
    globalAcceptingGifts: true,
    maintenanceMode: false,
    notificationsEnabled: true,
    maxGiftsPerHour: 10,
    maxReportsPerDay: 10,
    maxCardsPerHour: 10,
  };

  it('shows honest Telegram prompt on SplashPage when opened outside Telegram', () => {
    const onRetry = vi.fn();
    render(
      <SplashPage
        statusMessage="Проверка..."
        errorMessage="Откройте в Telegram"
        requiresTelegram
        botUsername="SecretStockingBot"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText(/Открой через Telegram/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /SecretStockingBot/i })).toBeInTheDocument();
  });

  it('renders HomePage with gift count, countdown, and action buttons without revealing messages', () => {
    const onShare = vi.fn();
    const onNavigate = vi.fn();
    render(
      <HomePage
        user={sampleUser}
        stocking={sampleStocking}
        appSettings={sampleSettings}
        onShare={onShare}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/Привет, Алиса!/i)).toBeInTheDocument();
    expect(screen.getByText(/В носке 3 подарка/i)).toBeInTheDocument();
    expect(screen.getByText(/Пожелания надёжно запечатаны до 31 декабря/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Поделиться носком/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Создать открытку/i })).toBeInTheDocument();
  });

  it('forbids sending a gift to own stocking on SendGiftPage', async () => {
    vi.spyOn(api, 'resolveRecipientStocking').mockResolvedValueOnce({
      isOwnStocking: true,
      recipient: {
        stockingId: sampleStocking.id,
        shareToken: sampleStocking.shareToken,
        recipientDisplayName: 'Алиса',
        showRecipientName: true,
        isAcceptingGifts: true,
        submissionOpen: true,
        themeVariant: 'classic',
        giftCount: 3,
      },
      appSettings: sampleSettings,
    });

    render(
      <SendGiftPage
        recipientToken={sampleStocking.shareToken}
        catalog={STARTER_GIFT_CATALOG}
        onDoneGoHome={vi.fn()}
        onNotify={vi.fn()}
      />,
    );

    expect(await screen.findByText(/Это твой собственный носок/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Отправить в носок/i })).not.toBeInTheDocument();
  });

  it('allows selecting a gift, writing a wish, and submitting anonymously on SendGiftPage', async () => {
    vi.spyOn(api, 'resolveRecipientStocking').mockResolvedValueOnce({
      isOwnStocking: false,
      recipient: {
        stockingId: 'other-stocking',
        shareToken: 'other_token_12345678',
        recipientDisplayName: 'Борис',
        showRecipientName: true,
        isAcceptingGifts: true,
        submissionOpen: true,
        themeVariant: 'deer',
        giftCount: 1,
      },
      appSettings: sampleSettings,
    });
    const sendSpy = vi.spyOn(api, 'sendGift').mockResolvedValueOnce({
      giftId: 'gift-new',
      sealed: true,
      recipientGiftCount: 2,
    });

    render(
      <SendGiftPage
        recipientToken="other_token_12345678"
        catalog={STARTER_GIFT_CATALOG}
        onDoneGoHome={vi.fn()}
        onNotify={vi.fn()}
      />,
    );

    expect(await screen.findByText(/Для Борис/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Тепло/i }));
    await userEvent.type(screen.getByLabelText(/Напиши тёплое пожелание/i), 'С наступающим! 🎄');
    await userEvent.click(screen.getByRole('button', { name: /Отправить в носок/i }));

    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText(/Подарок запечатан и доставлен/i)).toBeInTheDocument();
  });

  it('keeps wishes sealed on MyGiftsPage before opening date and reveals anonymous label after opening', async () => {
    vi.spyOn(api, 'getMyGifts').mockResolvedValueOnce({
      gifts: [],
      sealedCount: 4,
      isOpenedPeriod: false,
      openingAt: '2026-12-31T12:00:00Z',
    });

    const { unmount } = render(
      <MyGiftsPage onOpenCeremony={vi.fn()} onNotify={vi.fn()} />,
    );
    expect(await screen.findByText(/Запечатано: 4 подарка/i)).toBeInTheDocument();
    unmount();

    vi.spyOn(api, 'getMyGifts').mockResolvedValueOnce({
      gifts: [
        {
          id: 'g1',
          giftCatalogId: STARTER_GIFT_CATALOG[0]!.id,
          giftSlug: 'surprise',
          giftTitle: 'Сюрприз',
          giftEmoji: '🎁',
          giftAccentColor: '#D94B55',
          message: 'Будь счастлив!',
          isAnonymous: true,
          senderDisplayName: 'Твой тайный Санта',
          isOpened: true,
          isHidden: false,
          createdAt: '2026-12-20T00:00:00Z',
        },
      ],
      sealedCount: 1,
      isOpenedPeriod: true,
      openingAt: '2026-12-10T12:00:00Z',
    });

    render(<MyGiftsPage onOpenCeremony={vi.fn()} onNotify={vi.fn()} />);
    expect(await screen.findByText('Твой тайный Санта')).toBeInTheDocument();
    expect(screen.getByText('Будь счастлив!')).toBeInTheDocument();
  });

  it('runs OpeningCeremonyPage and shows finale message', async () => {
    vi.spyOn(api, 'startOpeningCeremony').mockResolvedValueOnce({
      stocking: { ...sampleStocking, openedAt: '2026-12-31T12:00:00Z' },
      gifts: [
        {
          id: 'g1',
          giftCatalogId: STARTER_GIFT_CATALOG[1]!.id,
          giftSlug: 'warmth',
          giftTitle: 'Тепло',
          giftEmoji: '❤️',
          giftAccentColor: '#D94B55',
          message: 'Много радости в 2027!',
          isAnonymous: true,
          senderDisplayName: 'Твой тайный Санта',
          isOpened: false,
          isHidden: false,
          createdAt: '2026-12-20T00:00:00Z',
        },
      ],
      openingAt: '2026-12-31T12:00:00Z',
    });
    vi.spyOn(api, 'markGiftOpened').mockResolvedValueOnce({ opened: true });

    render(
      <OpeningCeremonyPage
        stocking={sampleStocking}
        onBack={vi.fn()}
        onCreateThankYouCard={vi.fn()}
        onNotify={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Открыть подарки/i }));
    expect(await screen.findByText('Много радости в 2027!', {}, { timeout: 3000 })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Завершить просмотр/i }));
    expect(
      await screen.findByText(/Вот сколько тепла тебе подарили в этом году/i),
    ).toBeInTheDocument();
  });

  it('denies AdminRoutes access when server returns 403 ADMIN_FORBIDDEN', async () => {
    vi.spyOn(api, 'getAdminDashboard').mockRejectedValueOnce(
      new ApiError('Доступ к панели администратора отклонён', 403, 'ADMIN_FORBIDDEN'),
    );

    render(<AdminRoutes onExit={vi.fn()} onNotify={vi.fn()} />);
    expect(
      await screen.findByText(/Доступ к панели администратора отклонён/i),
    ).toBeInTheDocument();
  });

  it('allows searching a Threads user on HomePage and sending a gift via SendGiftPage', async () => {
    const onSendToThreads = vi.fn();
    render(
      <HomePage
        user={sampleUser}
        stocking={sampleStocking}
        appSettings={sampleSettings}
        onShare={vi.fn()}
        onNavigate={vi.fn()}
        onSendToThreads={onSendToThreads}
      />,
    );

    await userEvent.type(screen.getByLabelText(/Username в Threads/i), '@usemikehelp');
    await userEvent.click(screen.getByRole('button', { name: /Найти/i }));
    expect(onSendToThreads).toHaveBeenCalledWith('usemikehelp');

    vi.spyOn(api, 'resolveThreadsRecipient').mockResolvedValueOnce({
      isOwnStocking: false,
      recipient: {
        stockingId: null,
        shareToken: null,
        threadsUsername: 'usemikehelp',
        recipientDisplayName: '@usemikehelp',
        showRecipientName: true,
        isAcceptingGifts: true,
        submissionOpen: true,
        themeVariant: 'classic',
        giftCount: 0,
      },
      appSettings: sampleSettings,
    });
    vi.spyOn(api, 'lookupThreadsProfile').mockResolvedValueOnce({
      exists: true,
      username: 'usemikehelp',
      displayName: 'Mike',
      avatar: 'https://example.vercel.app/api/threads/avatar?proxy=1&url=https%3A%2F%2Fscontent.cdninstagram.com%2Fa.jpg',
      rawAvatarUrl: 'https://scontent.cdninstagram.com/a.jpg',
    });
    const sendSpy = vi.spyOn(api, 'sendGift').mockResolvedValueOnce({
      giftId: 'gift-threads-1',
      sealed: true,
      recipientGiftCount: 1,
    });

    render(
      <SendGiftPage
        threadsUsername="usemikehelp"
        catalog={STARTER_GIFT_CATALOG}
        onDoneGoHome={vi.fn()}
        onNotify={vi.fn()}
      />,
    );

    expect(await screen.findByText('Mike (@usemikehelp)')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Напиши тёплое пожелание/i), 'Привет из Threads! 🎄');
    await userEvent.click(screen.getByRole('button', { name: /Отправить в носок/i }));

    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          threadsUsername: 'usemikehelp',
          threadsAvatarUrl: 'https://scontent.cdninstagram.com/a.jpg',
          message: 'Привет из Threads! 🎄',
        }),
      );
    });
    expect(await screen.findByText(/Подарок запечатан и доставлен/i)).toBeInTheDocument();
  });

  it('renders FeedPage with total count only before Dec 31 and revealed gifts after opening date', async () => {
    vi.spyOn(api, 'getGiftFeed').mockResolvedValueOnce({
      totalCount: 14,
      isOpenedPeriod: false,
      openingAt: '2026-12-31T12:00:00Z',
      items: [],
    });

    const { unmount } = render(
      <FeedPage
        appSettings={sampleSettings}
        onSendToThreads={vi.fn()}
        onNotify={vi.fn()}
      />,
    );
    expect(await screen.findByText('14')).toBeInTheDocument();
    expect(screen.getByText(/подарков отправлено всем пользователям/i)).toBeInTheDocument();
    expect(screen.queryByText(/Для @usemikehelp/i)).not.toBeInTheDocument();
    unmount();

    vi.spyOn(api, 'getGiftFeed').mockResolvedValueOnce({
      totalCount: 1,
      isOpenedPeriod: true,
      openingAt: '2026-12-10T12:00:00Z',
      items: [
        {
          id: 'f2',
          giftSlug: 'snowflake',
          giftTitle: 'Снежинка',
          giftAccentColor: '#36704B',
          recipientLabel: 'Алиса',
          recipientThreadsUsername: null,
          recipientAvatarUrl: null,
          senderDisplayName: 'Тайный Санта',
          isAnonymous: true,
          message: 'Счастья в новом году!',
          isSealed: false,
          createdAt: '2026-12-20T10:00:00Z',
        },
      ],
    });

    render(
      <FeedPage
        appSettings={sampleSettings}
        onSendToThreads={vi.fn()}
        onNotify={vi.fn()}
      />,
    );
    expect(await screen.findByText('Счастья в новом году!')).toBeInTheDocument();
    expect(screen.getByText(/От: Тайный Санта/i)).toBeInTheDocument();
  });

  it('renders BottomNav with 3 tabs (Главная, Лента, Профиль) without Мои подарки tab', () => {
    render(<BottomNav currentScreen="home" onNavigate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Главная' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Лента' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Профиль' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Подарки/i })).not.toBeInTheDocument();
  });
});
