/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Read from disk: vitest's `css: false` turns `?raw` CSS imports into ''.
const read = (f: string) => readFileSync(resolve(process.cwd(), 'src/styles', f), 'utf8');
const tokensCss = read('tokens.css');
const globalCss = read('global.css');

/** Value of a `--name: #hex;` token in tokens.css. */
function token(name: string): string {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(tokensCss);
  if (!m) throw new Error(`token --${name} is missing or not a 6-digit hex`);
  return m[1];
}

/** WCAG 2 contrast ratio between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The declarations inside the first rule whose selector list starts with `selector`. */
function rule(selector: string): string {
  const at = globalCss.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`rule ${selector} not found`);
  return globalCss.slice(at, globalCss.indexOf('}', at));
}

describe('readable colours', () => {
  it('small brass label text reaches 4.5:1 on cream and ivory', () => {
    expect(contrast(token('color-brass-ink'), token('color-cream'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-brass-ink'), token('color-ivory'))).toBeGreaterThanOrEqual(4.5);
    expect(rule('.eyebrow')).toMatch(/color:\s*var\(--color-brass-ink\)/);
  });

  it('form field and upload borders reach 3:1 on cream so the boxes are visible', () => {
    expect(contrast(token('color-field-border'), token('color-cream'))).toBeGreaterThanOrEqual(3);
    expect(globalCss).toMatch(/select \{[^}]*border:\s*1px solid var\(--color-field-border\)/);
    expect(rule('.upload-drop')).toMatch(/border:\s*1px dashed var\(--color-field-border\)/);
  });

  it('muted text stays readable on cream', () => {
    expect(contrast(token('color-ink-muted'), token('color-cream'))).toBeGreaterThanOrEqual(4.5);
  });
});
