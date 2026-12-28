/* ==========================================================================
   Anvil & Ember: weapon art.
   Every weapon is worked out pixel by pixel from its shape, metal, core gem,
   grip and grade, so no two choices ever look the same.
   ========================================================================== */
'use strict';

AE.weapons = (function () {
  const { Pix, rgb, mix, hash, noise } = AE.pix;

  /* ---------- palettes: [outline, dark, shade, mid, light, shine] ---------- */
  const METAL = {
    scrap: ['#17110e', '#3a2e28', '#5b4b41', '#7d6b5d', '#a08f7f', '#cbbcab'],
    copper: ['#2a0d06', '#6e2b13', '#a5491f', '#d3713a', '#f3a06a', '#ffdcb6'],
    steel: ['#10151b', '#35424f', '#5c6f80', '#8ea1b1', '#c2d1dc', '#f8fdff'],
    obsidian: ['#07050c', '#191426', '#2e2542', '#4b3d6b', '#8171b0', '#e2d6ff'],
    starmetal: ['#080d28', '#1c2a66', '#3150ab', '#5b87e0', '#a2caff', '#ffffff'],
    embersteel: ['#170705', '#3b1612', '#5f231a', '#8c3522', '#d9642c', '#ffd27a'],
    heartwood: ['#0b2018', '#1b5a41', '#2f9166', '#5fcf98', '#b3f5cb', '#ffffff']
  };
  const CORE = {
    none: null,
    ruby: ['#3a0508', '#8c1220', '#cb2a3c', '#f4606a', '#ffa79a', '#fff0ea'],
    sapphire: ['#071a3a', '#14489a', '#2a82dc', '#5fb8f8', '#aee3ff', '#ffffff'],
    emerald: ['#04281a', '#0d6b3c', '#1fa05a', '#52d683', '#a2f4b6', '#f4fff4'],
    moonstone: ['#26243a', '#6a6a96', '#9a9cc6', '#ccd0ec', '#eceefc', '#ffffff'],
    amethyst: ['#1e0a36', '#54208c', '#8342c8', '#b278ee', '#dab4ff', '#fdf6ff'],
    opal: ['#06262c', '#0f6b72', '#1fa8a2', '#5edac8', '#bff8e6', '#ffffff']
  };
  const GLOW = {
    none: null,
    ruby: '#ff5a3c',
    sapphire: '#57b8ff',
    emerald: '#57f08a',
    moonstone: '#dfe4ff',
    amethyst: '#b56bff',
    opal: '#46f0d8'
  };
  const GRIP = {
    plain: ['#1f1109', '#4a2c16', '#6d4524', '#8d5d32', '#ad7a48', '#c99a66'],
    leather: ['#1d0905', '#4a1c10', '#6f2d1b', '#934529', '#b7653f', '#d98f62'],
    linen: ['#2f2718', '#85745a', '#b4a07e', '#d8c8a6', '#f1e8cf', '#ffffff'],
    wool: ['#3a1210', '#a3332c', '#c9483c', '#f0e2c4', '#fff4dc', '#ffffff'],
    silk: ['#2a0620', '#6d1354', '#a5277c', '#d94f9f', '#ff9ccd', '#ffe3f2'],
    drake: ['#04201c', '#0d4a3f', '#197563', '#35a688', '#86dfba', '#dcfff0']
  };
  // Fittings (guards, bands, pommels) get grander with the grade.
  const FIT = [
    ['#14100e', '#2f2722', '#483c34', '#64574c', '#897a6d', '#ab9d8e'],
    ['#1d1208', '#4a2f17', '#6e4a24', '#956b37', '#bd9354', '#dfbc80'],
    ['#231505', '#6b4510', '#9b6b1d', '#c99531', '#eec25c', '#fff0b4'],
    ['#2a1500', '#8a5205', '#c18014', '#f1b233', '#ffd96c', '#fff9d6'],
    ['#331a00', '#a26109', '#dc961a', '#ffc941', '#ffea94', '#ffffff']
  ];

  /* ---------- shapes ----------------------------------------------------
     Each metal part is described lying down, along a line from 0 to len.
     lo(t) and hi(t) are its two edges. The billet it starts as is a bar.    */
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const swordHalf = (t) => (t < 0.8 ? 5.6 - 1.2 * t : 4.64 * Math.pow(1 - (t - 0.8) / 0.2, 0.75));
  const daggerHalf = (t) =>
    t < 0.22 ? 5.4 + 7 * t : 6.94 * Math.pow(1 - Math.pow((t - 0.22) / 0.78, 1.7), 0.9);
  const spearHalf = (t) =>
    t < 0.3 ? 2.2 + 6.6 * smooth(0, 0.3, t) : 8.8 * Math.pow(1 - (t - 0.3) / 0.7, 0.85);
  const SHAPES = {
    sword: {
      long: true,
      len: 88,
      from: 0,
      bar: [50, 7.5],
      lo: (t) => -swordHalf(t),
      hi: (t) => swordHalf(t)
    },
    dagger: {
      long: true,
      len: 52,
      from: 0,
      bar: [32, 7.5],
      lo: (t) => -daggerHalf(t),
      hi: (t) => daggerHalf(t)
    },
    spear: { long: true, len: 40, from: 0, bar: [28, 7], lo: (t) => -spearHalf(t), hi: (t) => spearHalf(t) },
    axe: {
      long: false,
      len: 44,
      from: -10,
      bar: [30, 9],
      lo: (t) => (t < 0.24 ? -6 : -6 - 12 * Math.pow((t - 0.24) / 0.76, 1.6)) * edgeRound(t, 0.9),
      hi: (t) => (t < 0.24 ? 7 : 7 + 19 * Math.pow((t - 0.24) / 0.76, 1.35)) * edgeRound(t, 0.86)
    },
    hammer: {
      long: false,
      len: 50,
      from: -25,
      bar: [36, 11],
      lo: (t) => -(Math.abs(t - 0.5) > 0.3 ? 13 : 10) + (t < 0.04 || t > 0.96 ? 2 : 0),
      hi: (t) => (Math.abs(t - 0.5) > 0.3 ? 13 : 10) - (t < 0.04 || t > 0.96 ? 2 : 0)
    },
    shield: {
      long: false,
      len: 62,
      from: -31,
      bar: [36, 14],
      lo: (t) => -34 + 3.5 * Math.pow(Math.abs(t - 0.5) * 2, 2) - (Math.abs(t - 0.5) < 0.04 ? 1 : 0),
      hi: (t) => 36 - 44 * Math.pow(Math.abs(t - 0.5) * 2, 2.3)
    }
  };
  function edgeRound(t, from) {
    return t <= from ? 1 : Math.sqrt(Math.max(0.12, 1 - Math.pow((t - from) / (1 - from), 2) * 0.88));
  }

  // The metal's outline part-way through hammering. p = 0 is a plain bar, 1 is finished.
  function metalAt(type, p) {
    const s = SHAPES[type],
      e = p * p * (3 - 2 * p);
    const len = s.bar[0] + (s.len - s.bar[0]) * e;
    const from = s.long ? 0 : s.from + ((1 - e) * (s.len - s.bar[0])) / 2;
    return {
      long: s.long,
      len,
      from,
      inside(a, c) {
        const t = (a - from) / len;
        if (t < 0 || t > 1) return false;
        const lo = -s.bar[1] + (s.lo(t) + s.bar[1]) * e,
          hi = s.bar[1] + (s.hi(t) - s.bar[1]) * e;
        return c >= lo && c <= hi;
      },
      across(a, c) {
        const t = Math.max(0, Math.min(1, (a - from) / len));
        const lo = -s.bar[1] + (s.lo(t) + s.bar[1]) * e,
          hi = s.bar[1] + (s.hi(t) - s.bar[1]) * e;
        return hi > lo ? ((c - lo) / (hi - lo)) * 2 - 1 : 0;
      },
      along: (a) => (a - from) / len
    };
  }

  /* ---------- metal surfaces ---------- */
  const tone = (pal, i) => pal[Math.max(1, Math.min(5, Math.round(i)))];

  // Colour of one spot of metal. a, c = where it is; u = how far across (-1..1).
  function metalPaint(d, a, c, u, long) {
    const pal = METAL[d.material],
      g = d.grade,
      s = d.seed || 1;
    let i;
    if (long) {
      i = u < -0.72 ? 4.4 : u < 0 ? 3.4 : u < 0.72 ? 2.2 : 3; // two bevels
      if (Math.abs(c) < 0.6) i = 4; // the ridge
    } else {
      i = 3.4 - u * 1.3 - (Math.abs(u) > 0.86 ? -0.7 * Math.sign(-u) : 0);
    }
    if (g >= 1) {
      // polish catches the light
      const band = (a + c * 0.9 + 400) % 34;
      if (band < 3) i += 1.1;
      else if (band < 5) i += 0.5;
    }
    if (g === 0)
      i += (noise(a / 3.2, c / 2.6, s) - 0.55) * 2.0; // hammer dents
    else if (g === 1) i += (noise(a / 4, c / 3, s) - 0.5) * 0.9;
    if (g >= 3) i += 0.25;

    switch (d.material) {
      case 'scrap':
        if (noise(a / 3, c / 3, s + 9) > 0.7) return hash(a, c, s) > 0.5 ? '#a2512c' : '#7c3a20';
        break;
      case 'copper':
        if (g < 4 && noise(a / 4, c / 3, s + 4) > 0.8 - (g === 0 ? 0.08 : 0))
          return hash(a, c, s) > 0.4 ? '#4f9e8c' : '#6fc0a8';
        break;
      case 'steel':
        if (noise(a / 22, c * 1.2, s + 2) > 0.8) i += 0.7;
        break;
      case 'obsidian': {
        const cx = Math.floor((a + c * 1.3) / 6),
          cy = Math.floor((c * 1.6 - a * 0.4) / 5);
        i = i * 0.72 + hash(cx, cy, s) * 2.6 - 0.5;
        if (hash(cx, cy, s + 1) > 0.86 && Math.abs(u) > 0.2) i = 5;
        break;
      }
      case 'starmetal':
        if (hash(Math.round(a), Math.round(c), s) > 0.955) return hash(a, c, 3) > 0.5 ? '#ffffff' : '#ffe9a0';
        i += (noise(a / 7, c / 5, s) - 0.5) * 1.2;
        break;
      case 'embersteel': {
        const n = noise(a / 5, c / 3.6, s + 7) + noise(a / 2.4, c / 2, s + 8) * 0.35;
        const crack = Math.abs(n - 0.68);
        if (crack < 0.035) return '#ffdc7a';
        if (crack < 0.075) return '#ff8a2e';
        i -= 0.4;
        break;
      }
      case 'heartwood': {
        const grain = Math.sin(c * 1.7 + noise(a / 9, c / 4, s) * 7);
        i = i * 0.85 + 0.2 + grain * 0.6;
        if (hash(Math.round(a), Math.round(c), s + 5) > 0.975) return '#ffc6e0';
        if (grain > 0.985) return '#ffe08c';
        break;
      }
    }
    return tone(pal, i);
  }

  // Red-hot metal: heat 0 (cold) to 1 (white hot).
  const HOT = ['#2a0f0b', '#5a1a10', '#96260f', '#d04414', '#f47a1c', '#ffb53a', '#ffe07a', '#fff8d8'];
  function heatColour(h) {
    const x = Math.max(0, Math.min(0.999, h)) * (HOT.length - 1),
      i = Math.floor(x);
    return mix(HOT[i], HOT[i + 1], x - i);
  }
  // How much hotter or cooler this spot looks than the rest, from its shape and a little noise.
  const heatShade = (a, c, u, long) =>
    (long ? (u < 0 ? 0.07 : -0.08) : -u * 0.09) +
    (noise(a / 5, c / 3, 5) - 0.5) * 0.16 -
    (Math.abs(u) > 0.8 ? 0.1 : 0);

  /* ---------- grips ---------- */
  function gripPaint(key, along, across, half) {
    const pal = GRIP[key],
      u = across / Math.max(1, half);
    const lit = u < -0.4 ? 1 : u > 0.45 ? -1 : 0;
    const y = Math.round(along),
      x = Math.round(across);
    switch (key) {
      case 'plain':
        return tone(pal, 3 + lit + (noise(x * 1.4, y / 7, 3) - 0.5) * 1.8);
      case 'leather':
        return (((y + x) % 4) + 4) % 4 === 0 ? pal[1] : tone(pal, 3 + lit);
      case 'linen':
        return (((y - x) % 4) + 4) % 4 === 0 ? pal[1] : tone(pal, 3.6 + lit);
      case 'wool': {
        const z = (((y + Math.abs(x)) % 6) + 6) % 6;
        return z < 2 ? tone(pal, 2 + (lit > 0 ? 0 : -1)) : tone(pal, 3 + (lit > 0 ? 1 : 0));
      }
      case 'silk':
        return (((y + x * 2) % 7) + 7) % 7 < 2 ? tone(pal, 5 + lit) : tone(pal, 3 + lit);
      case 'drake': {
        const r = ((y % 3) + 3) % 3,
          o = Math.floor(y / 3) % 2;
        return r === 2 || ((((x + o) % 2) + 2) % 2 === 0 && r === 0)
          ? pal[1]
          : tone(pal, 3 + lit + (r === 1 ? 1 : 0));
      }
    }
    return pal[3];
  }

  /* ---------- the finished article ---------- */
  // Pivot points for the upright drawing: where the hand part starts, how tall it all is.
  const FRAME = {
    sword: { w: 60, h: 138, base: 94 },
    dagger: { w: 56, h: 92, base: 59 },
    spear: { w: 48, h: 152, base: 46 },
    axe: { w: 74, h: 136, base: 36 },
    hammer: { w: 72, h: 136, base: 32 },
    shield: { w: 104, h: 96, base: 47 }
  };

  function gemAt(p, d, cx, cy, r) {
    const pal = CORE[d.gem];
    if (!pal) return;
    p.part(
      (x, y) => Math.abs(x - cx) + Math.abs(y - cy) <= r + 0.4,
      (x, y) => {
        const u = x - cx,
          v = y - cy;
        if (u + v < -r * 0.55) return pal[5];
        if (u + v < -r * 0.1) return pal[4];
        if (u > 0 && v > 0) return pal[2];
        return pal[3];
      },
      pal[0]
    );
  }

  function build(d) {
    const f = FRAME[d.type],
      p = new Pix(f.w, f.h),
      cx = Math.floor(f.w / 2),
      g = d.grade;
    const fit = FIT[g],
      fx = (i) => tone(fit, i),
      s = d.seed || 1;
    const shape = metalAt(d.type, 1),
      metalEdge = METAL[d.material][0];
    const gem = CORE[d.gem],
      rune = gem ? gem[4] : METAL[d.material][5];
    const chip = (a) => (g === 0 && noise(a / 2.2, 1, s) > 0.72 ? 1.3 : 0);
    const bend = (y) => (g === 0 ? Math.sin(y / 17 + (s % 7)) * 1.3 : 0);
    const half = (h) => (x, y, y0, y1) => y >= y0 && y <= y1 && Math.abs(x - cx) <= h;

    // A round-ish bar across the page, used for handles.
    const pole = (y0, y1, h, paint, edge) =>
      p.part(
        (x, y) => half(h)(x, y, y0, y1),
        (x, y) => paint(y - y0, x - cx, h),
        edge
      );
    const wood = (a, c, h) => gripPaint('plain', a, c, h);
    const wrap = (y0, y1, h) => {
      const fuzzy = d.grip === 'wool' ? 1 : 0;
      p.part(
        (x, y) => y >= y0 && y <= y1 && Math.abs(x - cx) <= h + (fuzzy && hash(x, y, 2) > 0.4 ? 1 : 0),
        (x, y) => gripPaint(d.grip, y - y0, x - cx, h),
        GRIP[d.grip][0]
      );
    };
    const band = (y0, hgt, h) =>
      p.part(
        (x, y) => y >= y0 && y < y0 + hgt && Math.abs(x - cx) <= h,
        (x, y) => fx(3 - (x - cx) / h + (y === y0 ? 1 : 0)),
        fit[0]
      );
    const ribbon = (y0) => {
      // silk always leaves a flutter or two
      if (d.grip !== 'silk') return;
      const pal = GRIP.silk;
      for (let i = 0; i < 17; i++) {
        const w = Math.sin(i / 3) * 2.2;
        p.rect(
          Math.round(cx + 3 + i * 0.75),
          Math.round(y0 + i * 0.9 + w),
          3,
          2,
          i % 5 < 2 ? pal[4] : pal[3]
        );
        if (i < 13)
          p.rect(
            Math.round(cx - 5 - i * 0.55),
            Math.round(y0 + 1 + i + w * 0.7),
            3,
            2,
            i % 5 < 2 ? pal[3] : pal[2]
          );
      }
    };

    if (d.type === 'sword' || d.type === 'dagger') {
      const base = f.base,
        blade = SHAPES[d.type],
        big = d.type === 'sword';
      const gripLen = big ? 24 : 17,
        gh = 2.4;
      const gy = base + 1;
      ribbon(gy + gripLen);
      p.part(
        (x, y) => {
          const a = base - y,
            c = x - cx - bend(y);
          return shape.inside(a, c + (c > 0 ? chip(a) : -chip(a + 50)));
        },
        (x, y) => {
          const a = base - y,
            c = x - cx - bend(y);
          return metalPaint(d, a, c, shape.across(a, c), true);
        },
        metalEdge
      );
      if (g >= 2) {
        // the groove, with runes on the best work
        const top = base - Math.round(blade.len * 0.66);
        for (let y = top; y < base - 3; y++) {
          p.set(cx - 1, y, METAL[d.material][1]);
          p.set(cx, y, METAL[d.material][2]);
          p.set(cx + 1, y, METAL[d.material][4]);
          if (g >= 3 && (y - top) % 6 < 3) {
            p.set(cx, y, rune);
            if ((y - top) % 6 === 1) {
              p.set(cx - 1, y, rune);
              if (g === 4) p.set(cx + 1, y, rune);
            }
          }
        }
      }
      // guard
      const gw = (big ? [9, 11, 13, 14, 15] : [7, 8, 9, 10, 11])[g];
      if (g === 4) wings(p, cx, gy - 1, big ? 24 : 19, fit);
      wrap(gy + 4, gy + 3 + gripLen, gh);
      p.part(
        (x, y) => {
          const u = Math.abs(x - cx);
          if (u > gw) return false;
          const curl =
            g === 0
              ? 0
              : g === 1
                ? 0
                : g === 4
                  ? Math.pow(u / gw, 2) * 8
                  : Math.pow(u / gw, 2) * (g === 3 ? 5 : 3);
          const mid = gy + 1 - curl,
            th = (g === 4 ? 2.6 - (u / gw) * 1.2 : 2) + (g >= 3 && u > gw - 3 ? 1 : 0);
          return Math.abs(y - mid) <= th;
        },
        (x, y) =>
          fx(
            3.4 -
              ((x - cx) / gw) * 0.8 -
              (y > gy + 1 ? 1 : 0) +
              (Math.abs(x - cx) % 5 === 2 && g >= 3 ? 1 : 0)
          ),
        fit[0]
      );
      if (g >= 3)
        p.part(
          (x, y) =>
            y <= gy &&
            y >= gy - (g === 4 ? 15 : 9) &&
            Math.abs(x - cx) <= (big ? 5.4 : 5.8) * (1 - Math.pow((gy - y) / (g === 4 ? 16 : 10), 1.5)), // a gold collar
          (x, y) => fx(3.8 - (x - cx) * 0.22),
          fit[0]
        );
      // pommel
      const py = gy + 5 + gripLen,
        pr = big ? [2, 3, 3, 4, 4][g] : [2, 2, 3, 3, 4][g];
      p.part(
        (x, y) => Math.hypot(x - cx, y - py - 1) <= pr + 0.4,
        (x, y) => fx(3.6 - (x - cx + y - py) * 0.5),
        fit[0]
      );
      if (g >= 3 && gem) gemAt(p, d, cx, py + 1, g === 4 ? 2 : 1);
      gemAt(p, d, cx, gy + 1, g >= 3 ? 4 : 3);
    }

    if (d.type === 'spear') {
      const base = f.base;
      ribbon(base + 6);
      pole(base - 2, f.h - 6, 1.6, wood, GRIP.plain[0]);
      wrap(base + 40, base + 62, 2);
      p.part(
        (x, y) => {
          const a = base - y,
            c = x - cx - bend(y) * 0.6;
          return shape.inside(a, c + (c > 0 ? chip(a) : -chip(a + 50)));
        },
        (x, y) => {
          const a = base - y,
            c = x - cx - bend(y) * 0.6;
          return metalPaint(d, a, c, shape.across(a, c), true);
        },
        metalEdge
      );
      if (g >= 2)
        for (let y = base - 25; y < base - 3; y++) {
          p.set(cx, y, METAL[d.material][1]);
          if (g >= 3 && y % 4 < 2) p.set(cx, y, rune);
        }
      band(base - 1, 5 + (g >= 2 ? 2 : 0), 3);
      if (g === 4) wings(p, cx, base - 1, 18, fit);
      else if (g >= 2)
        for (const side of [-1, 1])
          for (let i = 0; i < 3 + g * 2; i++)
            // side lugs, wings on the best
            p.rect(
              cx + side * (3 + i) - (side < 0 ? 1 : 0),
              Math.round(base - Math.pow(i / 3, 1.4)),
              2,
              2,
              fx(4 - i / 4)
            );
      band(base + 38, 2, 2.6);
      band(base + 63, 2, 2.6);
      p.part(
        (x, y) => y >= f.h - 7 && y <= f.h - 2 && Math.abs(x - cx) <= 2.4 - (y - f.h + 7) * 0.35,
        (x, y) => fx(3.4 - (x - cx) * 0.4),
        fit[0]
      );
      gemAt(p, d, cx, base + 2, g >= 3 ? 4 : 3);
    }

    if (d.type === 'axe') {
      const cy = f.base,
        twin = g === 4;
      const ox = twin ? 0 : -8,
        ax = cx + ox;
      const haft = (x) => Math.abs(x - ax);
      if (d.grip === 'silk') ribbonAt(p, ax, 104);
      p.part(
        (x, y) => y >= 8 && y <= f.h - 6 && haft(x - bend(y) * 0.7) <= 2.2,
        (x, y) => gripPaint('plain', y, x - ax, 2.2),
        GRIP.plain[0]
      );
      gripBand(p, d, ax, 84, 112, 2.6);
      const headPaint = (dir) => [
        (x, y) => {
          const a = (x - ax) * dir;
          return shape.inside(a, y - cy) && !(a > 30 && chip(y) > 1) && (!twin || a > -3);
        },
        (x, y) => {
          const a = (x - ax) * dir,
            c = y - cy,
            u = shape.across(a, c),
            t = shape.along(a);
          if (t > 0.86)
            return tone(METAL[d.material], g === 0 ? 3.6 + noise(y / 2, 1, s) : 4.6 - (u > 0.3 ? 0.8 : 0)); // the ground edge
          if (t > 0.83) return METAL[d.material][2];
          return metalPaint(d, a, c, u, false);
        }
      ];
      if (twin) {
        const b = headPaint(-1);
        p.part(b[0], b[1], metalEdge);
      }
      const h = headPaint(1);
      p.part(h[0], h[1], metalEdge);
      if (g >= 2)
        for (const dir of twin ? [-1, 1] : [1]) {
          // engraving that follows the cheek
          for (let i = 0; i < 14; i++) {
            const a = 7 + i,
              y = cy + 1 + Math.sin(i / 2.1) * (2 + i * 0.35);
            p.set(ax + a * dir, y, g >= 3 ? rune : METAL[d.material][1]);
          }
          if (g >= 3)
            for (let i = 0; i < 9; i++)
              p.set(
                ax + (22 + Math.round(Math.cos((i / 8) * Math.PI - Math.PI / 2) * 2)) * dir,
                cy - 8 + i * 2,
                fx(4)
              );
        }
      p.part(
        (x, y) => haft(x) <= 3.6 && Math.abs(y - cy) <= 8,
        (x, y) => fx(3.3 - (x - ax) * 0.4 + (Math.abs(y - cy) > 6 ? 1 : 0)),
        fit[0]
      );
      p.part(
        (x, y) => haft(x) <= 2.6 - Math.max(0, 7 - y) * 0.6 && y >= 3 && y <= 9,
        (x, y) => fx(4 - (x - ax) * 0.5),
        fit[0]
      );
      bandAt(p, fit, ax, f.h - 7, 4, 3);
      bandAt(p, fit, ax, 82, 2, 3);
      bandAt(p, fit, ax, 113, 2, 3);
      gemAt(p, d, ax, cy, g >= 3 ? 4 : 3);
    }

    if (d.type === 'hammer') {
      const cy = f.base;
      if (d.grip === 'silk') ribbonAt(p, cx, 104);
      p.part(
        (x, y) => y >= cy && y <= f.h - 6 && Math.abs(x - cx - bend(y) * 0.7) <= 2.6,
        (x, y) => gripPaint('plain', y, x - cx, 2.6),
        GRIP.plain[0]
      );
      gripBand(p, d, cx, 84, 114, 3);
      if (g === 4) wings(p, cx, cy - 10, 24, fit, -0.15);
      p.part(
        (x, y) => shape.inside(x - cx, y - cy) && !(g === 0 && chip(x + y * 3) > 1 && Math.abs(x - cx) > 22),
        (x, y) => {
          const a = x - cx,
            c = y - cy;
          const face = Math.abs(a) > 15;
          let col = metalPaint(d, a, c, shape.across(a, c), false);
          if (face && Math.abs(Math.abs(a) - 16) < 1) col = METAL[d.material][1];
          return col;
        },
        metalEdge
      );
      if (g >= 1)
        for (const side of [-1, 1])
          p.part(
            (x, y) => {
              const a = (x - cx) * side;
              return a >= 9 && a <= 11 && Math.abs(y - cy) <= 10;
            },
            (x, y) => fx(3.6 - (y - cy) * 0.14),
            fit[0]
          );
      if (g >= 2)
        for (let i = 0; i < 16; i++) {
          const y = cy + Math.sin(i / 1.8) * 3;
          p.set(cx + 14 + (i % 8) + 1, y, g >= 3 ? rune : METAL[d.material][1]);
          p.set(cx - 14 - (i % 8) - 1, y, g >= 3 ? rune : METAL[d.material][1]);
        }
      if (g >= 3)
        for (const side of [-1, 1])
          p.part(
            (x, y) => {
              const a = (x - cx) * side;
              return a >= 24 && a <= 26 + (g === 4 ? 1 : 0) && Math.abs(y - cy) <= 12;
            },
            (x, y) => fx(4 - (y - cy) * 0.12),
            fit[0]
          );
      p.part(
        (x, y) => Math.abs(x - cx) <= 6 && Math.abs(y - cy) <= 12 + (g >= 2 ? 1 : 0),
        (x, y) => fx(3.4 - (x - cx) * 0.18 - (y - cy) * 0.06),
        fit[0]
      );
      const peak = [2, 3, 5, 6, 9][g];
      p.part(
        (x, y) =>
          y <= cy - 13 && y >= cy - 14 - peak && Math.abs(x - cx) <= 4 * (1 - (cy - 13 - y) / (peak + 2)),
        (x, y) => fx(4 - (x - cx) * 0.4),
        fit[0]
      );
      bandAt(p, fit, cx, f.h - 7, 5, 3.6);
      bandAt(p, fit, cx, 82, 2, 3.4);
      bandAt(p, fit, cx, 115, 2, 3.4);
      gemAt(p, d, cx, cy, g >= 3 ? 5 : 4);
    }

    if (d.type === 'shield') {
      const cy = f.base;
      if (d.grip === 'silk') {
        ribbonAt(p, cx - 24, 62);
        ribbonAt(p, cx + 18, 62);
      }
      const inside = (x, y, shrink) => {
        // same outline, pulled in by a few pixels
        const k = 1 + shrink / 31,
          a = (x - cx) * k,
          c = (y - cy) * (1 + shrink / 35);
        return shape.inside(a, c - (g === 0 ? chip(x * 2 + y) * 0.8 : 0));
      };
      if (g === 4)
        for (const side of [-1, 1])
          for (let i = 3; i >= 0; i--) {
            // broad wings at the shoulders
            const an = -0.95 + i * 0.34;
            feather(p, cx + side * 20, cy - 24 + i * 5, side > 0 ? an : Math.PI - an, 30 - i * 3, 3.7, fit);
          }
      if (g >= 3)
        p.part(
          (x, y) =>
            Math.abs(x - cx) <= 7 - (cy - 34 - y) * 0.9 + (Math.abs(x - cx) % 5 === 0 ? 2 : 0) &&
            y <= cy - 32 &&
            y >= cy - 41,
          (x, y) => fx(4 - (x - cx) * 0.2),
          fit[0]
        );
      p.part(
        (x, y) => inside(x, y, 0),
        (x, y) => {
          const c = gripPaint(d.grip, x + y, Math.atan2(y - cy, x - cx) * 7, 40);
          return x + y < cx + cy ? c : mix(c, '#000000', 0.22);
        },
        GRIP[d.grip][0]
      );
      p.part(
        (x, y) => inside(x, y, 4.5),
        (x, y) => {
          const a = x - cx,
            c = y - cy,
            q = a < 0 !== c < -2;
          const col = metalPaint(d, a, c, shape.across(a, c), false);
          return g >= 1 && q ? mix(col, METAL[d.material][1], 0.42) : col;
        },
        METAL[d.material][0]
      );
      if (g >= 1) {
        // bands across the face
        p.part(
          (x, y) => inside(x, y, 5) && Math.abs(x - cx) <= 1.6,
          (x, y) => fx(3.6 - (x - cx) * 0.6),
          fit[0]
        );
        p.part(
          (x, y) => inside(x, y, 5) && Math.abs(y - cy + 2) <= 1.6,
          (x, y) => fx(3.6 - (y - cy + 2) * 0.6),
          fit[0]
        );
      }
      if (g >= 2)
        for (const [dx, dy] of [
          [-15, -18],
          [15, -18],
          [-12, 11],
          [12, 11]
        ]) {
          // a badge in each quarter
          p.dots(
            [
              [cx + dx, cy + dy - 3],
              [cx + dx - 1, cy + dy - 2],
              [cx + dx, cy + dy - 2],
              [cx + dx + 1, cy + dy - 2],
              [cx + dx - 3, cy + dy],
              [cx + dx - 2, cy + dy],
              [cx + dx + 2, cy + dy],
              [cx + dx + 3, cy + dy],
              [cx + dx, cy + dy],
              [cx + dx - 1, cy + dy + 2],
              [cx + dx, cy + dy + 2],
              [cx + dx + 1, cy + dy + 2],
              [cx + dx, cy + dy + 3]
            ],
            g >= 3 ? rune : fx(4)
          );
          if (g === 4)
            p.dots(
              [
                [cx + dx - 1, cy + dy - 1],
                [cx + dx + 1, cy + dy - 1],
                [cx + dx - 1, cy + dy + 1],
                [cx + dx + 1, cy + dy + 1]
              ],
              fx(5)
            );
        }
      const rivets = 12 + g * 3;
      for (let i = 0; i < rivets; i++) {
        // studs round the rim
        const an = (i / rivets) * Math.PI * 2;
        let r = 44;
        while (r > 5 && !inside(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 3)) r--;
        const x = Math.round(cx + Math.cos(an) * r),
          y = Math.round(cy + Math.sin(an) * r);
        p.set(x, y, fx(5));
        p.set(x + 1, y, fx(3));
        p.set(x, y + 1, fx(2));
      }
      const br = [6, 7, 8, 9, 10][g];
      p.part(
        (x, y) => Math.hypot(x - cx, y - cy + 2) <= br + 0.3,
        (x, y) => fx(3.8 - (x - cx + y - cy + 2) * 0.17),
        fit[0]
      );
      if (g === 4)
        for (let i = 0; i < 8; i++) {
          const an = (i / 8) * Math.PI * 2 + 0.39;
          p.line(
            cx + Math.cos(an) * 11,
            cy - 2 + Math.sin(an) * 11,
            cx + Math.cos(an) * 15,
            cy - 2 + Math.sin(an) * 15,
            fx(5),
            2
          );
        }
      gemAt(p, d, cx, cy - 2, g >= 3 ? 6 : 5);
    }
    return p;
  }

  // One golden feather, from (x0, y0) outwards at an angle.
  function feather(p, x0, y0, angle, len, wide, fit) {
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    p.part(
      (x, y) => {
        const u = (x - x0) * ca + (y - y0) * sa,
          v = -(x - x0) * sa + (y - y0) * ca;
        return (
          u >= 0 &&
          u <= len &&
          Math.abs(v) <= wide * Math.sqrt(Math.max(0, 1 - Math.pow((u / len) * 1.02, 3)))
        );
      },
      (x, y) => {
        const v = -(x - x0) * sa + (y - y0) * ca;
        return Math.abs(v) < 0.6 ? fit[5] : v < 0 ? fit[4] : fit[3];
      },
      fit[0]
    );
  }
  function wings(p, cx, cy, reach, fit, tilt) {
    for (const side of [-1, 1])
      for (let i = 2; i >= 0; i--) {
        const a = -(0.25 + i * 0.42) + (tilt || 0);
        feather(p, cx + side * 3, cy, side > 0 ? a : Math.PI - a, reach * (1 - i * 0.16), 2.3, fit);
      }
  }
  function bandAt(p, fit, ax, y0, hgt, h) {
    p.part(
      (x, y) => y >= y0 && y < y0 + hgt && Math.abs(x - ax) <= h,
      (x, y) => tone(fit, 3 - (x - ax) / h + (y === y0 ? 1 : 0)),
      fit[0]
    );
  }
  function gripBand(p, d, ax, y0, y1, h) {
    const fuzzy = d.grip === 'wool';
    p.part(
      (x, y) => y >= y0 && y <= y1 && Math.abs(x - ax) <= h + (fuzzy && hash(x, y, 2) > 0.4 ? 1 : 0),
      (x, y) => gripPaint(d.grip, y - y0, x - ax, h),
      GRIP[d.grip][0]
    );
  }
  function ribbonAt(p, ax, y0) {
    const pal = GRIP.silk;
    for (let i = 0; i < 18; i++) {
      const w = Math.sin(i / 3) * 2;
      p.rect(Math.round(ax + 3 + i * 0.7), Math.round(y0 + i + w), 3, 2, i % 5 < 2 ? pal[4] : pal[3]);
    }
  }

  /* ---------- cached canvases ---------- */
  const cache = new Map();
  function keep(key, makeIt) {
    let c = cache.get(key);
    if (!c) {
      if (cache.size > 160) cache.delete(cache.keys().next().value);
      c = makeIt();
      cache.set(key, c);
    }
    return c;
  }
  const keyOf = (d) => [d.type, d.material, d.gem, d.grip, d.grade, d.seed].join('|');

  // The whole weapon, standing upright.
  const full = (d) => keep('full|' + keyOf(d), () => build(d).canvas());

  // A small version for lists: every other pixel would look ragged, so blend 2x2 blocks.
  const thumb = (d) =>
    keep('thumb|' + keyOf(d), () => {
      const src = full(d),
        w = Math.ceil(src.width / 2),
        h = Math.ceil(src.height / 2);
      const c = AE.pix.make(w, h),
        g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, w, h);
      const b = src.box,
        x = Math.floor(b.x / 2),
        y = Math.floor(b.y / 2);
      c.box = {
        x,
        y,
        w: Math.min(w, Math.ceil((b.x + b.w) / 2)) - x,
        h: Math.min(h, Math.ceil((b.y + b.h) / 2)) - y
      };
      return c;
    });

  // The metal part-way through its making: which pixels are metal, their cold colour and how they
  // take the heat. Worked out once per shape, so changing temperature is almost free.
  const shapes = new Map();
  function shapeOf(d, step) {
    const key = [d.type, d.material, d.seed, step].join('|');
    let s = shapes.get(key);
    if (s) return s;
    const m = metalAt(d.type, step),
      big = m.long ? 1.45 : 1.2,
      pad = 4,
      plain = Object.assign({}, d, { grade: 0 });
    const w = Math.ceil(m.len * big) + pad * 2,
      h = m.long ? 34 : Math.ceil((d.type === 'shield' ? 76 : 56) * big);
    const oy = m.long ? 17 : (d.type === 'shield' ? 42 : d.type === 'axe' ? 24 : 26) * big,
      wobble = Array.from({ length: w }, (_, x) => (1 - step) * (noise(x / 5, 2, d.seed || 1) - 0.5) * 2);
    const mask = new Uint8Array(w * h),
      cold = new Uint8Array(w * h * 3),
      shade = new Float32Array(w * h),
      at = (x, y) => ({ a: (x - pad) / big + m.from, c: (y - oy) / big });
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const { a, c } = at(x, y);
        if (!m.inside(a, c + wobble[x])) continue;
        const i = y * w + x,
          u = m.across(a, c),
          p = rgb(metalPaint(plain, a, c, u, m.long));
        mask[i] = 1;
        shade[i] = heatShade(a, c, u, m.long);
        cold[i * 3] = p[0];
        cold[i * 3 + 1] = p[1];
        cold[i * 3 + 2] = p[2];
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (
          !mask[i] &&
          ((x && mask[i - 1] === 1) ||
            (x < w - 1 && mask[i + 1] === 1) ||
            (y && mask[i - w] === 1) ||
            (y < h - 1 && mask[i + w] === 1))
        )
          mask[i] = 2;
      }
    if (shapes.size > 60) shapes.delete(shapes.keys().next().value);
    shapes.set(key, (s = { w, h, oy, mask, cold, shade, m, at, x0: pad, x1: pad + m.len * big }));
    return s;
  }
  // A 64-step table of glowing colours, each leaning a little towards the metal's own.
  const tables = {};
  const hotTable = (key) =>
    tables[key] ||
    (tables[key] = Array.from({ length: 64 }, (_, i) => rgb(mix(heatColour(i / 63), METAL[key][4], 0.2))));

  // Just the metal, lying down on the anvil. heat = 0..1, p = how finished it is.
  // Returns { canvas, x0, x1, oy }: where the metal starts and ends inside the picture.
  function metal(d, p, heat, dull) {
    const step = Math.round(p * 16) / 16,
      hq = Math.round(heat * 32) / 32;
    return keep(['metal', d.type, d.material, d.seed, step, hq, dull ? 1 : 0].join('|'), () => {
      const s = shapeOf(d, step),
        cv = AE.pix.make(s.w, s.h),
        g = cv.getContext('2d'),
        img = g.createImageData(s.w, s.h),
        out = img.data;
      const edge = rgb(hq > 0.3 ? mix('#2a0f0b', '#7a2410', hq) : METAL[d.material][0]),
        hot = hotTable(d.material),
        k = Math.min(1, hq * 1.7) * 0.93,
        look = Object.assign({}, d, { grade: dull ? 0 : 2 });
      for (let i = 0; i < s.mask.length; i++) {
        if (!s.mask[i]) continue;
        let r, gr, b;
        if (s.mask[i] === 2) [r, gr, b] = edge;
        else if (hq > 0.02) {
          const c = hot[Math.max(0, Math.min(63, Math.round((hq + s.shade[i]) * 63)))];
          r = s.cold[i * 3] + (c[0] - s.cold[i * 3]) * k;
          gr = s.cold[i * 3 + 1] + (c[1] - s.cold[i * 3 + 1]) * k;
          b = s.cold[i * 3 + 2] + (c[2] - s.cold[i * 3 + 2]) * k;
        } else {
          const { a, c } = s.at(i % s.w, (i / s.w) | 0),
            col = metalPaint(look, a, c, s.m.across(a, c), s.m.long);
          [r, gr, b] = rgb(dull ? mix(col, '#4a423c', 0.5) : col);
        }
        out[i * 4] = r;
        out[i * 4 + 1] = gr;
        out[i * 4 + 2] = b;
        out[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      cv.mask = s.mask;
      return { canvas: cv, x0: s.x0, x1: s.x1, oy: s.oy };
    });
  }

  return { METAL, CORE, GLOW, GRIP, FIT, FRAME, full, thumb, metal, gripPaint, metalPaint };
})();
