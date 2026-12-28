// Pip, the yellow songbird (D-012), drawn in Soft Clay (D-015). Poses: idle, talk, cheer, hop, think, sleep.
import { painter, mix } from './clay.js';

export const POSES = ['idle', 'talk', 'cheer', 'hop', 'think', 'sleep'];
const C = {
  body: '#F7C843',
  hi: '#FFE07A',
  shade: '#E0A934',
  edge: '#B97F1F',
  belly: '#FFF1CC',
  beak: '#F0903C',
  eye: '#2B2421',
  blush: '#F4A08A',
  scarf: '#D9534F',
  scarfShade: '#B8433F',
  cap: '#8FA6D9',
  capShade: '#6F88C2',
};
let uid = 0;

/** Pip as an SVG string. Feet at the bottom centre of the viewBox. `cap` adds the nightcap. */
export function pipSVG(pose = 'idle', { cap = false, contact = '#5E7F57' } = {}) {
  const r = painter(`pip${uid++}`);
  const body = { fill: C.body, shade: C.shade, hi: C.hi };
  const wing = { fill: C.shade, shade: C.edge };
  const happy = pose === 'cheer' || pose === 'hop';
  const sleep = pose === 'sleep';
  const think = pose === 'think';
  const talk = pose === 'talk' || happy;
  const hat = sleep || cap;
  const egg =
    'M0 -185 C 56 -185 84 -122 82 -82 C 80 -30 46 -4 0 -4 C -46 -4 -80 -30 -82 -82 C -84 -122 -56 -185 0 -185 Z';
  const p = (d) => ({ t: 'p', d });
  const eye = (x, y) =>
    happy
      ? `<path d="M${x - 9} ${y + 3} Q ${x} ${y - 11} ${x + 9} ${y + 3}" fill="none" stroke="${C.eye}" stroke-width="5" stroke-linecap="round"/>`
      : sleep
        ? `<path d="M${x - 9} ${y} Q ${x} ${y + 9} ${x + 9} ${y}" fill="none" stroke="${C.eye}" stroke-width="5" stroke-linecap="round"/>`
        : `<ellipse cx="${x}" cy="${y + (think ? -2 : 0)}" rx="8" ry="12" fill="${C.eye}"/><circle cx="${x - 2.5}" cy="${y - 5 + (think ? -2 : 0)}" r="3.2" fill="#fff"/>`;
  const beak = talk
    ? `<path d="M74 -122 Q 102 -118 76 -110 Z" fill="${C.beak}"/><path d="M75 -106 Q 96 -102 74 -98 Z" fill="${mix(C.beak, '#000000', 0.12)}"/>`
    : `<path d="M74 -121 Q 104 -113 74 -103 Z" fill="${C.beak}"/>`;
  const crest = hat
    ? ''
    : `<path d="M6 -184 C 2 -204 6 -228 12 -246" fill="none" stroke="${C.edge}" stroke-width="10" stroke-linecap="round"/>` +
      `<path d="M12 -246 C 44 -242 54 -220 40 -200 C 38 -214 28 -224 12 -224 Z" fill="${C.edge}"/>`;
  const capEl = hat
    ? r.obj(p('M-60 -158 C -46 -222 46 -230 64 -166 C 22 -178 -20 -176 -60 -158 Z'), {
        fill: C.cap,
        shade: C.capShade,
      }) +
      `<path d="M40 -214 C 70 -214 84 -190 74 -170" fill="none" stroke="${C.capShade}" stroke-width="10" stroke-linecap="round"/><circle cx="74" cy="-166" r="11" fill="#fff"/>`
    : '';
  const zz = sleep
    ? `<text x="70" y="-232" font-family="Fredoka, sans-serif" font-size="30" fill="${C.edge}" opacity=".8">z</text><text x="94" y="-256" font-family="Fredoka, sans-serif" font-size="22" fill="${C.edge}" opacity=".6">z</text>`
    : '';
  const thought = think
    ? `<path d="M96 -200 q 0 -20 18 -20 q 18 0 18 16 q 0 12 -14 16 v8" fill="none" stroke="#3B3330" stroke-width="7" stroke-linecap="round" opacity=".6"/><circle cx="118" cy="-166" r="4.5" fill="#3B3330" opacity=".6"/>`
    : '';
  const tilt = think ? -7 : happy ? 0 : 8;
  const g =
    `${r.contact(0, -2, 66, contact)}<g class="pip-body">` +
    `<path d="M-18 -8 v8 M-26 2 h16 M16 -8 v8 M8 2 h16" stroke="${C.beak}" stroke-width="6" stroke-linecap="round"/>` +
    `<g transform="rotate(${tilt} 0 -90)">` +
    r.obj(p('M-74 -66 C -112 -82 -134 -58 -128 -36 C -108 -42 -90 -46 -70 -44 Z'), wing) +
    (happy ? r.obj(p('M60 -116 C 96 -132 120 -166 108 -190 C 88 -178 66 -150 50 -128 Z'), wing) : '') +
    r.obj(p(egg), body) +
    `<ellipse cx="16" cy="-56" rx="44" ry="38" fill="${C.belly}" opacity=".95"/>` +
    (happy
      ? r.obj(p('M-34 -112 C -70 -126 -100 -160 -92 -186 C -70 -178 -40 -150 -22 -128 Z'), wing)
      : r.obj(p('M-24 -108 C -62 -102 -74 -58 -46 -40 C -22 -50 -10 -80 -24 -108 Z'), wing)) +
    crest +
    r.obj(
      { t: 'e', cx: -6, cy: -186, rx: 20, ry: 14 },
      { fill: C.shade, shade: C.edge, extra: 'transform="rotate(-20 -6 -186)"' },
    ) +
    r.obj(p('M-58 -94 C -22 -78 30 -78 70 -98 L 74 -80 C 32 -60 -22 -60 -60 -76 Z'), {
      fill: C.scarf,
      shade: C.scarfShade,
    }) +
    r.obj(p('M-38 -80 C -60 -62 -72 -40 -64 -20 L -44 -26 C -50 -42 -42 -60 -26 -74 Z'), {
      fill: C.scarf,
      shade: C.scarfShade,
    }) +
    eye(26, -128) +
    eye(52, -124) +
    beak +
    `<ellipse cx="54" cy="-100" rx="11" ry="6" fill="${C.blush}" opacity=".55"/>` +
    capEl +
    zz +
    thought +
    `</g></g>`;
  return `<svg viewBox="-150 -280 300 300" role="img" aria-label="Pip the songbird">${r.defs()}${g}</svg>`;
}
