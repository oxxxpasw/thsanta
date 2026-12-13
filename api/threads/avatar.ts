import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson, SlidingWindowRateLimiter } from '../_lib/security.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const USERNAME_REGEX = /^[a-z0-9._]{1,30}$/;

const ALLOWED_EXACT_OR_SUFFIX_DOMAINS = ['cdninstagram.com', 'fbcdn.net'];

export function normalizeThreadsUsername(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().replace(/^@+/, '').trim().toLowerCase();
  return USERNAME_REGEX.test(clean) ? clean : null;
}

/**
 * Strict SSRF protection: only HTTPS URLs hosted on *.cdninstagram.com or *.fbcdn.net
 * (never substring matching like evil-fbcdn.net.attacker.com).
 */
export function isAllowedThreadsImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_EXACT_OR_SUFFIX_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
  } catch {
    return false;
  }
}

export interface ThreadsProfileParsed {
  exists: boolean;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\u00a0/g, ' ');
}

export function parseThreadsProfileHtml(
  html: string,
  username: string,
  statusCode: number,
  finalUrl = '',
): ThreadsProfileParsed {
  if (!html || html.length < 100) {
    return { exists: false, username, displayName: null, avatarUrl: null };
  }
  if (finalUrl && (finalUrl.includes('login') || finalUrl.includes('accounts'))) {
    return { exists: false, username, displayName: null, avatarUrl: null };
  }
  if (html.includes('loginPage') || html.includes('Page not found') || statusCode === 404) {
    return { exists: false, username, displayName: null, avatarUrl: null };
  }

  let avatarUrl: string | null = null;
  const ogImgMatch =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);

  if (ogImgMatch?.[1]) {
    const candidate = decodeHtmlEntities(ogImgMatch[1]);
    if (
      !candidate.includes('threads-logo') &&
      !candidate.includes('threads_app') &&
      !candidate.includes('static.cdninstagram.com')
    ) {
      avatarUrl = candidate;
    }
  }

  if (!avatarUrl) {
    const twitterImgMatch =
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
    if (twitterImgMatch?.[1]) {
      const candidate = decodeHtmlEntities(twitterImgMatch[1]);
      if (!candidate.includes('threads-logo') && !candidate.includes('threads_app')) {
        avatarUrl = candidate;
      }
    }
  }

  let displayName: string | null = null;
  const ogTitleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (ogTitleMatch?.[1]) {
    const rawTitle = decodeHtmlEntities(ogTitleMatch[1]).trim();
    // Threads og:title looks like "Name (@username) • Threads" or "@username • Threads — ..."
    const withoutPlatform = rawTitle.split(/\s*[•|]\s*Threads/i)[0]?.trim() ?? '';
    const cleanName = withoutPlatform.split(/\s*\(@/)[0]?.trim() ?? '';
    if (
      cleanName &&
      cleanName.toLowerCase() !== 'threads' &&
      cleanName.toLowerCase() !== `@${username}` &&
      cleanName.toLowerCase() !== username
    ) {
      displayName = cleanName.slice(0, 60);
    }
  }

  const hasOgTitle = html.includes('og:title');
  const hasUsername =
    html.toLowerCase().includes(`@${username}`) || html.toLowerCase().includes(`"${username}"`);
  const exists = statusCode === 200 && Boolean(avatarUrl || hasOgTitle || hasUsername);

  return { exists, username, displayName, avatarUrl };
}

function makeProxyUrl(avatarUrl: string | null, hostHeader: string | undefined): string | null {
  if (!avatarUrl) return null;
  if (isAllowedThreadsImageUrl(avatarUrl) && hostHeader) {
    return `https://${hostHeader}/api/threads/avatar?proxy=1&url=${encodeURIComponent(avatarUrl)}`;
  }
  return avatarUrl;
}

export interface ThreadsAvatarDeps {
  supabaseUrl?: string;
  serviceRoleKey?: string;
  fetchImpl?: typeof fetch;
  rateLimiter?: SlidingWindowRateLimiter;
}

const defaultRateLimiter = new SlidingWindowRateLimiter(40, 60_000);

