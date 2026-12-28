import { describe, it, expect } from 'vitest';
import { POSES, pipSVG } from '../../src/ui/pip.js';
import { createScript } from '../../src/voice/script.js';
import { readFileSync } from 'node:fs';

const script = JSON.parse(readFileSync('data/script.json', 'utf8'));

describe('Pip (ST-005)', () => {
  it('has idle, talking, cheering, hopping, thinking and sleepy poses', () => {
    expect(POSES).toEqual(expect.arrayContaining(['idle', 'talk', 'cheer', 'hop', 'think', 'sleep']));
    for (const p of POSES) {
      const svg = pipSVG(p);
      expect(svg).toContain('<svg');
      expect(svg).not.toMatch(/style=/); // CSP: no inline styles
    }
  });
  it('looks different when sleepy, thinking and happy', () => {
    const svgs = new Set(['idle', 'sleep', 'think', 'cheer'].map((p) => pipSVG(p).replace(/pip\d+/g, 'pip')));
    expect(svgs.size).toBe(4);
  });
  it('never says the same line twice in a row', () => {
    let seed = 1;
    const s = createScript(script, { random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 });
    for (const id of ['hello', 'celebrate', 'goodbye']) {
      let prev = null;
      for (let i = 0; i < 50; i++) {
        const l = s.line(id);
        expect(l.text).not.toBe(prev);
        prev = l.text;
      }
    }
  });
});
