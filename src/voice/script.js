// Pip's script: picks a line variant by ID (and target) without repeating the last one,
// and names the pre-recorded clip that goes with it (D-016).

/** Same format as engine/targets.js targetKey(): "C", "side:high", "group:bunny", "C/D". */
export function keyOf(target) {
  if (!target) return null;
  if (typeof target === 'string') return target;
  if (target.side) return `side:${target.side}`;
  if (target.group) return `group:${target.group}`;
  if (target.pc) return target.pc.join('/');
  return null;
}

/** File-safe clip name, e.g. find.right.side-high.0 */
export function clipName(id, key, n) {
  return [id, key && key.replace(/[^A-Za-z0-9]+/g, '-'), n].filter((x) => x !== null && x !== undefined).join('.');
}

/** Every clip the script needs: [{ name, text }]. */
export function allClips(script) {
  const out = [];
  for (const [id, v] of Object.entries(script.lines)) {
    if (Array.isArray(v)) v.forEach((text, n) => out.push({ name: clipName(id, null, n), text }));
    else
      for (const [key, list] of Object.entries(v))
        list.forEach((text, n) => out.push({ name: clipName(id, key, n), text }));
  }
  return out;
}

export function createScript(script, { random = Math.random } = {}) {
  const last = new Map();
  function variants(id, target) {
    const v = script.lines[id];
    if (!v) return null;
    if (Array.isArray(v)) return { key: null, list: v };
    const key = keyOf(target);
    if (key && v[key]) return { key, list: v[key] };
    return null;
  }
  return {
    has: (id, target) => !!variants(id, target),
    /** Returns { id, text, clip } or null if the script has no such line (or not for this target).
     *  `variant` picks one variant on purpose; otherwise it is random and never the last one again. */
    line(id, { target, variant } = {}) {
      const found = variants(id, target);
      if (!found) return null;
      const { key, list } = found;
      const slot = clipName(id, key);
      let n = Math.floor(random() * list.length);
      if (list.length > 1 && n === last.get(slot)) n = (n + 1) % list.length;
      // A caller may ask for one variant on purpose (e.g. "Hello again!" only on a return visit).
      if (Number.isInteger(variant) && variant >= 0 && variant < list.length) n = variant;
      last.set(slot, n);
      return { id, text: list[n], clip: clipName(id, key, n) };
    },
  };
}
