export * from '@shared/types/index';

export type AppScreen =
  | 'splash'
  | 'home'
  | 'feed'
  | 'send'
  | 'gifts'
  | 'opening'
  | 'cards'
  | 'profile'
  | 'settings'
  | 'admin';

export interface ApiErrorPayload {
  error: string;
  code?: string;
  status?: number;
}
