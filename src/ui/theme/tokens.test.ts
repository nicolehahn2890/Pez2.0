import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const UI = path.join(import.meta.dirname, '..');
const files = fs.readdirSync(UI, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(css|tsx)$/.test(f));
const read = (f: string) => fs.readFileSync(path.join(UI, f), 'utf8');
const defined = new Set([...read('theme/tokens.css').matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]));

describe('Design-Tokens', () => {
  it('jedes genutzte Token ist definiert', () => {
    const missing = files.flatMap((f) => [...read(f).matchAll(/var\((--[\w-]+)\)/g)].filter((m) => !defined.has(m[1])).map((m) => `${f}: ${m[1]}`));
    expect(missing).toEqual([]);
    for (const day of 'abcde') expect(defined.has(`--day-${day}`)).toBe(true);
  });

  it('Farbwerte stehen nur in tokens.css', () => {
    const hits = files.filter((f) => !f.endsWith('tokens.css')).flatMap((f) => [...read(f).matchAll(/#[0-9a-f]{3,8}\b|rgba?\(/gi)].map((m) => `${f}: ${m[0]}`));
    expect(hits).toEqual([]);
  });

  it('Schriftgroessen und Radien kommen aus den Tokens, nichts ist kleiner als 12 px', () => {
    const hits = files.filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css')).flatMap((f) => [...read(f).matchAll(/(?:font-size|border-radius): *\d[^;]*/g)].map((m) => `${f}: ${m[0]}`));
    expect(hits).toEqual([]);
    const sizes = [...read('theme/tokens.css').matchAll(/--fs-[\w-]+: (\d+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(5);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
  });
});
