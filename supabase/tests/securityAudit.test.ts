import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Client bundle & deployment security hygiene', () => {
  it('never references service_role, BOT_TOKEN, or SESSION_SIGNING_SECRET in frontend or admin', () => {
    const clientFiles = [
      ...collectFiles(path.resolve(process.cwd(), 'frontend/src')),
      ...collectFiles(path.resolve(process.cwd(), 'admin/src')),
    ];

    expect(clientFiles.length).toBeGreaterThan(10);

    const forbiddenPatterns = [
      'SUPABASE_SERVICE_ROLE_KEY',
      'TELEGRAM_BOT_TOKEN',
      'SESSION_SIGNING_SECRET',
      'TELEGRAM_WEBHOOK_SECRET',
      'service_role',
    ];

    for (const file of clientFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(content, `${file} must not contain ${pattern}`).not.toContain(pattern);
      }
    }
  });

  it('has all 8 Supabase Edge Functions, vercel.json, and .env.example ready', () => {
    const expectedFns = [
      'auth-telegram',
      'profile',
      'stocking',
      'gifts',
      'opening',
      'cards',
      'notifications',
      'admin',
    ];
    for (const fn of expectedFns) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), `supabase/functions/${fn}/index.ts`)),
        `Missing Edge Function ${fn}`,
      ).toBe(true);
    }
    expect(fs.existsSync(path.resolve(process.cwd(), 'vercel.json'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), '.env.example'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), '.env'))).toBe(false);
  });
});
