export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-session-token, x-bot-secret',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function errorResponse(message: string, status = 400, code?: string): Response {
  return jsonResponse({ error: message, code }, status);
}

export function mapErrorStatus(code: string): number {
  if (code === 'ADMIN_FORBIDDEN' || code === 'USER_BLOCKED') {
    return 403;
  }
  if (
    code === 'UNAUTHORIZED' ||
    code === 'USER_NOT_FOUND' ||
    code.includes('SESSION') ||
    code.includes('EXPIRED') ||
    code.includes('SIGNATURE') ||
    code.includes('INIT_DATA') ||
    code.includes('AUTH_DATE') ||
    code.includes('USER_FIELD') ||
    code.includes('USER_JSON') ||
    code.includes('HASH_FORMAT')
  ) {
    return 401;
  }
  if (code === 'SERVER_ENV_MISSING' || code === 'INVALID_SIGNING_SECRET' || code === 'SETTINGS_MISSING') {
    return 500;
  }
  return 400;
}
