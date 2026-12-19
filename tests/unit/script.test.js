import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import Ajv from 'ajv';
import { createScript, allClips, keyOf, clipName } from '../../src/voice/script.js';

const script = JSON.parse(readFileSync('data/script.json', 'utf8'));
const schema = JSON.parse(readFileSync('data/schemas/script.schema.json', 'utf8'));

// Every line the lesson engine and the slice lessons can say (ST-006 to ST-009), with the targets it says them for.
const SLICE = {
  'warmup.prompt': [null],
  'highlow.prompt': ['side:high', 'side:low'],
  'highlow.miss': ['side:high', 'side:low'],
  'story.bunny': [null],
  'story.c': [null],
  'story.d': [null],
  'story.e': [null],
  'meet.again': ['group:bunny', 'C', 'D', 'E'],
  'meet.miss': ['group:bunny', 'C', 'D', 'E'],
  'meet.done': [null],
  'meet.moveOn': [null],
  'find.prompt': ['C', 'D', 'E'],
  'find.bunny': [null],
  'find.miss': ['group:bunny', 'C', 'D', 'E'],
  'find.help': [null],
  'find.right': ['group:bunny', 'C', 'D', 'E', 'side:high', 'side:low'],
  'find.rightAfterHelp': [null],
  'find.moveOn': [null],
  'together.listen': [null],
  'echo.listen': [null],
  'echo.yourTurn': [null],
  'echo.again': [null],
  'echo.right': [null],
  'echo.nextOne': [null],
  'song.listenFirst': [null],
  'song.yourTurn': [null],
  'song.hint': [null],
  'song.help': [null],
  'song.done': [null],
  celebrate: [null],
  hello: [null],
  goodbye: [null],
  turnUp: [null],
};

describe('script.json', () => {
  it('matches its schema', () => {
    const ajv = new Ajv({ allErrors: true });
    const ok = ajv.validate(schema, script);
    expect(ajv.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it('has 3+ variants for every slice moment and target', () => {
    const s = createScript(script);
    for (const [id, targets] of Object.entries(SLICE))
      for (const t of targets) expect(s.has(id, t), `${id} ${t ?? ''}`).toBe(true);
  });

  it('keeps every sentence to 8 words or fewer', () => {
    for (const { name, text } of allClips(script))
      for (const sentence of text.split(/(?<=[.!?])\s+/))
        expect(sentence.split(/\s+/).length, `${name}: ${sentence}`).toBeLessThanOrEqual(8);
  });

  it('never judges a miss', () => {
    const misses = allClips(script).filter(({ name }) => /miss|hint|nextOne|moveOn/.test(name));
    expect(misses.length).toBeGreaterThan(10);
    for (const { text } of misses) expect(text).not.toMatch(/\b(wrong|no!|bad|oops,? no|incorrect|uh-oh)\b/i);
  });

  it('has a recorded clip for every line', () => {
    for (const { name } of allClips(script)) expect(existsSync(`assets/voice/${name}.mp3`), name).toBe(true);
  });
});

describe('line picker', () => {
  it('never says the same line twice in a row', () => {
    let r = 0;
    const s = createScript(script, { random: () => [0, 0, 0.5, 0.5, 0.9, 0.9][r++ % 6] });
    let prev = null;
    for (let i = 0; i < 30; i++) {
      const l = s.line('find.help');
      expect(l.text).not.toBe(prev);
      prev = l.text;
    }
  });

  it('picks by target and names the clip', () => {
    const s = createScript(script, { random: () => 0 });
    const l = s.line('find.right', { target: { side: 'high' } });
    expect(l.clip).toBe('find.right.side-high.0');
    expect(l.text).toMatch(/high/i);
    expect(s.line('find.prompt', { target: { pc: ['D'] } }).text).toMatch(/\bD\b/);
    expect(s.line('find.prompt', { target: { pc: ['G'] } })).toBeNull();
    expect(s.line('nope')).toBeNull();
  });

  it('formats keys like the engine', () => {
    expect(keyOf({ group: 'bunny' })).toBe('group:bunny');
    expect(keyOf({ pc: ['C', 'D'] })).toBe('C/D');
    expect(clipName('a.b', 'C/D', 2)).toBe('a.b.C-D.2');
  });
});
