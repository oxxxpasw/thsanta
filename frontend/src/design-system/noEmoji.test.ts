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

describe('Christmas Atelier UI zero-emoji audit', () => {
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

  it('includes local studio 3D renders in frontend/public/assets', () => {
    const assetsDir = path.resolve(process.cwd(), 'frontend/public/assets');
    expect(fs.existsSync(path.join(assetsDir, 'atelier-hero-stocking.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(assetsDir, 'atelier-gift-box.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(assetsDir, 'atelier-sealed-letter.jpg'))).toBe(true);
  });
});
