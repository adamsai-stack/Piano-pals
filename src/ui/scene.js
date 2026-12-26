// The meadow behind every screen (Soft Clay, D-015).
import { PALETTE, painter, star } from './clay.js';

function cloud(r, x, y, k, p) {
  return `<g transform="translate(${x} ${y}) scale(${k})">${r.obj(
    { t: 'p', d: 'M0 40 C -4 18 18 6 34 14 C 40 -6 76 -10 88 10 C 106 2 126 18 120 40 Z' },
    { fill: p.cloud, shade: p.sky1 },
  )}</g>`;
}
function shrub(r, x, y, k, p) {
  const parts = [
    [-30, 0, 34],
    [10, -14, 40],
    [44, 2, 30],
  ];
  return `<g transform="translate(${x} ${y}) scale(${k})">${r.contact(8, 18, 70, p.contact, 0.3)}${parts
    .map(([cx, cy, rr]) => r.obj({ t: 'e', cx, cy, rx: rr, ry: rr * 0.9 }, { fill: p.leaf, shade: p.leafShade }))
    .join('')}</g>`;
}

/** The meadow as SVG markup for a 1180×820 stage. `stone` draws Pip's stone in the middle. */
export function meadowSVG({ time = 'day', stone = false } = {}) {
  const p = PALETTE[time];
  const r = painter('m');
  let g = `<rect width="1180" height="820" fill="${r.lin(p.sky0, p.sky1)}"/>`;
  if (time === 'eve')
    g +=
      [
        [120, 90],
        [300, 60],
        [520, 110],
        [760, 70],
        [1080, 50],
        [420, 40],
      ]
        .map(([x, y]) => star(x, y, 6, p.halo))
        .join('') +
      `<circle cx="980" cy="130" r="44" fill="${p.sun}"/><circle cx="998" cy="118" r="40" fill="${p.sky0}"/>`;
  else
    g += `<circle cx="1010" cy="120" r="70" fill="${r.soft('#FFE9A8', 0.9)}"/><circle cx="1010" cy="120" r="38" fill="${p.sun}"/>`;
  g += cloud(r, 140, 90, 1.1, p) + cloud(r, 640, 60, 0.8, p) + cloud(r, 860, 170, 0.6, p);
  g += `<path d="M0 470 C 200 400 380 430 560 455 C 760 480 960 400 1180 440 L1180 820 L0 820 Z" fill="${p.far}"/>`;
  g += `<path d="M0 560 C 260 520 520 545 760 535 C 940 528 1080 515 1180 530 L1180 820 L0 820 Z" fill="${r.lin(p.ground, p.groundShade)}"/>`;
  g += shrub(r, 90, 520, 1, p) + shrub(r, 1090, 515, 0.9, p) + shrub(r, 880, 560, 0.6, p);
  if (stone)
    g +=
      r.contact(590, 690, 150, p.contact, 0.3) +
      r.obj({ t: 'e', cx: 590, cy: 680, rx: 150, ry: 42 }, { fill: p.stone, shade: p.stoneShade });
  return `<svg viewBox="0 0 1180 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${r.defs()}${g}</svg>`;
}
