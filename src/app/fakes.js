// Test-mode stand-ins for the sound engine and Pip's voice (ST-003). They record what happened so
// end-to-end tests can check it, and never make a sound.

export function createFakeAudio() {
  const context = new EventTarget();
  context.state = 'suspended';
  const set = (state) => {
    context.state = state;
    context.dispatchEvent(new Event('statechange'));
  };
  context.resume = async () => set('running');
  context.suspend = async () => set('suspended');
  context.decodeAudioData = async () => ({});
  const played = [];
  return {
    fake: true,
    context,
    played,
    ready: true,
    engine: 'fake',
    loadSampler: async () => {},
    async unlock() {
      await context.resume();
    },
    play(midi) {
      played.push(midi);
      return performance.now();
    },
    isSounding: () => false,
    onPlay: () => () => {},
    /** Pretend iPadOS took the sound away (a call, another app, the screen locking). */
    interrupt: () => set('interrupted'),
  };
}

export function createFakeVoice() {
  const said = [];
  return {
    fake: true,
    said,
    speaking: false,
    preload: async () => [],
    stop() {},
    async say(line) {
      if (!line) return { spoken: false };
      said.push(line.clip);
      return { id: line.id, spoken: true };
    },
  };
}

/** A stand-in microphone: tests "play the real piano" with hear(midi). `deny` acts like a refused mic. */
export function createFakeMic({ deny = false } = {}) {
  const handlers = new Set();
  let running = false;
  let candidates = [];
  return {
    fake: true,
    get running() {
      return running;
    },
    get candidates() {
      return candidates;
    },
    async start() {
      if (deny) throw Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
      running = true;
    },
    stop() {
      running = false;
    },
    setCandidates(list) {
      candidates = list;
    },
    on(kind, fn) {
      if (kind !== 'note') return () => {};
      handlers.add(fn);
      return () => handlers.delete(fn);
    },
    /** She plays a key on her real piano. */
    hear(midi) {
      if (running) handlers.forEach((h) => h({ midi, at: performance.now() }));
    },
  };
}
