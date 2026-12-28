/* ==========================================================================
   Anvil & Ember: the living picture behind every screen.
   One low-resolution canvas (each art pixel is 2 screen pixels) showing the
   forge, the close-ups for each stage, the reveal and the final dawn.
   The rest of the game tells it which view to show and when things happen.
   ========================================================================== */
'use strict';

AE.scene = (function () {
  const { Pix, mix, rgba, hash, noise, make } = AE.pix;
  const SCALE = 2;
  let cv,
    g,
    W = 180,
    H = 320,
    t = 0;
  let view = 'forge',
    data = {},
    calm = false;
  const rect = { x: 0, y: 0, w: 180, h: 200 }; // the clear window the current screen leaves for us
  const room = { floor: 200, target: 200, day: 3, upgrades: {}, golden: false, display: [] };
  let shakeT = 0,
    shakeSize = 0,
    flash = 0,
    flashColour = '#fff3d0';

  const R = (c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

  /* ---------- soft light, dithered so it still looks like pixels ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const glows = new Map();
  function glowSprite(colour, r) {
    const key = colour + r;
    let c = glows.get(key);
    if (!c) {
      c = make(r * 2, r * 2);
      const q = c.getContext('2d'),
        img = q.createImageData(r * 2, r * 2),
        p = AE.pix.rgb(colour);
      for (let y = 0; y < r * 2; y++)
        for (let x = 0; x < r * 2; x++) {
          const d = Math.hypot(x - r + 0.5, y - r + 0.5) / r;
          if (d >= 1) continue;
          const a = Math.pow(1 - d, 1.7) * 9,
            step = Math.floor(a) + (a % 1 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0),
            i = (y * r * 2 + x) * 4;
          img.data[i] = p[0];
          img.data[i + 1] = p[1];
          img.data[i + 2] = p[2];
          img.data[i + 3] = Math.min(255, step * 26);
        }
      q.putImageData(img, 0, 0);
      glows.set(key, c);
    }
    return c;
  }
  function glow(x, y, r, colour, alpha) {
    if (alpha <= 0.01) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, alpha);
    g.drawImage(glowSprite(colour, r), Math.round(x - r), Math.round(y - r));
    g.restore();
  }
  function shade(colour, alpha, x, y, w, h) {
    g.save();
    g.globalAlpha = alpha;
    R(colour, x || 0, y || 0, w || W, h || H);
    g.restore();
  }

  /* ---------- fire: heat rises, cools and wanders ---------- */
  const FIRE = [null];
  (function () {
    const stops = [
      [0, '#3a0d08'],
      [0.18, '#7a1c0c'],
      [0.38, '#c23a12'],
      [0.58, '#f0701c'],
      [0.76, '#ffae34'],
      [0.9, '#ffdf7a'],
      [1, '#fff6d0']
    ];
    for (let i = 1; i <= 36; i++) {
      const u = i / 36;
      let k = 0;
      while (u > stops[k + 1][0]) k++;
      const a = stops[k],
        b = stops[k + 1];
      FIRE.push(AE.pix.rgb(mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]))));
    }
  })();
  const DICE = new Uint8Array(4096); // a bag of random numbers, much quicker than rolling fresh ones
  for (let i = 0; i < DICE.length; i++) DICE[i] = Math.random() * 256;
  class Fire {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.d = new Uint8Array(w * h);
      this.c = make(w, h);
      this.q = this.c.getContext('2d');
      this.img = this.q.createImageData(w, h);
      this.wait = 0;
      for (let i = 0; i < 40; i++) this.step(1);
    }
    step(power) {
      const { w, h, d } = this;
      for (let x = 0; x < w; x++) {
        const edge = Math.min(1, Math.min(x, w - 1 - x) / (w * 0.16));
        d[(h - 1) * w + x] = Math.round(
          36 * Math.min(1, power) * (0.55 + 0.45 * edge) * (0.78 + Math.random() * 0.22)
        );
      }
      const cool = ((34 / h) * (1.65 - Math.min(1.25, power) * 0.62) * 2) / 256;
      let r = (Math.random() * 4096) | 0;
      for (let y = 1; y < h; y++) {
        const row = y * w,
          up = row - w;
        for (let x = 0; x < w; x++) {
          const v = d[row + x];
          if (v === 0) {
            d[up + x] = 0;
            continue;
          }
          r = (r + 1) & 4095;
          let to = x + (DICE[r] % 3) - 1;
          if (to < 0) to = 0;
          else if (to >= w) to = w - 1;
          const left = v - ((DICE[(r * 7 + y) & 4095] * cool + 0.35) | 0);
          d[up + to] = left > 0 ? left : 0;
        }
      }
    }
    update(dt, power) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = 0.045;
        this.step(power);
      }
    }
    draw(x, y) {
      const a = this.img.data;
      for (let i = 0; i < this.d.length; i++) {
        const c = FIRE[this.d[i]];
        if (c) {
          a[i * 4] = c[0];
          a[i * 4 + 1] = c[1];
          a[i * 4 + 2] = c[2];
          a[i * 4 + 3] = this.d[i] < 5 ? 130 : 255;
        } else a[i * 4 + 3] = 0;
      }
      this.q.putImageData(this.img, 0, 0);
      g.drawImage(this.c, Math.round(x), Math.round(y));
    }
  }
  let hearthFire = null,
    bigFire = null;

  /* ---------- particles ---------- */
  let bits = [];
  const add = (p) => {
    if (bits.length < 420) bits.push(p);
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  function sparks(x, y, n, power, colours) {
    if (calm) n = Math.ceil(n * 0.35);
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0),
        v = rand(30, 130) * power;
      add({
        k: 'spark',
        x,
        y,
        vx: Math.cos(a) * v * 1.2,
        vy: Math.sin(a) * v,
        life: rand(0.25, 0.8),
        age: 0,
        c: colours
      });
    }
  }
  function steam(x, y, n, spread, up) {
    if (calm) n = Math.ceil(n * 0.5);
    for (let i = 0; i < n; i++)
      add({
        k: 'steam',
        x: x + rand(-spread, spread),
        y: y + rand(-3, 3),
        vx: rand(-9, 9),
        vy: -rand(14, 46) * (up || 1),
        life: rand(0.8, 2),
        age: 0,
        r: rand(2, 5)
      });
  }
  function confetti(n) {
    if (calm) n = Math.ceil(n * 0.3);
    const cols = ['#ff8a2b', '#f5c04a', '#3dbfae', '#fbeed3', '#e0452f', '#b07ae6'];
    for (let i = 0; i < n; i++)
      add({
        k: 'confetti',
        x: rand(0, W),
        y: rand(-60, -4),
        vx: rand(-10, 10),
        vy: rand(24, 56),
        life: rand(3, 6),
        age: 0,
        c: cols[i % cols.length],
        s: rand(0, 6)
      });
  }
  function hearts(x, y, n) {
    for (let i = 0; i < n; i++)
      add({
        k: 'heart',
        x: x + rand(-8, 8),
        y,
        vx: rand(-4, 4),
        vy: -rand(12, 24),
        life: rand(0.9, 1.6),
        age: -i * 0.12
      });
  }
  function twinkle(x, y, colour) {
    add({ k: 'twinkle', x, y, vx: 0, vy: 0, life: 0.6, age: 0, c: colour || '#ffffff' });
  }
  function motes(x, y, n, colour, spread) {
    for (let i = 0; i < n; i++)
      add({
        k: 'mote',
        x: x + rand(-spread, spread),
        y: y + rand(-6, 6),
        vx: rand(-5, 5),
        vy: -rand(8, 26),
        life: rand(0.8, 2),
        age: 0,
        c: colour
      });
  }
  const puffs = [];
  function puffSprite(r) {
    // a round cloud with a dithered edge
    if (!puffs[r]) {
      const c = make(r * 2 + 1, r * 2 + 1),
        q = c.getContext('2d');
      for (let y = 0; y <= r * 2; y++)
        for (let x = 0; x <= r * 2; x++) {
          const d = Math.hypot(x - r, y - r) / (r + 0.3);
          if (d > 1 || (d > 0.72 && (d - 0.72) / 0.28 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16)) continue;
          q.fillStyle = y < r * 0.8 && d < 0.8 ? '#ffffff' : '#d5dee2';
          q.fillRect(x, y, 1, 1);
        }
      puffs[r] = c;
    }
    return puffs[r];
  }
  function moveBits(dt) {
    for (const p of bits) {
      p.age += dt;
      if (p.age < 0) continue;
      if (p.k === 'spark') {
        p.vy += 210 * dt;
        if (p.y > (data.ground || H) && p.vy > 0) {
          p.vy *= -0.35;
          p.vx *= 0.6;
        }
      }
      if (p.k === 'steam') {
        p.vx *= 1 - dt;
        p.vy *= 1 - dt * 0.7;
      }
      if (p.k === 'ember') p.vx = Math.sin(t * 1.4 + p.s) * 5;
      if (p.k === 'confetti') p.vx = Math.sin(t * 3 + p.s) * 14;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    bits = bits.filter((p) => p.age < p.life && p.y < H + 10);
  }
  function drawBits(front) {
    for (const p of bits) {
      if (p.age < 0 || (p.k === 'ember') === front) continue;
      const u = p.age / p.life,
        x = Math.round(p.x),
        y = Math.round(p.y);
      if (p.k === 'spark') {
        const c = p.c || ['#ffffff', '#ffe89a', '#ffb13b', '#f0701c', '#98260f'];
        R(c[Math.min(c.length - 1, Math.floor(u * c.length))], x, y, u < 0.35 ? 2 : 1, 1);
        if (u < 0.6)
          R(
            c[Math.min(c.length - 1, Math.floor(u * c.length) + 1)],
            x - p.vx * 0.016,
            y - p.vy * 0.016,
            1,
            1
          );
      } else if (p.k === 'ember') {
        if (Math.floor(t * 8 + p.s * 9) % 5 > 0)
          R(u < 0.3 ? '#ffc45a' : u < 0.7 ? '#ff8a2b' : '#a8401a', x, y, 1, 1);
      } else if (p.k === 'steam') {
        const r = Math.round(p.r + u * 11);
        g.save();
        g.globalAlpha = 0.5 * (1 - u);
        g.drawImage(puffSprite(r), x - r, y - r);
        g.restore();
      } else if (p.k === 'confetti')
        R(p.c, x, y, Math.sin(t * 9 + p.s) > 0 ? 2 : 1, Math.sin(t * 9 + p.s) > 0 ? 1 : 2);
      else if (p.k === 'heart') {
        const c = u < 0.75 ? '#ff7d92' : '#a84a58';
        R(c, x - 2, y - 1, 2, 2);
        R(c, x + 1, y - 1, 2, 2);
        R(c, x - 2, y, 5, 1);
        R(c, x - 1, y + 1, 3, 1);
        R(c, x, y + 2, 1, 1);
      } else if (p.k === 'mote') {
        if (Math.floor(t * 10 + p.x) % 4) R(u < 0.5 ? '#ffffff' : p.c, x, y, 1, 1);
      } else if (p.k === 'twinkle') {
        const s = Math.round(Math.sin(u * Math.PI) * 4);
        R(p.c, x - s, y, s * 2 + 1, 1);
        R(p.c, x, y - s, 1, s * 2 + 1);
        if (s > 2) R('#ffffff', x - 1, y - 1, 3, 3);
      }
    }
  }

  /* ---------- the room ---------- */
  const STONE = ['#211a17', '#282019', '#2e2620', '#352b24'];
  let wall = null,
    props = null,
    propsKey = '';
  function buildWall() {
    wall = make(W, H + 140);
    const q = wall.getContext('2d'),
      box = (c, x, y, w, h) => {
        q.fillStyle = c;
        q.fillRect(x, y, w, h);
      };
    box('#17120f', 0, 0, W, wall.height);
    for (let y = 0, row = 0; y < wall.height; y += 11, row++) {
      let x = -Math.floor(hash(row, 1, 2) * 16);
      while (x < W) {
        const w = 13 + Math.floor(hash(x, row, 5) * 12),
          c = STONE[Math.floor(hash(x, row, 7) * 4)];
        box(c, x, y, w - 1, 10);
        box(mix(c, '#6b5a4a', 0.16), x, y, w - 1, 1);
        box(mix(c, '#000000', 0.3), x, y + 9, w - 1, 1);
        if (hash(x, row, 11) > 0.72) box(mix(c, '#000000', 0.18), x + 3, y + 4, 4, 2);
        x += w;
      }
    }
  }
  const WOOD = ['#22160e', '#33210f', '#452e18', '#5c3f24', '#7a5733'];
  function pixCanvas(w, h, fn) {
    const p = new Pix(w, h);
    fn(p);
    return p.canvas();
  }

  function buildProps() {
    const key = [W, JSON.stringify(room.upgrades), room.golden, room.display.map((d) => d.id).join(',')].join(
      '|'
    );
    if (key === propsKey && props) return;
    propsKey = key;
    const gold = room.golden;
    props = {
      hearth: pixCanvas(70, 150, (p) => {
        // floor line is the bottom row
        const st = ['#2b2420', '#3d342d', '#4c4139', '#5c5047', '#73655a'];
        const stones = (x0, y0, x1, y1, cut) => {
          for (let y = y0; y < y1; y++)
            for (let x = x0; x < x1; x++) {
              if (cut && cut(x, y)) continue;
              const row = Math.floor(y / 7),
                off = (row % 2) * 5,
                cell = Math.floor((x + off) / 10),
                ex = (x + off) % 10,
                ey = y % 7;
              const c = 1 + Math.floor(hash(cell, row, 3) * 3);
              p.set(x, y, ex === 0 || ey === 6 ? st[0] : ey === 0 ? st[Math.min(4, c + 1)] : st[c]);
            }
        };
        stones(16, 0, 52, 62, null);
        stones(4, 62, 64, 104, (x, y) => Math.abs(x - 34) > 18 + (y - 62) * 0.3);
        stones(4, 104, 64, 150, (x, y) => {
          const a = (x - 34) / 23,
            b = (y - 128) / 17;
          return y < 134 && y > 110 && a * a + b * b < 1;
        });
        for (let x = 1; x < 67; x++) {
          p.set(x, 101, st[4]);
          p.set(x, 102, st[3]);
          p.set(x, 103, st[2]);
          p.set(x, 104, st[0]);
        } // mantel
        for (let y = 111; y < 134; y++)
          for (let x = 11; x < 58; x++) {
            const a = (x - 34) / 23,
              b = (y - 128) / 17;
            if (a * a + b * b < 1) p.set(x, y, '#120806');
          }
        for (let x = 10; x < 59; x++) {
          p.set(x, 134, st[4]);
          p.set(x, 135, st[3]);
        }
        p.art(8, 91, ['..kk..', '.kTTk.', '.kTtk.', 'kTttTk', 'kTTTTk', '.kkkk.'], {
          k: '#14100d',
          T: '#2a7f77',
          t: '#5fd0c2'
        }); // a jar on the mantel
        p.art(48, 90, ['.kkkk.', 'kwwwwk', 'kwccwk', 'kwwwwk', 'kwccwk', 'kwwwwk', '.kkkk.'], {
          k: '#14100d',
          w: '#e9d6b0',
          c: '#8d7048'
        });
        p.outline('#0e0a08');
      }),
      anvil: pixCanvas(46, 36, (p) => {
        const m = gold
          ? ['#5a3806', '#a8740f', '#d9a024', '#f5c84c', '#fff0a8']
          : ['#171d23', '#2c363f', '#43505b', '#61717d', '#a9b8c2'];
        p.ellipse(23, 30, 12, 6, (u, v) => (v < -0.3 ? WOOD[4] : u < -0.4 ? WOOD[3] : WOOD[2]));
        p.rect(11, 26, 24, 9, WOOD[2]);
        p.rect(11, 26, 4, 9, WOOD[3]);
        p.rect(29, 26, 6, 9, WOOD[1]);
        p.rect(11, 29, 24, 1, '#7d6b5a');
        p.rect(11, 33, 24, 1, '#5a4c40');
        p.part(
          (x, y) => y >= 6 && y <= 12 && x >= 12 && x <= 42,
          (x, y) => (y === 6 ? m[4] : y < 9 ? m[3] : m[2]),
          '#0e0a08'
        );
        p.part(
          (x, y) => y >= 6 && y <= 11 && x < 12 && x >= 2 && y - 6 <= (x - 2) * 0.55,
          (x, y) => (y === 6 ? m[4] : m[2]),
          '#0e0a08'
        );
        p.part(
          (x, y) => y > 12 && y <= 19 && Math.abs(x - 25) <= 8 - (y - 12) * 0.4,
          (x) => (x < 22 ? m[3] : m[1]),
          '#0e0a08'
        );
        p.part(
          (x, y) => y > 19 && y <= 25 && Math.abs(x - 25) <= 6 + (y - 19) * 1.1,
          (x, y) => (y === 20 ? m[3] : x < 24 ? m[2] : m[1]),
          '#0e0a08'
        );
        p.rect(27, 2, 8, 4, '#8b9aa5');
        p.rect(27, 2, 8, 1, '#d5e0e7');
        p.rect(33, 2, 2, 4, '#55636e');
        p.line(35, 4, 44, 5, WOOD[4], 2);
        p.outline('#0e0a08'); // the hammer, resting
      }),
      barrel: pixCanvas(28, 34, (p) => {
        const deep = room.upgrades.barrel;
        p.part(
          (x, y) => {
            const v = (y - 18) / 15;
            return y >= 5 && y <= 33 && Math.abs(x - 13.5) <= 11.5 - v * v * 1.8;
          },
          (x, y) => {
            const s = Math.floor((x - 2) / 4);
            const c = hash(s, 1, 1) > 0.5 ? WOOD[3] : WOOD[2];
            return x < 6 ? WOOD[4] : x > 21 ? WOOD[1] : (x - 2) % 4 === 0 ? WOOD[1] : c;
          },
          '#0e0a08'
        );
        for (const y of [10, 26])
          for (let x = 2; x < 26; x++)
            if (p.get(x, y)) {
              p.set(x, y, deep ? '#e0ab3c' : x < 9 ? '#8b98a2' : '#5a6771');
              p.set(x, y + 1, deep ? '#a87420' : '#3a444c');
            }
        p.ellipse(13.5, 5, 11, 3.2, (u, v) => (Math.hypot(u, v) > 0.86 ? WOOD[4] : '#17404a'));
      }),
      shelf: pixCanvas(58, 10, (p) => {
        p.rect(1, 1, 56, 3, WOOD[3]);
        p.rect(1, 1, 56, 1, WOOD[4]);
        p.rect(1, 4, 56, 1, WOOD[1]);
        p.rect(8, 5, 3, 4, WOOD[2]);
        p.rect(47, 5, 3, 4, WOOD[2]);
        p.outline('#0e0a08');
      }),
      pots: pixCanvas(46, 16, (p) => {
        p.art(
          1,
          4,
          [
            '..kkkk..',
            '.kyyyyk.',
            '..kooOk.',
            '.kooooOk',
            'kooooooO',
            'kooooooO',
            'kooooooO',
            'kOoooooO',
            'kOOooOOk',
            '.kkkkkk.',
            '',
            ''
          ],
          { k: '#0e0a08', y: '#d9a24a', o: '#a3522a', O: '#6e3218' }
        );
        p.art(
          14,
          6,
          ['.kkkkk.', 'kwwwwck', 'kwrrwck', 'kwrrwck', 'kwwwwck', 'kwwwwck', 'kwwwwck', '.kkkkk.'],
          { k: '#0e0a08', w: '#d9c8a4', c: '#a08a64', r: '#b5452e' }
        );
        p.art(
          26,
          3,
          [
            '...k....',
            '..kgk...',
            '..kgk...',
            '.kkgkk..',
            '.kgggk..',
            'kggGggk.',
            'kgGGGgk.',
            'kgggggk.',
            '.kgggk..',
            '..kkk...',
            '..kkk...'
          ],
          { k: '#0e0a08', g: '#3b8f86', G: '#74d8c8' }
        );
        p.art(36, 7, ['kkkkkkkk', 'krrrrrrk', 'krRRRRrk', 'kbbbbbbk', 'kbBBBBbk', 'kggggggk', 'kkkkkkkk'], {
          k: '#0e0a08',
          r: '#a83a2a',
          R: '#d86a50',
          b: '#3a6a8a',
          B: '#6aa0c0',
          g: '#7a8a3a'
        });
      }),
      window: pixCanvas(34, 34, (p) => {
        for (let y = 0; y < 34; y++)
          for (let x = 0; x < 34; x++) {
            const edge = x < 3 || x > 30 || y < 3 || y > 28;
            const bar = (x > 15 && x < 18) || (y > 14 && y < 17);
            if (edge || bar) p.set(x, y, y === 0 || x === 0 ? WOOD[4] : edge ? WOOD[3] : WOOD[2]);
          }
        p.rect(0, 29, 34, 4, WOOD[3]);
        p.rect(0, 29, 34, 1, WOOD[4]);
        p.outline('#0e0a08');
      }),
      door: pixCanvas(34, 62, (p) => {
        p.part(
          (x, y) => x > 0 && x < 33 && y > 6 - Math.sqrt(Math.max(0, 300 - (x - 16) * (x - 16))) * 0.3 + 4,
          (x, y) =>
            x < 4 || x > 29
              ? WOOD[4]
              : x % 7 === 4
                ? WOOD[1]
                : hash(x >> 2, y >> 3, 3) > 0.6
                  ? WOOD[3]
                  : WOOD[2],
          '#0e0a08'
        );
        for (const y of [18, 46]) {
          p.rect(4, y, 18, 3, '#55636e');
          p.rect(4, y, 18, 1, '#8b98a2');
        }
        p.ellipse(25, 34, 2, 2, '#f5c04a');
      }),
      sign: pixCanvas(30, 20, (p) => {
        p.rect(7, 0, 1, 5, '#8b98a2');
        p.rect(22, 0, 1, 5, '#8b98a2');
        p.rect(1, 5, 28, 13, WOOD[3]);
        p.rect(1, 5, 28, 1, WOOD[4]);
        p.rect(1, 17, 28, 1, WOOD[1]);
        p.art(
          9,
          7,
          [
            'kkkkkkkkkkk.',
            '.yyyyyyyyy..',
            '...yyyyy....',
            '....yyy.....',
            '....yyy.....',
            '...yyyyy....',
            '..yyyyyyy...'
          ],
          { y: '#f5c04a', k: '#ffe9a0' }
        );
        p.outline('#0e0a08');
      })
    };
  }

  const SKY = [
    // dawn, day, dusk, night
    { bands: ['#5a4a7a', '#a86a7e', '#f0a06a', '#ffd79a'], hill: '#3a3048', orb: '#fff0c0' },
    { bands: ['#4a90c0', '#6aaed4', '#94c8e0', '#c4e2ea'], hill: '#3f7a58', orb: '#fff6cc' },
    { bands: ['#3a2a5e', '#7a3a62', '#d0603e', '#ffae5a'], hill: '#2a2036', orb: '#ffcf7a' },
    { bands: ['#0e1430', '#151d42', '#1e2a58', '#2c3c70'], hill: '#0c1024', orb: '#f4f0d8' }
  ];
  function drawWindow(x, y) {
    const s = SKY[room.day % 4];
    s.bands.forEach((c, i) => R(c, x + 3, y + 3 + i * 7, 28, 7));
    const ox = x + 22,
      oy = y + (room.day % 4 === 1 ? 8 : 10);
    g.fillStyle = s.orb;
    g.fillRect(ox - 2, oy - 3, 5, 7);
    g.fillRect(ox - 3, oy - 2, 7, 5);
    if (room.day % 4 === 3) {
      R(s.bands[1], ox - 1, oy - 3, 4, 4);
      R(s.bands[1], ox, oy + 1, 3, 1);
      R(s.orb, ox - 3, oy + 2, 5, 1);
      for (let i = 0; i < 7; i++)
        if (Math.sin(t * 1.7 + i * 2.1) > -0.5)
          R('#fff6d8', x + 5 + ((i * 11) % 24), y + 5 + ((i * 7) % 13), 1, 1);
    } else
      for (let i = 0; i < 2; i++) {
        const cx = x + 3 + ((t * 1.6 + i * 17) % 28);
        R('rgba(255,255,255,.5)', cx, y + 8 + i * 5, Math.min(7, x + 31 - cx), 2);
      }
    for (let i = 0; i < 28; i++) {
      const h = 4 + Math.round(Math.sin(i / 5 + 1) * 2 + Math.sin(i / 2.3) * 0.8);
      R(s.hill, x + 3 + i, y + 29 - h, 1, h);
    }
    g.drawImage(props.window, x, y);
  }

  /* ---------- Cinder ---------- */
  const cat = { awake: 0, purr: 0, x: 0, y: 0, twitch: 0, next: 3 };
  const FUR = {
    d: '#3f3a42',
    m: '#5d5661',
    l: '#7d7583',
    o: '#f08a3a',
    O: '#b85a1c',
    k: '#15100f',
    w: '#efe6da',
    p: '#ff9cb0'
  };
  const catCache = new Map();
  function catSprite(breath, tail, ear, eyes) {
    const key = [breath, tail, ear, eyes].join();
    let c = catCache.get(key);
    if (c) return c;
    const p = new Pix(46, 26);
    const F = FUR,
      up = eyes ? 3 : 0;
    // tail, curling round from the back
    for (let i = 0; i <= 20; i++) {
      const u = i / 20,
        x = 38 + Math.sin(u * 3) * 5 - u * u * 8,
        y = 19 + u * 4 - (u > 0.75 ? (u - 0.75) * 4 * tail * 3 : 0);
      p.ellipse(x, y, 1.6, 1.6, u > 0.72 ? F.o : F.m);
    }
    p.part(
      (x, y) => {
        const u = (x - 25) / 14.5,
          v = (y - 16.5 + breath * 0.5) / (7.4 + breath * 0.6);
        return u * u + v * v <= 1 && y <= 22;
      },
      (x, y) => {
        const v = (y - 16) / 7,
          s = (x + Math.round(Math.sin(y / 2))) % 7;
        return v < -0.5 ? F.l : s < 2 && v < 0.3 && x > 17 ? F.d : v > 0.6 ? F.d : F.m;
      },
      F.k
    );
    p.ellipse(30, 21, 5, 2, F.m);
    p.rect(26, 22, 9, 1, F.d); // back leg
    const hx = 12,
      hy = 15 - up;
    p.part(
      (x, y) =>
        (y <= hy - 3 &&
          y >= hy - 8 - (ear ? 1 : 0) &&
          Math.abs(x - (hx - 4)) <= (y - hy + 8 + (ear ? 1 : 0)) * 0.6 + 0.3) ||
        (y <= hy - 3 && y >= hy - 8 && Math.abs(x - (hx + 5)) <= (y - hy + 8) * 0.6 + 0.3),
      (x) => (x > hx ? F.o : F.m),
      F.k
    );
    p.part(
      (x, y) => {
        const u = (x - hx) / 7.6,
          v = (y - hy) / 5.8;
        return u * u + v * v <= 1;
      },
      (x, y) => (x > hx + 2 && y < hy ? F.o : y < hy - 3 ? F.l : y > hy + 3 ? F.d : F.m),
      F.k
    );
    p.ellipse(hx - 1, hy + 3, 3.2, 1.8, F.w);
    p.rect(hx - 2, hy + 1, 2, 1, F.p);
    if (eyes) {
      p.rect(hx - 5, hy - 1, 2, 2, '#ffe07a');
      p.rect(hx + 2, hy - 1, 2, 2, '#ffe07a');
      p.set(hx - 4, hy - 1, F.k);
      p.set(hx + 2, hy - 1, F.k);
      p.set(hx - 4, hy, F.k);
      p.set(hx + 2, hy, F.k);
    } else {
      p.rect(hx - 6, hy, 3, 1, F.k);
      p.rect(hx + 2, hy, 3, 1, F.k);
      p.set(hx - 6, hy - 1, F.k);
      p.set(hx + 4, hy - 1, F.k);
    }
    p.ellipse(8, 22, 3, 1.5, F.w);
    p.ellipse(16, 22, 3, 1.5, F.w);
    c = p.canvas();
    catCache.set(key, c);
    return c;
  }
  let bed = null;
  function drawCat(x, y) {
    cat.x = x;
    cat.y = y;
    if (room.upgrades.catbed) {
      if (!bed)
        bed = pixCanvas(54, 16, (p) => {
          p.part(
            (a, b) => {
              const u = (a - 27) / 26,
                v = (b - 8) / 7;
              return u * u + v * v <= 1;
            },
            (a, b) => (b < 5 ? '#1c6862' : b < 8 ? '#5fd6c6' : a % 6 < 3 ? '#3dbfae' : '#2a948a'),
            '#0e0a08'
          );
          p.ellipse(27, 6, 20, 3.4, '#f0dcb4');
          p.ellipse(27, 6.6, 18, 2.4, '#d9bd8c');
        });
      g.drawImage(bed, x - 3, y + 14);
    } else {
      g.save();
      g.globalAlpha = 0.35;
      R('#000000', x + 5, y + 22, 34, 3);
      g.restore();
    }
    const flick = Math.floor(t * 0.9) % 5 === 0 ? Math.round((Math.sin(t * 9) + 1) * 0.8) : 0;
    g.drawImage(
      catSprite(
        Math.sin(t * 1.8) > 0 ? 1 : 0,
        cat.awake > 0 ? Math.round(Math.sin(t * 6) + 1) : flick,
        cat.twitch > 0 ? 1 : 0,
        cat.awake > 0 ? 1 : 0
      ),
      x,
      y
    );
    if (cat.awake <= 0 && !calm) {
      const u = (t * 0.4) % 1;
      g.save();
      g.globalAlpha = 1 - u;
      g.fillStyle = '#cdbb9c';
      const zx = Math.round(x + 6 - u * 5),
        zy = Math.round(y + 2 - u * 10);
      g.fillRect(zx, zy, 3, 1);
      g.fillRect(zx + 1, zy + 1, 1, 1);
      g.fillRect(zx, zy + 2, 3, 1);
      g.restore();
    }
  }
  const wakeCat = (seconds) => {
    cat.awake = seconds;
  };
  function petCat() {
    cat.awake = Math.max(cat.awake, 2.6);
    hearts(cat.x + 12, cat.y + 4, calm ? 2 : 4);
  }

  /* ---------- the forge, wide view ---------- */
  function puff() {
    return (t % 3.1) / 3.1;
  } // the bellows' slow breath
  const flare = () => {
    const u = puff();
    return u < 0.22 ? Math.sin((u / 0.22) * Math.PI) : 0;
  };
  function drawBellows(x, y) {
    const squeeze = flare(),
      open = Math.round(9 - squeeze * 6),
      better = room.upgrades.bellows;
    R('#0e0a08', x + 2, y + 3, 26, 11);
    R(WOOD[1], x + 6, y + 12, 3, 12);
    R(WOOD[1], x + 21, y + 12, 3, 12);
    R(WOOD[2], x + 7, y + 9, 21, 3);
    R(WOOD[4], x + 7, y + 9, 21, 1);
    for (let i = 0; i < open; i++)
      R(i % 3 === 2 ? '#5a1c14' : better ? '#1f8a80' : '#a83a2a', x + 9, y + 8 - i, 18, 1);
    R(WOOD[3], x + 6, y + 7 - open, 23, 3);
    R(WOOD[4], x + 6, y + 7 - open, 23, 1);
    R('#8b98a2', x - 3, y + 8, 10, 3);
    R('#55636e', x - 3, y + 10, 10, 1);
    if (better) R('#f5c04a', x + 12, y + 7 - open, 3, 3);
  }
  function drawRoom() {
    buildProps();
    const f = Math.round(room.floor);
    g.drawImage(wall, 0, Math.round(f * 0.86 - 200) - 60 > 0 ? 0 : Math.round(f * 0.86 - 200) - 60);
    // floor
    R('#1c130d', 0, f - 3, W, H - f + 3);
    R('#3a281a', 0, f - 3, W, 1);
    for (let y = f, i = 0; y < H; y += 7 + i, i++) {
      R('#120c08', 0, y, W, 1);
      for (let x = (i * 37) % 50; x < W; x += 50) R('#120c08', x, y - 6 - i, 1, 6 + i);
    }
    for (let i = 0; i < 26; i++) R('#2a1c12', (hash(i, 2, 9) * W) | 0, f + ((hash(i, 3, 9) * 26) | 0), 6, 1);
    // rafters and hanging tools, when there is height for them
    const top = Math.round(rect.y);
    if (f - top > 118) {
      const by = f - 150 > top ? f - 150 : top + 2;
      R('#0e0a08', 0, by - 1, W, 13);
      R(WOOD[2], 0, by, W, 11);
      R(WOOD[3], 0, by, W, 2);
      R(WOOD[1], 0, by + 9, W, 2);
      const sway = calm ? 0 : Math.sin(t * 0.9) * 1.4;
      const hang = [
        [0.52, 0],
        [0.62, 1],
        [0.9, 2]
      ];
      for (const [fx, k] of hang) {
        const x = Math.round(W * fx),
          y = by + 11;
        R('#6b6156', x, y, 1, 9);
        if (k === 0) {
          R('#8b98a2', x - 3, y + 9, 1, 12);
          R('#8b98a2', x + 3, y + 9, 1, 12);
          R('#8b98a2', x - 3, y + 14, 7, 1);
          R('#55636e', x - 4, y + 21, 2, 4);
          R('#55636e', x + 3, y + 21, 2, 4);
        }
        if (k === 1) {
          R(WOOD[4], x, y + 9, 1, 13);
          R('#8b98a2', x - 4, y + 9, 9, 4);
          R('#d5e0e7', x - 4, y + 9, 9, 1);
        }
        if (k === 2) {
          const lx = Math.round(x + sway),
            ly = y + 8;
          R('#0e0a08', lx - 5, ly, 11, 14);
          R('#a87420', lx - 4, ly, 9, 2);
          R('#a87420', lx - 4, ly + 11, 9, 2);
          R('#ffb84a', lx - 3, ly + 2, 7, 9);
          R('#fff0b0', lx - 1, ly + 4, 3, 5);
          glow(lx, ly + 6, 34, '#ff9a3c', 0.42 + Math.sin(t * 5) * 0.04);
        }
      }
    }
    // back wall furniture
    const mid = Math.round(W * 0.56);
    const winX = Math.min(W - 72, Math.round(W * 0.6)),
      doorX = W - 29;
    if (room.upgrades.shelf) {
      g.drawImage(props.shelf, mid - 18, f - 40);
      room.display.forEach((d, i) => {
        const c = AE.weapons.thumb(d),
          h = Math.min(30, c.height * 0.5),
          w = c.width * (h / c.height);
        g.imageSmoothingEnabled = true;
        g.drawImage(
          c,
          Math.round(mid - 8 + i * 18 - w / 2),
          Math.round(f - 39 - h),
          Math.round(w),
          Math.round(h)
        );
        g.imageSmoothingEnabled = false;
      });
      if (!room.display.length) g.drawImage(props.pots, mid - 12, f - 53);
      if (f - top > 100) drawWindow(winX - 4, f - 106);
    } else drawWindow(winX, f - 68);
    g.drawImage(props.door, doorX, f - 62);
    if (room.upgrades.sign) g.drawImage(props.sign, doorX + 1, f - 82);
    // hearth
    g.drawImage(props.hearth, 2, f - 149);
    g.save();
    g.beginPath();
    g.ellipse(36, f - 21, 22.5, 16.5, 0, 0, 7);
    g.rect(13, f - 21, 47, 6);
    g.clip();
    hearthFire.draw(13, f - 44);
    R('#2a0f08', 12, f - 17, 48, 3);
    for (let i = 0; i < 12; i++)
      R(hash(i, Math.floor(t * 3), 1) > 0.4 ? '#ff8a2b' : '#c23a12', 13 + i * 4, f - 18 + (i % 2), 3, 2);
    g.restore();
    R('#73655a', 12, f - 15, 49, 1);
    drawBellows(65, f - 25);
    g.drawImage(props.anvil, Math.round(W * 0.56) - 20, f - 33);
    g.drawImage(props.barrel, W - 58, f - 30);
    const sh = Math.floor(t * 2) % 3;
    R('#5fb0bc', W - 52 + sh * 4, f - 25, 5, 1);
    // light
    glow(36, f - 24, 92, '#ff7a24', 0.4 + Math.sin(t * 6.3) * 0.03 + flare() * 0.16);
    glow(36, f - 22, 40, '#ffb347', 0.34 + flare() * 0.2);
    g.save();
    g.globalAlpha = 0.1 + flare() * 0.05;
    R('#ff8a2b', 6, f - 1, 76, 9);
    g.restore();
    drawCat(Math.round(Math.min(70, W * 0.34)), f - 19);
  }

  /* ---------- close-up: heating ---------- */
  const COAL = [
    ['#0a0504', '#1a0d0b', '#2a1613', '#3a211c'],
    ['#0a0504', '#3a120a', '#5e1c0c', '#8a2f14'],
    ['#140604', '#7a200c', '#b63a12', '#e8641e'],
    ['#200a04', '#c24312', '#f5882a', '#ffc45a'],
    ['#3a1206', '#f07a22', '#ffbe4a', '#fff0b8']
  ];
  const lumps = new Map();
  let coals = null,
    coalsAt = -1;
  function lump(shape, heat) {
    // four shapes of coal at five levels of glow
    const key = shape * 10 + heat;
    let c = lumps.get(key);
    if (!c) {
      const pal = COAL[heat],
        w = 12 + (shape % 2) * 3,
        h = 9 + (shape >> 1);
      c = pixCanvas(w + 2, h + 2, (p) =>
        p.part(
          (x, y) => {
            const a = Math.atan2(y - h / 2 - 1, x - w / 2 - 1);
            return (
              Math.hypot((x - w / 2 - 1) / (w / 2), (y - h / 2 - 1) / (h / 2)) <=
              0.86 + Math.sin(a * 3 + shape * 2) * 0.09 + Math.sin(a * 5 + shape) * 0.07
            );
          },
          (x, y) => {
            const f = (x - 2) * 0.5 + (y - 1) - h * 0.55 + (hash(x >> 1, y >> 1, shape) - 0.5) * 3;
            return f < -2.4 ? pal[3] : f < 1.4 ? pal[2] : pal[1];
          },
          pal[0]
        )
      );
      lumps.set(key, c);
    }
    return c;
  }
  function drawTongs(x, y, dir) {
    for (const s of [-1, 1])
      for (let i = 0; i < 70; i++) {
        const px = x + dir * i,
          py =
            y + s * (i < 10 ? 5 - i * 0.2 : i < 22 ? 3 - (i - 10) * 0.4 : -1.6 + (i - 22) * 0.12) + i * 0.1;
        R('#1a2026', px, py - 1, 1, 4);
        R(s < 0 ? '#8b98a2' : '#55636e', px, py, 1, 2);
      }
    R('#c9d4db', x + dir * 20 - 1, y + 1, 3, 3);
  }
  function drawHeat() {
    const heat = data.heat || 0,
      coal = Math.round(rect.y + rect.h * 0.66);
    g.drawImage(wall, 0, -20);
    shade('#0c0706', 0.55);
    // the mouth of the forge
    for (let x = 0; x < W; x++) {
      const u = (x - W / 2) / (W / 2),
        arch = Math.round(rect.y + 4 + Math.pow(Math.abs(u), 2.6) * rect.h * 0.42);
      R('#0e0706', x, arch, 1, H - arch);
      R('#5c5047', x, arch - 5, 1, 4);
      R('#73655a', x, arch - 6, 1, 1);
      R('#2b2420', x, arch - 1, 1, 1);
      if (x % 13 === 0) R('#2b2420', x, arch - 5, 1, 4);
    }
    glow(W / 2, coal + 4, 130, '#c23a12', 0.55 + heat * 0.25);
    bigFire.draw(Math.round(W / 2 - bigFire.w / 2), coal - bigFire.h + 10);
    glow(W / 2, coal - 6, 84, '#ff8a2b', 0.22 + heat * 0.38);
    // the coals, glowing in slow waves; repainted a few times a second on their own layer
    const lumpAt = (q, i, row, x, y, boost) => {
      const lit = noise(i * 0.55, row * 0.55 + t * 0.3, 3) * 1.15 + heat * 0.28 - row * 0.07 + (boost || 0);
      q.drawImage(
        lump(Math.floor(hash(i, row, 6) * 4), Math.max(0, Math.min(4, Math.floor(lit * 5 - 0.6)))),
        Math.round(x),
        Math.round(y)
      );
    };
    if (!coals || coals.width !== W || coals.height !== H - coal + 4 || t - coalsAt > 0.13 || t < coalsAt) {
      const fresh = !coals || coals.width !== W || coals.height !== H - coal + 4,
        LIVE = 13; // only the top rows ever glow
      if (fresh) coals = make(W, H - coal + 4);
      const q = coals.getContext('2d');
      coalsAt = t;
      if (!fresh) q.clearRect(0, 0, W, LIVE * 6);
      for (let row = fresh ? Math.ceil((H - coal) / 6) : LIVE - 1; row >= 0; row--)
        for (let i = -1; i < W / 11 + 1; i++)
          lumpAt(
            q,
            i,
            row,
            i * 11 + (row % 2) * 5 + hash(i, row, 1) * 4 - 2,
            1 + row * 6 + hash(i, row, 2) * 3
          );
    }
    g.drawImage(coals, 0, coal);
    // the metal
    const m = AE.weapons.metal(data.design, 0, 0.12 + heat * 0.86),
      mx = Math.round(W / 2 - m.canvas.width / 2 - 10),
      my = Math.round(coal - m.oy + 1 - (data.lift || 0) * 26);
    drawTongs(mx + m.x1 - 8, my + m.oy - 1, 1);
    g.drawImage(m.canvas, mx, my);
    glow(
      mx + m.canvas.width / 2,
      my + m.oy,
      46,
      heat > 0.85 ? '#fff0c0' : '#ff9a3c',
      Math.max(0, heat - 0.25) * 0.75
    );
    for (let i = 0; i < m.canvas.width / 13 + 1; i++)
      lumpAt(
        g,
        i + 40,
        1,
        mx - 8 + i * 13 + hash(i, 4, 4) * 5,
        my + m.oy + (data.design.type === 'shield' ? 13 : 7) + hash(i, 5, 4) * 5,
        0.1
      );
    if (heat > 0.8 && !calm && Math.random() < 0.4) sparks(mx + rand(8, m.canvas.width - 8), my + 8, 1, 0.5);
  }

  /* ---------- close-up: hammering ---------- */
  let bigAnvil = null,
    bigAnvilKey = '';
  function anvilArt() {
    const key = W + '|' + room.golden;
    if (bigAnvilKey === key) return bigAnvil;
    bigAnvilKey = key;
    const w = Math.min(W - 6, 210),
      m = room.golden
        ? ['#4a2c04', '#8a5e0c', '#c08a1c', '#e8b53e', '#ffe48a']
        : ['#12171c', '#232c34', '#35414b', '#4d5c67', '#8fa1ad'];
    bigAnvil = pixCanvas(w, 118, (p) => {
      const c = w / 2 + 8,
        e = '#0a0706',
        wear = (x, y) => (noise(x / 9, y / 4, 2) > 0.66 ? 1 : 0);
      p.part(
        (x, y) => y >= 78 && y < 118 && Math.abs(x - c) <= 46,
        (x, y) =>
          y < 82
            ? WOOD[4]
            : (y > 92 && y < 96) || (y > 108 && y < 112)
              ? '#5a6771'
              : x < c - 30
                ? WOOD[3]
                : x > c + 28
                  ? WOOD[1]
                  : noise(x / 2, y / 14, 4) > 0.6
                    ? WOOD[3]
                    : WOOD[2],
        e
      );
      p.part(
        (x, y) => y >= 62 && y <= 80 && Math.abs(x - c) <= 30 + (y - 62) * 0.9 - (y > 76 ? 2 : 0),
        (x, y) => (y === 62 || y === 63 ? m[3] : x < c - 18 ? m[2] : m[1 - (x > c + 26 ? 1 : 0)]),
        e
      );
      p.part(
        (x, y) => y > 24 && y < 64 && Math.abs(x - c) <= 25 + Math.pow(Math.abs(y - 46) / 18, 2) * 14,
        (x, y) => (x < c - 14 ? m[3 - wear(x, y)] : x > c + 14 ? m[0] : m[1 + wear(x, y)]),
        e
      );
      p.part(
        (x, y) => y >= 2 && y <= 25 && x >= 34 && x <= w - 4,
        (x, y) =>
          y < 4
            ? m[4]
            : y < 6
              ? m[3]
              : y > 21
                ? m[0]
                : m[2 - (x > w - 30 ? 1 : 0) + (wear(x, y) && y < 16 ? 1 : 0)],
        e
      );
      p.part(
        (x, y) => x < 35 && x >= 2 && y >= 3 && y - 3 <= Math.pow((x - 2) / 33, 0.75) * 18,
        (x, y) => (y < 5 ? m[4] : y < 8 ? m[3] : m[1]),
        e
      );
      p.rect(w - 22, 3, 5, 3, e);
      p.rect(w - 12, 3, 3, 3, e);
      p.art(
        Math.round(c - 5),
        36,
        ['..k..k..k..', '.kk..k..kk.', 'k.k.kkk.k.k', '...kk.kk...', '..kk...kk..', '.kkkkkkkkk.'],
        { k: m[0] }
      );
    });
    return bigAnvil;
  }
  const swings = new Map();
  function tool(angle) {
    // the working hammer, turned about the middle of its head
    const deg = Math.round(angle / 6) * 6,
      key = deg + (room.upgrades.hammer ? 'b' : '');
    let c = swings.get(key);
    if (!c) {
      const A = (-deg * Math.PI) / 180,
        ca = Math.cos(A),
        sa = Math.sin(A),
        better = room.upgrades.hammer;
      const local = (x, y) => [(x - 24) * ca + (y - 74) * sa, -(x - 24) * sa + (y - 74) * ca];
      c = pixCanvas(100, 100, (p) => {
        p.part(
          (x, y) => {
            const [u, v] = local(x, y);
            return u > 0 && u <= 66 && Math.abs(v) <= (u > 38 ? 3.2 : 2.4);
          },
          (x, y) => {
            const [u, v] = local(x, y);
            return u > 38
              ? Math.floor((u + v) / 3) % 2
                ? '#7a3018'
                : '#a3482a'
              : v < -0.8
                ? WOOD[4]
                : v > 1.2
                  ? WOOD[2]
                  : WOOD[3];
          },
          '#0a0706'
        );
        p.part(
          (x, y) => {
            const [u, v] = local(x, y);
            return Math.abs(v) <= 16 && Math.abs(u) <= 8 - (Math.abs(v) > 14 ? 1 : 0);
          },
          (x, y) => {
            const [u, v] = local(x, y);
            return better && Math.abs(Math.abs(v) - 9) < 1.2
              ? '#f5c04a'
              : Math.abs(v) > 12
                ? u < 1
                  ? '#eef5f9'
                  : '#97a5b0'
                : u < -4
                  ? '#c2d0d9'
                  : u > 4
                    ? '#46535e'
                    : '#7d8c97';
          },
          '#0a0706'
        );
      });
      swings.set(key, c);
    }
    return c;
  }
  function pixLater(fn) {
    let c;
    return () => c || (c = fn());
  }

  function metalSpot() {
    // where the metal sits on the anvil
    const m = AE.weapons.metal(data.design, data.progress || 0, data.glow == null ? 0.7 : data.glow),
      top = Math.round(rect.y + rect.h * 0.6);
    return {
      m,
      x: Math.round(W / 2 - m.canvas.width / 2),
      y:
        top -
        m.oy +
        (data.design.type === 'shield'
          ? -8
          : data.design.type === 'axe' || data.design.type === 'hammer'
            ? -6
            : -1),
      top
    };
  }
  // Marker travel in art pixels: the length of the metal as it stands, so the star is always on it.
  function strikeLane() {
    if (data.laneFor !== data.struck || !data.lane) {
      const m = AE.weapons.metal(data.design, data.struck || 0, 0.7),
        w = Math.max(66, m.x1 - m.x0 - 6);
      data.laneFor = data.struck;
      data.lane = { x0: W / 2 - w / 2, x1: W / 2 + w / 2 };
    }
    return data.lane;
  }
  function drawHammer() {
    const s = metalSpot(),
      art = anvilArt();
    g.drawImage(wall, 0, -30);
    shade('#0c0706', 0.62);
    glow(-10, s.top - 30, 130, '#ff7a24', 0.34 + Math.sin(t * 6) * 0.03);
    const ax = Math.round(W / 2 - art.width / 2 - 2);
    R('#160f0a', 0, s.top + 104, W, H);
    g.drawImage(art, ax, s.top - 4);
    glow(W / 2, s.top - 4, 80, '#ff8a2b', 0.3 * (data.glow || 0.6) + (data.hitGlow || 0) * 0.5);
    g.drawImage(s.m.canvas, s.x, s.y + Math.round(data.dip || 0));
    const lane = strikeLane(),
      cy = s.y + s.m.oy;
    if (data.sweet != null) {
      // the sweet spot: a star with pointers, so it never relies on colour
      const sx = Math.round(lane.x0 + (lane.x1 - lane.x0) * data.sweet),
        beat = calm ? 0 : Math.round(Math.sin(t * 7) * 1.4),
        half = Math.max(10, Math.min(24, s.m.canvas.height / 2 - 2));
      glow(sx, cy, 20, '#fff3c0', 0.75);
      g.drawImage(starSprite(), sx - 8, cy - 8);
      for (const d of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const y = cy + d * (half + 7 + beat + i);
          R('#1a110c', sx - i - 1, y, i * 2 + 3, 1);
          R('#fff3c0', sx - i, y, i * 2 + 1, 1);
        }
    }
    if (data.marker != null) {
      const x = Math.round(lane.x0 + (lane.x1 - lane.x0) * data.marker),
        sw = data.swing || 0,
        lift = Math.round((1 - sw) * 30);
      g.save();
      g.globalAlpha = 0.45;
      R('#000000', x - 8, cy + 1, 17, 3);
      g.restore();
      if (sw < 0.5) {
        for (let y = cy - lift + 3; y < cy + 1; y += 4) {
          R('#1a110c', x - 1, y - 1, 3, 4);
          R('#fbeed3', x, y, 1, 2);
        }
      }
      g.drawImage(tool((1 - sw) * 36), x - 24, cy - 74 - 16 - lift + Math.round(sw * 5));
    }
  }
  const starSprite = pixLater(() => AE.icons.get('star').canvas());

  /* ---------- close-up: quenching ---------- */
  let bigBarrel = null,
    barrelKey = '';
  function barrelArt() {
    const key = '' + !!room.upgrades.barrel;
    if (barrelKey === key) return bigBarrel;
    barrelKey = key;
    const deep = !!room.upgrades.barrel;
    const body = (front) =>
      pixCanvas(130, 150, (p) => {
        const shape = (x, y) => {
          const v = (y - 80) / 74;
          return Math.abs(x - 64.5) <= 60 - v * v * 9;
        };
        if (!front) {
          p.ellipse(64.5, 14, 53, 11, (u, v) => (Math.hypot(u, v) > 0.94 ? WOOD[4] : '#0f2a33'));
          return;
        }
        p.part(
          (x, y) =>
            y >= 14 &&
            y < 150 &&
            shape(x, y) &&
            (y > 26 || Math.pow((x - 64.5) / 50, 2) + Math.pow((y - 14) / 9.6, 2) > 1),
          (x, y) => {
            const s = Math.floor((x + 3) / 12),
              e = (x + 3) % 12;
            const c = hash(s, 2, 2) > 0.5 ? 3 : 2;
            if ((y > 38 && y < 46) || (y > 112 && y < 120))
              return y === 39 || y === 113
                ? deep
                  ? '#ffe28c'
                  : '#b9c7d0'
                : deep
                  ? x < 40
                    ? '#e0ab3c'
                    : '#a87420'
                  : x < 40
                    ? '#7d8c97'
                    : '#4a5762';
            if (e === 0) return WOOD[0];
            return x < 22
              ? WOOD[Math.min(4, c + 1)]
              : x > 104
                ? WOOD[c - 1]
                : noise(x / 2, y / 16, 6) > 0.62
                  ? WOOD[Math.min(4, c + 1)]
                  : WOOD[c];
          },
          '#0a0706'
        );
      });
    bigBarrel = { back: body(false), front: body(true) };
    return bigBarrel;
  }
  const quenchLong = () => ['sword', 'dagger', 'spear'].includes(data.design.type);
  function quenchRim() {
    // low enough that a long blade clears the words above it
    const m = AE.weapons.metal(data.design, 1, 0.5).canvas,
      need = (quenchLong() ? m.width : m.height) + 26;
    return Math.round(rect.y + Math.max(rect.h * 0.58, Math.min(rect.h * 0.8, need)));
  }
  function drawQuench() {
    const b = barrelArt(),
      rim = quenchRim(),
      M = Math.round(rect.x + rect.w / 2),
      bx = M - 65,
      sink = data.sink || 0;
    g.drawImage(wall, 0, -44);
    shade('#0c0706', 0.55);
    glow(-6, rim, 120, '#ff7a24', 0.32 + Math.sin(t * 6) * 0.03);
    R('#160f0a', 0, rim + 128, W, H);
    g.drawImage(b.back, bx, rim - 14);
    // water
    for (let i = 0; i < 9; i++) {
      const u = ((i + 0.5) / 9) * 2 - 1,
        w = Math.sqrt(1 - u * u) * 48,
        y = rim + Math.round(u * 8.6);
      R(i % 2 ? '#1f5f70' : '#17505f', M - w, y, w * 2, 2);
    }
    for (let i = 0; i < 5; i++) {
      const x = M - 34 + ((i * 17 + t * 7) % 68);
      R('#7fd0dc', x, rim - 4 + ((i * 3) % 9), 7, 1);
    }
    const heat = data.glow == null ? 0.6 : data.glow,
      m = AE.weapons.metal(data.design, 1, heat),
      long = quenchLong();
    const len = long ? m.canvas.width : m.canvas.height,
      rest = rim - len - 16,
      y = Math.round(rest + sink * (len + 6));
    g.save();
    g.beginPath();
    g.rect(0, 0, W, rim + 3);
    g.clip();
    // tongs from above
    for (const s of [-1, 1])
      for (let i = 0; i < 60; i++) {
        const py = y - i + 8,
          px = M + s * (i < 12 ? 5 : i < 24 ? 5 - (i - 12) * 0.45 : 0.4 + (i - 24) * 0.16);
        R('#1a2026', px - 1, py, 4, 1);
        R(s < 0 ? '#8b98a2' : '#55636e', px, py, 2, 1);
      }
    if (long) {
      g.save();
      g.translate(Math.round(M + m.oy), y);
      g.rotate(Math.PI / 2);
      g.drawImage(m.canvas, 0, 0);
      g.restore();
    } else g.drawImage(m.canvas, Math.round(M - m.canvas.width / 2), y);
    g.restore();
    glow(M, y + len / 2, 54, '#ff8a2b', heat * 0.5 * (1 - sink));
    if (heat > 0.2) glow(M, rim, 44, '#ff7a24', heat * 0.35 * (1 - sink * 0.6));
    g.drawImage(b.front, bx, rim - 14);
    if (Math.random() < 0.25 + (data.steam || 0) * 0.6) steam(M, rim - 2, 1, 36, 0.4 + (data.steam || 0));
  }

  /* ---------- close-up: polishing ---------- */
  let bench = null,
    benchW = 0;
  function polishSpot() {
    const m = AE.weapons.metal(data.design, 1, 0, true);
    return {
      m,
      x: Math.round(W / 2 - m.canvas.width / 2),
      y: Math.round(rect.y + rect.h * 0.5 - m.canvas.height / 2)
    };
  }
  function drawPolish() {
    if (!bench || benchW !== W * 1000 + H) {
      benchW = W * 1000 + H;
      bench = make(W, H);
      const q = bench.getContext('2d');
      for (let y = 0, i = 0; y < H; y += 21, i++) {
        const c = [WOOD[2], '#4d341d', '#3e2915'][i % 3];
        q.fillStyle = c;
        q.fillRect(0, y, W, 21);
        q.fillStyle = WOOD[0];
        q.fillRect(0, y + 20, W, 1);
        q.fillStyle = mix(c, '#a9793f', 0.2);
        q.fillRect(0, y, W, 1);
        for (let k = 0; k < 12; k++) {
          q.fillStyle = mix(c, '#000000', 0.2);
          q.fillRect((hash(k, i, 1) * W) | 0, y + 3 + ((hash(k, i, 2) * 15) | 0), 14, 1);
        }
      }
    }
    const s = polishSpot(),
      cw = Math.min(W - 10, s.m.canvas.width + 26),
      chh = Math.min(rect.h - 8, s.m.canvas.height + 26),
      cx = Math.round(W / 2 - cw / 2),
      cy = Math.round(rect.y + rect.h * 0.5 - chh / 2);
    g.drawImage(bench, 0, 0);
    shade('#0c0706', 0.35);
    glow(W * 0.2, rect.y, 120, '#ff9a3c', 0.24);
    // a good clean cloth
    R('#0e0a08', cx - 1, cy + 2, cw + 2, chh + 2);
    R('#1f7a73', cx, cy, cw, chh);
    R('#2a948a', cx + 3, cy + 3, cw - 6, chh - 6);
    R('#f5c04a', cx + 5, cy + 5, cw - 10, 1);
    R('#f5c04a', cx + 5, cy + chh - 6, cw - 10, 1);
    R('#f5c04a', cx + 5, cy + 5, 1, chh - 10);
    R('#f5c04a', cx + cw - 6, cy + 5, 1, chh - 10);
    for (let x = cx + 2; x < cx + cw - 2; x += 4) {
      R('#3dbfae', x, cy + chh, 2, 3);
      R('#3dbfae', x, cy - 3, 2, 3);
    }
    g.save();
    g.globalAlpha = 0.3;
    g.fillStyle = '#000';
    g.fillRect(s.x + 6, s.y + s.m.oy + 8, s.m.canvas.width - 14, 4);
    g.restore();
    g.drawImage(s.m.canvas, s.x, s.y);
    const bright = AE.weapons.metal(data.design, 1, 0, false);
    for (const b of data.buffed || []) {
      g.save();
      g.beginPath();
      g.arc(s.x + b.x, s.y + b.y, Math.max(0.5, b.r), 0, 7);
      g.clip();
      g.drawImage(bright.canvas, s.x, s.y);
      g.restore();
    }
    if (data.shine != null) {
      g.save();
      g.beginPath();
      const x = s.x + data.shine * (s.m.canvas.width + 30) - 15;
      g.moveTo(x, s.y);
      g.lineTo(x + 10, s.y);
      g.lineTo(x - 10, s.y + s.m.canvas.height);
      g.lineTo(x - 20, s.y + s.m.canvas.height);
      g.clip();
      g.globalAlpha = 0.75;
      g.drawImage(whiteOf(bright.canvas, 'w' + data.design.type), s.x, s.y);
      g.restore();
    }
  }
  const whites = new Map();
  function whiteOf(c, key, colour) {
    // a flat silhouette
    const k = key + (colour || '') + c.width + 'x' + c.height;
    let o = whites.get(k);
    if (!o) {
      if (whites.size > 40) whites.clear();
      o = make(c.width, c.height);
      const q = o.getContext('2d');
      q.drawImage(c, 0, 0);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = colour || '#ffffff';
      q.fillRect(0, 0, c.width, c.height);
      whites.set(k, o);
    }
    return o;
  }

  /* ---------- the reveal ---------- */
  const RAYS = ['#8a7a68', '#fbeed3', '#3dbfae', '#f5c04a', '#ffb13b'];
  function weaponGlow(d, x, y, strength, scale) {
    // an aura drawn from the weapon's own outline
    const c = AE.weapons.full(d),
      col = AE.weapons.GLOW[d.gem] || (d.grade === 4 ? '#ffd96c' : null),
      k = scale || 1;
    if (col && d.grade >= 1) {
      const s = whiteOf(c, 'a' + [d.type, d.material, d.gem, d.grip, d.grade, d.seed].join(), col);
      g.save();
      g.globalCompositeOperation = 'lighter';
      const reach = d.grade === 4 ? 4 : d.grade === 3 ? 3 : 2;
      for (let r = reach; r >= 1; r--) {
        g.globalAlpha = strength * 0.11;
        for (let a = 0; a < 8; a++)
          g.drawImage(
            s,
            x + Math.round(Math.cos(a * 0.785) * r),
            y + Math.round(Math.sin(a * 0.785) * r),
            c.width * k,
            c.height * k
          );
      }
      g.restore();
    }
  }
  function drawReveal() {
    const d = data.weapon,
      c = AE.weapons.full(d),
      show = data.show == null ? 1 : data.show,
      trial = !!data.trial;
    const cx = Math.round(W / 2),
      base = Math.round(rect.y + rect.h),
      space = rect.h - 26;
    const k = c.height > space ? space / c.height : 1,
      w = Math.round(c.width * k),
      h = Math.round(c.height * k);
    // Stands in the middle of the view; on a tall screen the pedestal grows to meet it.
    const foot = Math.min(base - 16, Math.round(rect.y + rect.h / 2 + h / 2 + 6));
    R('#120d0b', 0, 0, W, H);
    g.drawImage(wall, 0, -60);
    shade('#0c0706', 0.72);
    const col = RAYS[d.grade],
      cy = Math.round(foot - h / 2 - 8),
      spin = calm ? 0.2 : t * (d.grade === 4 ? 0.22 : 0.12);
    if (show > 0) {
      // rays of light
      g.save();
      g.globalCompositeOperation = 'lighter';
      const n = d.grade === 4 ? 16 : 12;
      for (let i = 0; i < n; i++) {
        const a = spin + (i / n) * Math.PI * 2,
          hw = d.grade === 4 ? 0.11 : 0.09,
          R0 = Math.max(W, H);
        g.fillStyle = rgba(d.grade === 4 && i % 2 ? '#3dbfae' : col, 0.13 * show * (0.6 + d.grade * 0.14));
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a - hw) * R0, cy + Math.sin(a - hw) * R0);
        g.lineTo(cx + Math.cos(a + hw) * R0, cy + Math.sin(a + hw) * R0);
        g.fill();
      }
      g.restore();
      glow(cx, cy, 96, col, 0.35 * show);
    } else glow(cx, cy, 70, '#ff8a2b', 0.18);
    // plinth
    const pw = Math.min(W - 20, Math.max(70, w + 24)),
      px = Math.round(cx - pw / 2);
    const tall = base - foot; // pedestal: a slab, a column of stone, a foot
    R('#0a0706', px + 3, foot + 3, pw - 6, tall);
    R('#3d342d', px + 4, foot + 4, pw - 8, tall);
    R('#4c4139', px + 4, foot + 4, 5, tall);
    R('#2b2420', px + pw - 12, foot + 4, 8, tall);
    for (let y = foot + 26, n = 0; y < base - 8; y += 11, n++) {
      R('#2b2420', px + 4, y, pw - 8, 1);
      R('#4c4139', px + 4, y + 1, pw - 8, 1);
      for (let x = px + 12 + (n % 2) * 9; x < px + pw - 8; x += 18) R('#2b2420', x, y + 1, 1, 10);
    }
    R('#0a0706', px - 1, foot - 1, pw + 2, 6);
    R('#5c5047', px, foot, pw, 4);
    R('#8a7a6a', px, foot, pw, 1);
    R('#f5c04a', px + 8, foot + 8, pw - 16, 1);
    if (tall > 30) {
      R('#f5c04a', px + 8, foot + 21, pw - 16, 1);
      for (let x = px + 13; x < px + pw - 12; x += 9) R('#c18014', x, foot + 12, 3, 5);
      R('#0a0706', px - 5, base - 8, pw + 10, 9);
      R('#5c5047', px - 4, base - 7, pw + 8, 8);
      R('#8a7a6a', px - 4, base - 7, pw + 8, 1);
    }
    R('#8a2a24', cx - pw * 0.36, foot - 4, pw * 0.72, 4);
    R('#c8483a', cx - pw * 0.36, foot - 4, pw * 0.72, 1);
    if (trial)
      for (const s of [-1, 1]) {
        const bx = Math.round(cx + s * (W * 0.4));
        R('#0a0706', bx - 9, rect.y - 4, 18, 74);
        R('#7a1f1a', bx - 8, rect.y - 4, 16, 70);
        R('#b5342a', bx - 8, rect.y - 4, 4, 70);
        R('#f5c04a', bx - 8, rect.y + 60, 16, 2);
        g.drawImage(AE.icons.get('anvilgold').canvas(), bx - 8, rect.y + 20);
      }
    const bob = calm ? 0 : Math.round(Math.sin(t * 1.6) * 1.4),
      x = Math.round(cx - w / 2),
      y = Math.round(foot - h - 3 + (show >= 1 ? bob : 0));
    if (show > 0) {
      weaponGlow(d, x, y, 1.1 + Math.sin(t * 3) * 0.35, k);
      g.imageSmoothingEnabled = k !== 1;
      g.drawImage(c, x, y, w, h);
      g.imageSmoothingEnabled = false;
      const shineEvery = [0, 5, 3.4, 2.6, 1.9][d.grade];
      if (shineEvery) {
        const u = (t % shineEvery) / 0.6;
        if (u < 1) {
          g.save();
          g.beginPath();
          const sx = x + u * (w + h * 0.5) - h * 0.25;
          g.moveTo(sx, y);
          g.lineTo(sx + 7, y);
          g.lineTo(sx + 7 - h * 0.3, y + h);
          g.lineTo(sx - h * 0.3, y + h);
          g.clip();
          g.globalAlpha = 0.6;
          g.drawImage(
            whiteOf(c, 'r' + [d.type, d.material, d.gem, d.grip, d.grade, d.seed].join()),
            x,
            y,
            w,
            h
          );
          g.restore();
        }
      }
      if (d.grade >= 2 && Math.random() < [0, 0, 0.02, 0.05, 0.12][d.grade] * (calm ? 0.4 : 1))
        twinkle(x + rand(0, w), y + rand(0, h * 0.8), d.grade === 4 ? '#ffe89a' : '#ffffff');
      if (d.grade === 4 && Math.random() < (calm ? 0.06 : 0.22))
        motes(cx, foot - 8, 1, AE.weapons.GLOW[d.gem] || '#ffd96c', w * 0.55);
    }
    if (show < 1)
      drawCloth(cx, foot, Math.max(w + 22, 84), h + 8, show, ['sword', 'dagger', 'spear'].includes(d.type));
  }
  function drawCloth(cx, foot, w, h, gone, pointed) {
    // a cloth over something exciting
    const fly = ease(gone),
      y0 = foot - h - fly * (H * 0.9),
      wave = (u) => Math.sin(u * 9 + t * (gone > 0 ? 16 : 1.6)) * (gone > 0 ? 5 : 1);
    g.save();
    g.globalAlpha = 1 - Math.max(0, gone - 0.6) * 2.5;
    for (let i = 0; i < w; i++) {
      const u = (i / (w - 1)) * 2 - 1,
        top = pointed
          ? (h * 0.74 * (1 - Math.exp(-Math.abs(u) * 2.5))) / 0.918
          : Math.pow(Math.abs(u), 3.4) * h * 0.55,
        fold = Math.sin(u * 13 + 1) + Math.sin(u * 29) * 0.4;
      const x = Math.round(cx - w / 2 + i),
        y = Math.round(y0 + top + wave(u)),
        b = Math.round(y0 + h + 3 + Math.abs(fold) * 2 + wave(u + 1));
      R(fold > 0.7 ? '#c8483a' : fold > -0.3 ? '#a3322a' : '#741f1c', x, y, 1, Math.max(1, b - y));
      R('#e2705c', x, y, 1, 1);
      R('#f5c04a', x, b - 4, 1, 2);
      R('#0a0706', x, b, 1, 1);
    }
    g.restore();
  }

  /* ---------- the final dawn ---------- */
  let dawn = null,
    dawnKey = '';
  function drawDawn() {
    const hy = Math.round(Math.max(rect.y + 18, Math.min(H * 0.5, rect.y + rect.h - 84))),
      key = W + 'x' + H + 'x' + hy;
    if (dawnKey !== key) {
      dawnKey = key;
      dawn = make(W, H);
      const q = dawn.getContext('2d'),
        sky = ['#2a2350', '#4a3268', '#7a4274', '#b8566e', '#e87a58', '#ffa75a', '#ffd284', '#ffeab4'];
      for (let y = 0; y < hy + 10; y++)
        for (let x = 0; x < W; x++) {
          const v = (y / hy) * (sky.length - 1),
            i = Math.min(
              sky.length - 1,
              Math.floor(v) + (v % 1 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)
            );
          q.fillStyle = sky[i];
          q.fillRect(x, y, 1, 1);
        }
      const hills = [
        [0, 26, '#8a5a78', 41],
        [10, 20, '#5e4668', 27],
        [22, 15, '#3f3a50', 19],
        [40, 9, '#2f3f3c', 33]
      ];
      hills.forEach(([dy, amp, c, len], n) => {
        for (let x = 0; x < W; x++) {
          const h =
            hy -
            amp * 0.4 +
            dy +
            Math.sin(x / len + n * 2) * amp * 0.5 +
            Math.sin(x / (len * 0.37) + n) * amp * 0.18;
          q.fillStyle = c;
          q.fillRect(x, Math.round(h), 1, H);
          q.fillStyle = mix(c, '#ffc47a', 0.35);
          q.fillRect(x, Math.round(h), 1, 1);
        }
      });
      for (let i = 0; i < 130; i++) {
        q.fillStyle = hash(i, 1, 4) > 0.5 ? '#35493a' : '#1a241f';
        q.fillRect((hash(i, 2, 4) * W) | 0, hy + 54 + ((hash(i, 3, 4) * (H - hy - 54)) | 0), 3, 1);
      }
      const lane = (y, x0, x1) => {
        for (let x = Math.round(x0); x < x1; x++) {
          const e = Math.min(x - x0, x1 - x);
          if (e < 1.5 && hash(x, y, 8) > 0.5) continue;
          const u = (x - x0) / (x1 - x0);
          q.fillStyle =
            hash(x >> 1, y, 9) > 0.9 ? '#6e5236' : u < 0.35 ? '#a98558' : u > 0.85 ? '#6e5236' : '#8f6e4a';
          q.fillRect(x, y, 1, 1);
        }
      };
      const doorX = Math.round(W * 0.03) + 40,
        doorY = hy + 74;
      for (let y = hy + 27; y < H; y++) {
        const u = (y - hy - 27) / (H - hy - 27),
          k = Math.min(1, u / 0.6),
          x = W * (0.86 - 0.4 * k * k * (3 - 2 * k)) + Math.sin(u * 5) * 5,
          w = 2.5 + Math.pow(u, 1.4) * W * 0.3;
        lane(y, x - w / 2, x + w / 2);
        if (y >= doorY - 1 && y < doorY + 5) lane(y, doorX - 5, x);
      }
      const cot = pixCanvas(80, 74, (p) => {
        p.part(
          (x, y) => y >= 34 && y < 72 && x >= 12 && x <= 68,
          (x, y) => {
            const r = Math.floor(y / 6),
              o = (r % 2) * 5;
            return (x + o) % 10 === 0 || y % 6 === 0
              ? '#3d342d'
              : x < 24
                ? '#8a7a6a'
                : hash(((x + o) / 10) | 0, r, 2) > 0.5
                  ? '#6d6054'
                  : '#5c5047';
          },
          '#120c0a'
        );
        p.part(
          (x, y) => y >= 12 && y <= 36 && Math.abs(x - 40) <= 14 + (y - 12) * 0.95,
          (x, y) =>
            y % 5 === 0
              ? '#5a2a1c'
              : (x + ((y / 5) | 0) * 3) % 7 === 0
                ? '#6e3422'
                : x < 36
                  ? '#a8543a'
                  : '#8a4230',
          '#120c0a'
        );
        p.part(
          (x, y) => x >= 54 && x <= 63 && y >= 0 && y <= 26,
          (x, y) => (y < 3 ? '#8a7a6a' : x < 57 ? '#73655a' : '#4c4139'),
          '#120c0a'
        );
        p.part(
          (x, y) => x >= 33 && x <= 47 && y >= 46 && y < 72,
          (x, y) => (x === 40 ? WOOD[1] : x < 36 ? WOOD[4] : WOOD[3]),
          '#120c0a'
        );
        p.rect(18, 44, 10, 11, '#120c0a');
        p.rect(19, 45, 8, 9, '#ffb84a');
        p.rect(22, 45, 2, 9, WOOD[2]);
        p.rect(19, 49, 8, 1, WOOD[2]);
        p.rect(53, 44, 10, 11, '#120c0a');
        p.rect(54, 45, 8, 9, '#ffd98a');
        p.rect(57, 45, 2, 9, WOOD[2]);
        p.rect(30, 38, 20, 7, WOOD[4]);
        p.art(35, 39, ['yyyyyyyyy', '..yyyyy..', '...yyy...', '..yyyyy..'], { y: '#2a1a10' });
      });
      q.drawImage(cot, Math.round(W * 0.03), hy + 2);
      dawn.cot = { x: Math.round(W * 0.03), y: hy + 2 };
    }
    const sun = Math.min(1, t2 / 6),
      sy = hy + 12 - sun * 34;
    g.drawImage(dawn, 0, 0);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, hy - 1);
    g.clip();
    glow(W * 0.66, sy, 110, '#ffc46a', 0.55);
    g.fillStyle = '#fff3c4';
    g.beginPath();
    g.arc(Math.round(W * 0.66), Math.round(sy), 13, 0, 7);
    g.fill();
    g.restore();
    for (let x = 0; x < W; x++) {
      const h = hy - 26 * 0.4 + Math.sin(x / 41) * 13 + Math.sin(x / 15.2) * 4.7;
      if (Math.abs(x - W * 0.66) < 20) R('#8a5a78', x, h, 1, hy + 4 - h);
    }
    glow(W * 0.66, hy, 120, '#ff9a4a', 0.28 * sun);
    const c = dawn.cot;
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.16 + i / 7) % 1;
      g.save();
      g.globalAlpha = 0.5 * (1 - u);
      g.fillStyle = '#e9d8d4';
      const r = 2 + u * 7;
      g.fillRect(
        Math.round(c.x + 58 + Math.sin(u * 5 + i) * 3 + u * 16 - r),
        Math.round(c.y - 2 - u * 46 - r / 2),
        Math.round(r * 2),
        Math.round(r)
      );
      g.restore();
    }
    glow(c.x + 23, c.y + 50, 22, '#ffb347', 0.6);
    // Cinder keeps watch by the door
    g.drawImage(dawnCat(), c.x + 60, c.y + 60 - (Math.sin(t * 2) > 0.9 ? 1 : 0));
    // heroes setting off over the hill, their weapons catching the light
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.022 + i * 0.17) % 1,
        x = W * 0.42 + u * W * 0.62,
        y = hy + 14 - 15 * 0.4 + 22 - 22 + Math.sin(x / 19 + 4) * 7.5 + Math.sin(x / 7.03 + 2) * 2.7 + 8,
        st = Math.floor(t * 4 + i) % 2;
      const X = Math.round(x),
        Y = Math.round(y);
      R('#1c1a26', X, Y - 9, 4, 6);
      R('#1c1a26', X, Y - 12, 4, 3);
      R('#1c1a26', X + (st ? 0 : 1), Y - 3, 1, 3);
      R('#1c1a26', X + (st ? 3 : 2), Y - 3, 1, 3);
      R('#1c1a26', X + 5, Y - 16, 1, 13);
      if (Math.sin(t * 2.2 + i * 1.9) > 0.55) {
        R('#fff6cf', X + 4, Y - 16, 3, 1);
        R('#fff6cf', X + 5, Y - 18, 1, 5);
      }
    }
    for (let i = 0; i < 3; i++) {
      const bx = ((t * 9 + i * 31) % (W + 30)) - 15,
        by = hy * 0.3 + i * 9 + Math.sin(t + i) * 3,
        f = Math.sin(t * 8 + i) > 0;
      R('#3a2a4a', bx, by, 2, 1);
      R('#3a2a4a', bx - 2, by + (f ? -1 : 1), 2, 1);
      R('#3a2a4a', bx + 2, by + (f ? -1 : 1), 2, 1);
    }
  }
  const dawnCat = pixLater(() =>
    pixCanvas(14, 16, (p) => {
      p.ellipse(7, 11, 4, 4.4, FUR.m);
      p.ellipse(7, 5, 3.6, 3, FUR.m);
      p.dots(
        [
          [4, 1],
          [4, 2],
          [5, 2]
        ],
        FUR.m
      );
      p.dots(
        [
          [10, 1],
          [10, 2],
          [9, 2]
        ],
        FUR.o
      );
      p.dots(
        [
          [5, 5],
          [9, 5]
        ],
        '#ffe07a'
      );
      p.rect(11, 13, 3, 2, FUR.o);
      p.rect(5, 14, 5, 1, FUR.w);
      p.outline('#120c0a');
    })
  );
  let t2 = 0;

  /* ---------- running it ---------- */
  function resize(cssW, cssH) {
    const w = Math.ceil(cssW / SCALE),
      h = Math.ceil(cssH / SCALE);
    if (w === W && h === H && wall) return;
    W = cv.width = w;
    H = cv.height = h;
    cv.style.width = w * SCALE + 'px';
    cv.style.height = h * SCALE + 'px';
    g.imageSmoothingEnabled = false;
    bigFire = new Fire(W + 24, 74); // wider than the view, so its fading edges stay out of sight
    buildWall();
    propsKey = '';
    dawnKey = '';
  }
  function init(canvas) {
    cv = canvas;
    g = cv.getContext('2d');
    hearthFire = new Fire(47, 30);
  }
  function setView(name, d) {
    if (name !== view) {
      bits = bits.filter((p) => p.k === 'ember');
      if (name === 'dawn') t2 = 0;
    }
    view = name;
    data = d || {};
  }
  function setRect(css) {
    rect.x = css.x / SCALE;
    rect.y = css.y / SCALE;
    rect.w = css.w / SCALE;
    rect.h = css.h / SCALE;
    room.target = rect.y + rect.h - 9;
  }
  const snapCamera = () => {
    room.floor = room.target;
  };
  function setRoom(r) {
    Object.assign(room, r);
  }

  let emberWait = 0;
  function update(dt) {
    t += dt;
    t2 += dt;
    room.floor += (room.target - room.floor) * Math.min(1, dt * (calm ? 60 : 9));
    if (Math.abs(room.target - room.floor) < 0.4) room.floor = room.target;
    if (view === 'forge') hearthFire.update(dt, 0.78 + flare() * 0.42);
    if (view === 'heat') bigFire.update(dt, 0.62 + (data.heat || 0) * 0.45);
    cat.awake = Math.max(0, cat.awake - dt);
    cat.twitch = Math.max(0, cat.twitch - dt);
    cat.next -= dt;
    if (cat.next <= 0) {
      cat.next = rand(2, 6);
      cat.twitch = 0.25;
    }
    emberWait -= dt;
    if (emberWait <= 0) {
      emberWait = calm ? 0.9 : 0.22;
      if (view === 'forge')
        add({
          k: 'ember',
          x: rand(14, 60),
          y: room.floor - 26,
          vx: 0,
          vy: -rand(9, 22),
          life: rand(3, 7),
          age: 0,
          s: rand(0, 9)
        });
      else if (view !== 'dawn')
        add({
          k: 'ember',
          x: rand(0, W),
          y: H + 2,
          vx: 0,
          vy: -rand(10, 26),
          life: rand(5, 11),
          age: 0,
          s: rand(0, 9)
        });
    }
    moveBits(dt);
    shakeT = Math.max(0, shakeT - dt);
    flash = Math.max(0, flash - dt * 2.6);
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (shakeT > 0 && !calm) {
      const k = shakeSize * (shakeT / 0.28);
      g.setTransform(1, 0, 0, 1, Math.round(rand(-k, k)), Math.round(rand(-k, k)));
    }
    if (view === 'heat') drawHeat();
    else if (view === 'hammer') drawHammer();
    else if (view === 'quench') drawQuench();
    else if (view === 'polish') drawPolish();
    else if (view === 'reveal') drawReveal();
    else if (view === 'dawn') drawDawn();
    else drawRoom();
    drawBits(false);
    drawBits(true);
    if (data.dim) shade('#0c0807', data.dim);
    if (flash > 0) shade(flashColour, Math.min(0.85, flash));
  }
  const shake = (size) => {
    if (!calm) {
      shakeSize = size;
      shakeT = 0.28;
    }
  };
  const doFlash = (amount, colour) => {
    flash = calm ? amount * 0.3 : amount;
    flashColour = colour || '#fff3d0';
  };

  return {
    SCALE,
    init,
    resize,
    setView,
    setRect,
    setRoom,
    snapCamera,
    update,
    draw,
    shake,
    flash: doFlash,
    sparks,
    steam,
    confetti,
    hearts,
    twinkle,
    motes,
    petCat,
    wakeCat,
    metalSpot,
    strikeLane,
    polishSpot,
    setCalm: (v) => {
      calm = !!v;
    },
    get data() {
      return data;
    },
    get view() {
      return view;
    },
    get size() {
      return { W, H };
    },
    get catSpot() {
      return { x: cat.x * SCALE, y: cat.y * SCALE };
    },
    get water() {
      return { x: rect.x + rect.w / 2, y: quenchRim() };
    }
  };
})();