export function createThreadsAvatarHandler(overrides: ThreadsAvatarDeps = {}) {
  return async function threadsAvatarHandler(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.statusCode = 200;
      res.end('ok');
      return;
    }
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    const rateLimiter = overrides.rateLimiter ?? defaultRateLimiter;
    const forwardedFor = req.headers['x-forwarded-for'];
    const clientIp =
      (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)?.split(',')[0]?.trim() ??
      req.socket?.remoteAddress ??
      'unknown';

    if (!rateLimiter.allow(`threads:${clientIp}`)) {
      sendJson(res, 429, { error: 'Too many requests' });
      return;
    }

    const parsedReqUrl = new URL(req.url ?? '/', 'http://localhost');
    const proxyFlag = parsedReqUrl.searchParams.get('proxy');
    const proxyTarget = parsedReqUrl.searchParams.get('url');
    const fetchImpl = overrides.fetchImpl ?? fetch;

    if (proxyFlag === '1' && proxyTarget) {
      if (!isAllowedThreadsImageUrl(proxyTarget)) {
        sendJson(res, 403, { error: 'Proxy not allowed for this domain' });
        return;
      }

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const imgResp = await fetchImpl(proxyTarget, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            Accept: 'image/*',
            Referer: 'https://www.instagram.com/',
          },
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (!imgResp.ok) {
          res.statusCode = 302;
          res.setHeader('Location', proxyTarget);
          res.end();
          return;
        }

        const contentType = imgResp.headers.get('content-type') || 'image/jpeg';
        const buffer = Buffer.from(await imgResp.arrayBuffer());
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.end(buffer);
        return;
      } catch {
        res.statusCode = 302;
        res.setHeader('Location', proxyTarget);
        res.end();
        return;
      }
    }

    const username = normalizeThreadsUsername(parsedReqUrl.searchParams.get('username'));
    if (!username) {
      sendJson(res, 400, { error: 'Invalid Threads username format' });
      return;
    }

    const supabaseUrl = (overrides.supabaseUrl ?? process.env.SUPABASE_URL ?? '')
      .trim()
      .replace(/\/$/, '');
    const serviceRoleKey = (
      overrides.serviceRoleKey ??
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      ''
    ).trim();

    // 1. Check 24h Supabase cache if configured
    if (supabaseUrl && serviceRoleKey) {
      try {
        const cacheResp = await fetchImpl(
          `${supabaseUrl}/rest/v1/threads_avatars_cache?username=eq.${encodeURIComponent(username)}&select=username,display_name,avatar_url,profile_exists,cached_at`,
          {
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
            },
          },
        );
        if (cacheResp.ok) {
          const rows = (await cacheResp.json()) as Array<{
            username: string;
            display_name: string | null;
            avatar_url: string | null;
            profile_exists: boolean;
            cached_at: string;
          }>;
          const cached = rows[0];
          if (cached && Date.now() - Date.parse(cached.cached_at) < CACHE_TTL_MS) {
            sendJson(res, 200, {
              exists: cached.profile_exists,
              username: cached.username,
              displayName: cached.display_name,
              avatar: makeProxyUrl(cached.avatar_url, req.headers.host),
              rawAvatarUrl: cached.avatar_url,
              fromCache: true,
            });
            return;
          }
        }
      } catch {
        // Proceed to live fetch
      }
    }

    // 2. Fetch live Threads profile metadata
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const pageResp = await fetchImpl(`https://www.threads.com/@${username}`, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timer);

      const html = await pageResp.text();
      const parsed = parseThreadsProfileHtml(
        html,
        username,
        pageResp.status,
        pageResp.url || '',
      );

      // 3. Persist in cache (even if avatar is null, still allow sending to valid @username)
      if (supabaseUrl && serviceRoleKey && parsed.exists) {
        await fetchImpl(`${supabaseUrl}/rest/v1/threads_avatars_cache`, {
          method: 'POST',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            username: parsed.username,
            display_name: parsed.displayName,
            avatar_url: parsed.avatarUrl,
            profile_exists: parsed.exists,
            cached_at: new Date().toISOString(),
          }),
        }).catch(() => undefined);
      }

      sendJson(res, 200, {
        exists: parsed.exists,
        username: parsed.username,
        displayName: parsed.displayName,
        avatar: makeProxyUrl(parsed.avatarUrl, req.headers.host),
        rawAvatarUrl: parsed.avatarUrl,
      });
    } catch {
      sendJson(res, 200, {
        exists: false,
        username,
        displayName: null,
        avatar: null,
        rawAvatarUrl: null,
      });
    }
  };
}

export default createThreadsAvatarHandler();
