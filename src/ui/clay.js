// Soft Clay painting helpers (D-015): one highlight and one shade per object, drawn as SVG strings.
// No style="" attributes anywhere: the app's CSP allows only same-origin stylesheets.

export const PALETTE = {
  day: {
    sky0: '#F6F0E2',
    sky1: '#EAF1E2',
    far: '#C9DDB8',
    ground: '#93BC86',
    groundShade: '#7FA875',
    contact: '#5E7F57',
    stone: '#FFF8EA',
    stoneShade: '#E6D6B8',
    halo: '#FFF3C4',
    cloud: '#FFFDF8',
    leaf: '#7FAE6F',
    leafShade: '#6A985C',
    sun: '#FFE07A',
  },
  eve: {
    sky0: '#2F3550',
    sky1: '#454A6E',
    far: '#3F4F66',
    ground: '#34504F',
    groundShade: '#2C4544',
    contact: '#1E302F',
    stone: '#D8CFBD',
    stoneShade: '#B3A994',
    halo: '#F9E3A6',
    cloud: '#8E8FB5',
    leaf: '#3C5E55',
    leafShade: '#304E47',
    sun: '#F9E3A6',
  },
};

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
}

/** A renderer that collects gradient defs for one SVG. `prefix` keeps ids unique on the page. */
export function painter(prefix) {
  let n = 0;
  const defs = [];
  const grads = new Map();
  const shape = (g, attrs = '') =>
    g.t === 'e'
      ? `<ellipse cx="${g.cx}" cy="${g.cy}" rx="${g.rx}" ry="${g.ry}" ${attrs}/>`
      : g.t === 'r'
        ? `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${g.r ?? 0}" ${attrs}/>`
        : `<path d="${g.d}" ${attrs}/>`;
  function clay(fill, shade, hi) {
    const k = fill + shade + (hi || '');
    if (!grads.has(k)) {
      const id = `${prefix}g${n++}`;
      grads.set(k, id);
      defs.push(
        `<radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${hi || mix(fill, '#ffffff', 0.35)}"/>` +
          `<stop offset=".5" stop-color="${fill}"/><stop offset="1" stop-color="${shade}"/></radialGradient>`,
      );
    }
    return grads.get(k);
  }
  return {
    defs: () => `<defs>${defs.join('')}</defs>`,
    shape,
    obj: (g, { fill, shade, hi, extra = '' }) => shape(g, `fill="url(#${clay(fill, shade, hi)})" ${extra}`),
    lin(c0, c1) {
      const id = `${prefix}l${n++}`;
      defs.push(
        `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient>`,
      );
      return `url(#${id})`;
    },
    soft(c, op = 0.6) {
      const id = `${prefix}s${n++}`;
      defs.push(
        `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
      );
      return `url(#${id})`;
    },
    contact: (cx, cy, rx, c, op = 0.35) =>
      `<ellipse cx="${cx + 6}" cy="${cy + 8}" rx="${rx}" ry="${rx * 0.3}" fill="${c}" opacity="${op}"/>`,
  };
}

export function star(x, y, s, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? s * 0.48 : s;
    pts.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke-linejoin="round"/>`;
}
