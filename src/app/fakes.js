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
