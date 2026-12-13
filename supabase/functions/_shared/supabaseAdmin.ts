import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { verifySessionToken } from './telegramAuth.ts';

export function getEnv(name: string): string {
  const val = Deno.env.get(name)?.trim() ?? '';
  return val;
}

export function getServiceClient(): SupabaseClient {
  const url = getEnv('SUPABASE_URL');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRoleKey) {
    throw new Error('SERVER_ENV_MISSING');
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface AuthenticatedContext {
  userId: string;
  telegramId: number;
  isAdmin: boolean;
  adminRole: string | null;
}

export async function requireAuthenticatedContext(
  req: Request,
  supabase: SupabaseClient,
): Promise<AuthenticatedContext> {
  const token = req.headers.get('x-session-token') ?? '';
  const signingSecret = getEnv('SESSION_SIGNING_SECRET');
  const payload = await verifySessionToken(token, signingSecret);

  const { data: userRow, error: userErr } = await supabase
    .from('users')
    .select('id, telegram_id, is_blocked, deleted_at')
    .eq('id', payload.userId)
    .maybeSingle();

  if (userErr || !userRow || userRow.deleted_at) {
    throw new Error('USER_NOT_FOUND');
  }
  if (userRow.is_blocked) {
    throw new Error('USER_BLOCKED');
  }

  const { data: blockedRow } = await supabase
    .from('blocked_users')
    .select('id')
    .eq('user_id', userRow.id)
    .maybeSingle();

  if (blockedRow) {
    throw new Error('USER_BLOCKED');
  }

  const { data: adminRow } = await supabase
    .from('admins')
    .select('role')
    .eq('user_id', userRow.id)
    .maybeSingle();

  return {
    userId: userRow.id as string,
    telegramId: Number(userRow.telegram_id),
    isAdmin: Boolean(adminRow),
    adminRole: (adminRow?.role as string | undefined) ?? null,
  };
}

export async function requireAdminContext(
  req: Request,
  supabase: SupabaseClient,
): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedContext(req, supabase);
  if (!ctx.isAdmin) {
    throw new Error('ADMIN_FORBIDDEN');
  }
  return ctx;
}
