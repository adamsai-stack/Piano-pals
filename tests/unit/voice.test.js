import { describe, it, expect } from 'vitest';
import { rankVoices, scoreVoice, createVoice, createClipVoice } from '../../src/audio/voice.js';

const v = (name, lang, voiceURI, localService = true) => ({ name, lang, voiceURI, localService });
// The list Phase 0 v0.0.1 saw on Adam's iPad picked Rishi (en-IN, super-compact) first.
const IPAD = [
  v('Rishi', 'en-IN', 'com.apple.voice.super-compact.en-IN.Rishi'),
  v('Albert', 'en-US', 'com.apple.speech.synthesis.voice.Albert'),
  v('Eddy (English (US))', 'en-US', 'com.apple.eloquence.en-US.Eddy'),
  v('Daniel', 'en-GB', 'com.apple.voice.compact.en-GB.Daniel'),
  v('Samantha', 'en-US', 'com.apple.voice.compact.en-US.Samantha'),
  v('Amélie', 'fr-CA', 'com.apple.voice.compact.fr-CA.Amelie'),
  v('Bad News', 'en-US', 'com.apple.speech.synthesis.voice.BadNews'),
];

describe('voice ranking', () => {
  it('puts a warm voice first, not Rishi', () => {
    expect(rankVoices(IPAD)[0].name).toBe('Samantha');
  });
  it('hides novelty, Eloquence and non-English voices', () => {
    const names = rankVoices(IPAD).map((x) => x.name);
    expect(names).not.toContain('Albert');
    expect(names).not.toContain('Bad News');
    expect(names).not.toContain('Eddy (English (US))');
    expect(names).not.toContain('Amélie');
  });
  it('prefers enhanced and premium downloads', () => {
    const prem = v('Ava (Premium)', 'en-US', 'com.apple.voice.premium.en-US.Ava');
    expect(rankVoices([...IPAD, prem])[0]).toBe(prem);
    expect(scoreVoice(v('Samantha', 'en-US', 'com.apple.voice.enhanced.en-US.Samantha'))).toBeGreaterThan(
      scoreVoice(IPAD[4]),
    );
  });
  it('auto-picks the best voice with a gentle pitch', async () => {
    globalThis.SpeechSynthesisUtterance ??= class {};
    const synth = { getVoices: () => IPAD, addEventListener() {} };
    const voice = createVoice({ synth });
    await voice.ready();
    expect(voice.current.name).toBe('Samantha');
    expect(voice.current.pitch).toBeLessThanOrEqual(1.15);
  });
});

describe('clip voice', () => {
  const fakeCtx = () => {
    const ctx = {
      destination: {},
      decodeAudioData: async (b) => ({ decoded: b }),
      started: [],
      createBufferSource() {
        const src = {
          connect() {},
          start: () => (ctx.started.push(src), setTimeout(() => src.onended?.(), 0)),
          stop() {},
        };
        return src;
      },
    };
    return ctx;
  };
  it('plays the clip and caches it', async () => {
    const ctx = fakeCtx();
    let fetches = 0;
    const fetchFn = async () => (fetches++, { ok: true, arrayBuffer: async () => 'bytes' });
    const v = createClipVoice(ctx, { fetchFn, fallback: null });
    const line = { id: 'hello', text: 'Hi friend!', clip: 'hello.0' };
    expect(await v.say(line)).toMatchObject({ spoken: true, clip: true });
    await v.say(line);
    expect(fetches).toBe(1);
    expect(ctx.started).toHaveLength(2);
  });
  it('falls back to speech when a clip is missing', async () => {
    const said = [];
    const fallback = { say: async (t) => (said.push(t), { spoken: true }), supported: false };
    const v = createClipVoice(fakeCtx(), { fetchFn: async () => ({ ok: false, status: 404 }), fallback });
    await v.say({ id: 'x', text: 'Hello!', clip: 'x.0' });
    expect(said).toEqual(['Hello!']);
  });
});
