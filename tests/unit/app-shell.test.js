import { describe, it, expect } from 'vitest';
import { readFlags, mulberry32, createClock } from '../../src/app/flags.js';
import { createFakeAudio, createFakeVoice } from '../../src/app/fakes.js';
import { pipSVG, POSES } from '../../src/ui/pip.js';
import { meadowSVG } from '../../src/ui/scene.js';
import { createScript } from '../../src/voice/script.js';

describe('flags (ST-003)', () => {
  it('test mode turns off animations and the service worker', () => {
    expect(readFlags('?testmode=1')).toEqual({ test: true, noAnim: true, noSw: true, micDeny: false });
    expect(readFlags('?testmode=1&mic=deny').micDeny).toBe(true);
    expect(readFlags('')).toEqual({ test: false, noAnim: false, noSw: false, micDeny: false });
    expect(readFlags('?nosw').noSw).toBe(true);
  });
  it('test mode randomness and clock are fixed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    const c = createClock(true);
    expect(c.now().getHours()).toBe(10);
    c.advance(9 * 3600e3);
    expect(c.now().getHours()).toBe(19);
  });
});

describe('fakes', () => {
  it('fake audio records notes and can be interrupted', async () => {
    const a = createFakeAudio();
    const seen = [];
    a.context.addEventListener('statechange', () => seen.push(a.context.state));
    await a.unlock();
    a.play(60);
    a.interrupt();
    expect(a.played).toEqual([60]);
    expect(seen).toEqual(['running', 'interrupted']);
  });
  it('fake voice records clips', async () => {
    const v = createFakeVoice();
    await v.say({ id: 'hello', text: 'Hi', clip: 'hello.0' });
    expect(v.said).toEqual(['hello.0']);
  });
});

describe('Pip and the meadow are CSP-safe SVG', () => {
  it('draws every pose with no inline style attributes', () => {
    for (const p of POSES) {
      const svg = pipSVG(p);
      expect(svg).toMatch(/^<svg /);
      expect(svg).not.toMatch(/style=/);
    }
    expect(pipSVG('sleep')).toContain('>z<');
    expect(pipSVG('idle', { cap: true })).toContain('#8FA6D9');
    expect(meadowSVG({ time: 'eve', stone: true })).not.toMatch(/style=/);
  });
  it('gives every gradient a unique id across drawings', () => {
    const ids = (s) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const all = [...ids(pipSVG('idle')), ...ids(pipSVG('idle'))];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('line picker variant', () => {
  const s = createScript({ lines: { hello: ['a', 'b', 'c'] } }, { random: () => 0 });
  it('picks a variant on purpose', () => {
    expect(s.line('hello', { variant: 1 }).text).toBe('b');
    expect(s.line('hello', { variant: 1 }).clip).toBe('hello.1');
    expect(s.line('hello', { variant: 9 }).text).not.toBe(undefined);
  });
});

describe('offline file list', () => {
  it('has no duplicates (the browser refuses to install a list with any)', async () => {
    const { readFileSync } = await import('node:fs');
    const files = [...readFileSync('sw.js', 'utf8').matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]);
    expect(files.filter((f, i) => files.indexOf(f) !== i)).toEqual([]);
  });
});
