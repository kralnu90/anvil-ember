/* ==========================================================================
   Anvil & Ember: the pixel toolbox.
   Pix is a tiny grid of coloured squares with a few drawing tools. Every
   picture in the game is painted on one of these, in code.
   ========================================================================== */
'use strict';

AE.pix = (function () {
  /* ---------- colour helpers ---------- */
  const rgbCache = new Map();
  function rgb(hex) {
    let c = rgbCache.get(hex);
    if (!c) {
      const h = hex.length === 4 ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3] : hex;
      c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      rgbCache.set(hex, c);
    }
    return c;
  }
  const hex2 = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  const mixCache = new Map();
  function mix(a, b, t) {
    const key = a + b + (t = Math.round(t * 32) / 32);
    let c = mixCache.get(key);
    if (!c) {
      const A = rgb(a),
        B = rgb(b);
      c =
        '#' +
        hex2(A[0] + (B[0] - A[0]) * t) +
        hex2(A[1] + (B[1] - A[1]) * t) +
        hex2(A[2] + (B[2] - A[2]) * t);
      mixCache.set(key, c);
    }
    return c;
  }
  const rgba = (hex, a) => {
    const c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };

  /* ---------- repeatable randomness ---------- */
  function seeded(seed) {
    let a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // Soft blobby noise, 0..1
  function noise(x, y, s) {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s),
      b = hash(xi + 1, yi, s),
      c = hash(xi, yi + 1, s),
      d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* ---------- the grid ---------- */
  class Pix {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.d = new Array(w * h).fill(null);
    }
    set(x, y, c) {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
      return this;
    }
    get(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null;
    }
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
      return this;
    }
    dots(list, c) {
      for (const p of list) this.set(p[0], p[1], c);
      return this;
    }
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const u = (x - cx) / (rx + 0.01),
            v = (y - cy) / (ry + 0.01);
          if (u * u + v * v <= 1) this.set(x, y, typeof c === 'function' ? c(u, v, x, y) : c);
        }
      return this;
    }
    line(x0, y0, x1, y1, c, thick) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n,
          y = y0 + ((y1 - y0) * i) / n;
        if (thick > 1)
          this.rect(Math.round(x - thick / 2 + 0.5), Math.round(y - thick / 2 + 0.5), thick, thick, c);
        else this.set(x, y, c);
      }
      return this;
    }
    // Paints rows from text, one letter per pixel, using a letter-to-colour key.
    art(x, y, rows, key) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = key[row[i]];
          if (c) this.set(x + i, y + j, c);
        }
      });
      return this;
    }
    // A filled shape with its own dark outline, so parts read clearly where they overlap.
    // inside(x, y) says what's in; paint(x, y) picks the colour.
    part(inside, paint, edge) {
      const m = new Uint8Array(this.w * this.h);
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) if (inside(x, y)) m[y * this.w + x] = 1;
      const at = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && m[y * this.w + x];
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          if (at(x, y)) this.d[y * this.w + x] = paint(x, y);
          else if (edge && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)))
            this.d[y * this.w + x] = edge;
        }
      return this;
    }
    outline(c) {
      const add = [];
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++)
          if (
            !this.get(x, y) &&
            (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))
          )
            add.push([x, y]);
      return this.dots(add, c);
    }
    paste(o, ox, oy) {
      for (let y = 0; y < o.h; y++)
        for (let x = 0; x < o.w; x++) {
          const c = o.d[y * o.w + x];
          if (c) this.set(ox + x, oy + y, c);
        }
      return this;
    }
    flipped() {
      const o = new Pix(this.w, this.h);
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) o.d[y * this.w + (this.w - 1 - x)] = this.d[y * this.w + x];
      return o;
    }
    // The finished picture, plus two notes about it: mask (which squares are painted) and
    // box (the painted area), so nobody has to read the pixels back later.
    canvas() {
      const cv = make(this.w, this.h),
        g = cv.getContext('2d'),
        img = g.createImageData(this.w, this.h),
        mask = new Uint8Array(this.w * this.h);
      let x0 = this.w,
        y0 = this.h,
        x1 = -1,
        y1 = -1;
      this.d.forEach((c, i) => {
        if (!c) return;
        const p = rgb(c),
          x = i % this.w,
          y = (i / this.w) | 0;
        img.data[i * 4] = p[0];
        img.data[i * 4 + 1] = p[1];
        img.data[i * 4 + 2] = p[2];
        img.data[i * 4 + 3] = 255;
        mask[i] = 1;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      });
      g.putImageData(img, 0, 0);
      cv.mask = mask;
      cv.box = x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      return cv;
    }
  }

  function make(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    return c;
  }

  /* ---------- chunky lettering for titles and stamps ---------- */
  const GLYPHS = {
    A: ['.####.', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
    B: ['#####.', '##..##', '##..##', '#####.', '##..##', '##..##', '#####.'],
    C: ['.#####', '##....', '##....', '##....', '##....', '##....', '.#####'],
    D: ['#####.', '##..##', '##..##', '##..##', '##..##', '##..##', '#####.'],
    E: ['######', '##....', '##....', '#####.', '##....', '##....', '######'],
    F: ['######', '##....', '##....', '#####.', '##....', '##....', '##....'],
    G: ['.#####', '##....', '##....', '##.###', '##..##', '##..##', '.#####'],
    H: ['##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
    I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '####'],
    J: ['..####', '....##', '....##', '....##', '##..##', '##..##', '.####.'],
    K: ['##..##', '##.##.', '####..', '###...', '####..', '##.##.', '##..##'],
    L: ['##....', '##....', '##....', '##....', '##....', '##....', '######'],
    M: ['##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##'],
    N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'],
    O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
    P: ['#####.', '##..##', '##..##', '#####.', '##....', '##....', '##....'],
    Q: ['.####.', '##..##', '##..##', '##..##', '##..##', '##.##.', '.###.#'],
    R: ['#####.', '##..##', '##..##', '#####.', '####..', '##.##.', '##..##'],
    S: ['.#####', '##....', '##....', '.####.', '....##', '....##', '#####.'],
    T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
    U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
    V: ['##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
    W: ['##...##', '##...##', '##...##', '##.#.##', '#######', '###.###', '##...##'],
    X: ['##..##', '##..##', '.####.', '..##..', '.####.', '##..##', '##..##'],
    Y: ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..'],
    Z: ['######', '....##', '...##.', '..##..', '.##...', '##....', '######'],
    '&': ['.###...', '##.##..', '##.##..', '.###...', '##.####', '##..##.', '.###.##'],
    '!': ['##', '##', '##', '##', '##', '..', '##'],
    ' ': ['...', '...', '...', '...', '...', '...', '...']
  };
  // Lettering as a Pix. size = squares per dot; ramp = colours from top to bottom.
  function lettering(text, size, ramp, edge) {
    const glyphs = text
      .toUpperCase()
      .split('')
      .map((c) => GLYPHS[c] || GLYPHS[' ']);
    const w = glyphs.reduce((a, g) => a + g[0].length + 1, -1),
      pad = edge ? 1 : 0;
    const p = new Pix(w * size + pad * 2, 7 * size + pad * 2 + (edge ? 1 : 0));
    let x = 0;
    glyphs.forEach((g) => {
      g.forEach((row, j) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === '#')
            for (let a = 0; a < size; a++)
              for (let b = 0; b < size; b++) {
                const y = j * size + b;
                p.set(
                  pad + (x + i) * size + a,
                  pad + y,
                  ramp[Math.min(ramp.length - 1, Math.floor((y / (7 * size)) * ramp.length))]
                );
              }
      });
      x += g[0].length + 1;
    });
    if (edge) {
      p.outline(edge);
    }
    return p;
  }

  return { Pix, rgb, mix, rgba, seeded, hash, noise, make, lettering };
})();
