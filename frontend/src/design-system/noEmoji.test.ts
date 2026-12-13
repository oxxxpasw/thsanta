import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

describe('Cute Cartoon Christmas UI audit', () => {
  it('contains zero emoji in all frontend/src and admin/src source files', () => {
    const files = [
      ...collectSourceFiles(path.resolve(process.cwd(), 'frontend/src')),
      ...collectSourceFiles(path.resolve(process.cwd(), 'admin/src')),
    ];
    expect(files.length).toBeGreaterThan(15);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const match = content.match(EMOJI_REGEX);
      expect(match, `Unexpected emoji "${match?.[0]}" found in ${file}`).toBeNull();
    }
  });

  it('uses hand-drawn cartoon illustrations instead of photorealistic static JPGs and keeps vertical scroll unlocked', () => {
    const pagesDir = path.resolve(process.cwd(), 'frontend/src/pages');
    for (const file of collectSourceFiles(pagesDir)) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/\/assets\/atelier-.*\.jpg/);
    }

    const css = fs.readFileSync(path.resolve(process.cwd(), 'frontend/src/styles/index.css'), 'utf8');
    expect(css).not.toMatch(/html,\s*body\s*\{[^}]*overflow-x:\s*hidden/s);
    expect(css).toMatch(/touch-action:\s*pan-y/);
  });
});
