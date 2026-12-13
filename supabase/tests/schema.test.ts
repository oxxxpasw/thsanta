import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const MIGRATION_PATH = path.resolve(
  process.cwd(),
  'supabase/migrations/202612130001_initial_schema.sql',
);
const SEED_PATH = path.resolve(process.cwd(), 'supabase/seed.sql');

describe('Supabase schema migration & seed integrity', () => {
  const migrationSql = fs.readFileSync(MIGRATION_PATH, 'utf8');
  const seedSql = fs.readFileSync(SEED_PATH, 'utf8');

  const requiredTables = [
    'users',
    'stockings',
    'gifts',
    'gift_catalog',
    'app_settings',
    'notifications',
    'notification_preferences',
    'moderation_reports',
    'admins',
    'blocked_users',
    'analytics_events',
    'link_events',
    'audit_logs',
  ];

  it('defines all 13 required tables with UUID primary keys', () => {
    for (const table of requiredTables) {
      const pattern = new RegExp(`CREATE TABLE public\\.${table}\\s*\\([\\s\\S]*?id uuid PRIMARY KEY DEFAULT gen_random_uuid\\(\\)`, 'i');
      expect(migrationSql).toMatch(pattern);
    }
  });

  it('enables RLS and revokes direct anon/authenticated Data API access on all public tables', () => {
    expect(migrationSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(migrationSql).toContain('REVOKE ALL ON TABLE public.%I FROM anon, authenticated');
  });

  it('enforces self-gift constraint and message length constraint at DB level', () => {
    expect(migrationSql).toContain('CONSTRAINT chk_gifts_no_self_gift CHECK (sender_id <> recipient_user_id)');
    expect(migrationSql).toContain('CHECK (char_length(btrim(message)) BETWEEN 1 AND 500)');
    expect(migrationSql).toContain('ON public.stockings (user_id) WHERE is_active = true');
  });

  it('restricts transactional RPCs to service_role only', () => {
    expect(migrationSql).toContain('REVOKE ALL ON FUNCTION public.send_gift_tx');
    expect(migrationSql).toContain('GRANT EXECUTE ON FUNCTION public.send_gift_tx(uuid, text, uuid, text, boolean, text) TO service_role');
    expect(migrationSql).toContain('REVOKE ALL ON FUNCTION public.open_stocking_tx(uuid) FROM PUBLIC, anon, authenticated');
  });

  it('seeds global app_settings and all 12 starter gifts', () => {
    expect(seedSql).toContain("'2026-12-31T12:00:00Z'");
    expect(seedSql).toContain("'2026-12-30T23:59:00Z'");
    const starterSlugs = [
      'surprise',
      'warmth',
      'hug',
      'star',
      'snowflake',
      'letter',
      'sweet',
      'flower',
      'luck',
      'magic',
      'joy',
      'dream',
    ];
    for (const slug of starterSlugs) {
      expect(seedSql).toContain(`'${slug}'`);
    }
  });
});
