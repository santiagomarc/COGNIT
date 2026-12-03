import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/* The brand orange is written once, as `--brand` in globals.css. */
const SRC = path.join(__dirname, '..');

function tsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

describe('brand colour', () => {
  it('is only ever used through its token', () => {
    const offenders = tsxFiles(SRC).filter((file) => /#B7410E|#C44C15|183,\s*65,\s*14/i.test(fs.readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
