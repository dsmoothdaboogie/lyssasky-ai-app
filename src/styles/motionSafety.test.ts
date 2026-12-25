/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Read from disk: vitest's `css: false` turns `?raw` CSS imports into ''.
const globalCss = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

/**
 * Guards the spec's motion-safety rules by reading the stylesheet source:
 * content is never hidden by base styles, and every animation is opted into
 * only when the visitor hasn't asked for reduced motion.
 */

/** Removes every block whose at-rule header matches `header`, braces balanced. */
function stripBlocks(css: string, header: RegExp): string {
  let out = css;
  for (;;) {
    const m = header.exec(out);
    if (!m) return out;
    const open = out.indexOf('{', m.index);
    let depth = 0;
    let end = open;
    for (; end < out.length; end++) {
      if (out[end] === '{') depth++;
      else if (out[end] === '}' && --depth === 0) break;
    }
    out = out.slice(0, m.index) + out.slice(end + 1);
  }
}

const NO_PREFERENCE = /@media\s*\(\s*prefers-reduced-motion:\s*no-preference\s*\)/;
const KEYFRAMES = /@keyframes\s+[\w-]+/;

function baseRules(css: string): string {
  return stripBlocks(stripBlocks(css.replace(/\/\*[\s\S]*?\*\//g, ''), NO_PREFERENCE), KEYFRAMES);
}

function animationDeclarationsOutsideNoPreference(css: string): string[] {
  const decls = baseRules(css).match(/(?:^|[;{\s])animation(?:-name)?\s*:\s*[^;}]+/g) ?? [];
  return decls.map((d) => d.trim().replace(/^[;{]\s*/, '')).filter((d) => !/:\s*none\s*$/.test(d));
}

describe('global.css motion safety', () => {
  it('reads the real stylesheet', () => {
    expect(globalCss).toContain('.btn');
  });

  it('never hides content in base styles', () => {
    expect(baseRules(globalCss)).not.toMatch(/opacity\s*:\s*0(?![.\d])/);
  });

  it('declares every animation inside a no-preference block', () => {
    expect(animationDeclarationsOutsideNoPreference(globalCss)).toEqual([]);
  });
});
