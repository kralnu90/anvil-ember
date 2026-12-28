/* ==========================================================================
   Anvil & Ember: hero portraits.
   Each face is built in layers (cloak, body, head, hair, hat, odds and ends)
   from the hero's kind and a seed, then given a mood and a blink.
   ========================================================================== */
'use strict';

AE.heroes = (function () {
  const { Pix, mix, seeded } = AE.pix;
  const SIZE = 40;

  // [outline, shade, skin, light, blush]
  const SKIN = [
    ['#4d271c', '#d3936f', '#f0c09a', '#ffdcba', '#e88b78'],
    ['#4d231a', '#c98463', '#e6aa84', '#f9cda6', '#dd7868'],
    ['#42200f', '#ad6f44', '#cf9365', '#e8b489', '#c26249'],
    ['#33170c', '#7f4a2c', '#a0663d', '#c08656', '#a2493a'],
    ['#210e08', '#54301d', '#6f432b', '#8f5b3c', '#843c30']
  ];
  const GREEN = ['#152a0f', '#4a7a31', '#6ba246', '#93c963', '#b98d4e'];
  // [dark, mid, light]
  const HAIR = [
    ['#2a1a12', '#4a2e1e', '#6d4630'],
    ['#1a1614', '#312a27', '#514742'],
    ['#6b2f10', '#a34e1c', '#d57a35'],
    ['#8a5c1c', '#c98f34', '#f0c566'],
    ['#58221a', '#8a3a28', '#b85c40']
  ];
  const GREY = [
    ['#77716c', '#a8a29b', '#d6d1c9'],
    ['#8f8a88', '#c9c4bf', '#f3efe9']
  ];
  const EYE = '#1b1210';

  /* ---------- shared layers ---------- */
  function shoulders(p, c, wide, top) {
    // c = [dark, mid, light]
    const w = wide || 15,
      t = top || 29;
    for (let y = t; y < SIZE; y++) {
      const half = Math.min(w, 5 + (y - t) * 3.2);
      for (let x = Math.ceil(19.5 - half); x <= 19.5 + half; x++) {
        const u = (x - 19.5) / half;
        p.set(x, y, u < -0.55 ? c[2] : u > 0.5 ? c[0] : c[1]);
      }
    }
  }
  function neck(p, s) {
    p.rect(17, 25, 6, 5, s[1]);
    p.rect(17, 27, 3, 3, s[2]);
  }
  function head(p, s) {
    const rows = [
      [11, 15, 24],
      [12, 13, 26],
      [13, 12, 27],
      [14, 12, 27],
      [15, 12, 27],
      [16, 12, 27],
      [17, 12, 27],
      [18, 12, 27],
      [19, 12, 27],
      [20, 12, 27],
      [21, 12, 27],
      [22, 12, 27],
      [23, 13, 26],
      [24, 14, 25],
      [25, 16, 23]
    ];
    for (const [y, a, b] of rows)
      for (let x = a; x <= b; x++)
        p.set(x, y, x > b - 2 || y > 23 ? s[1] : x < a + 2 && y < 22 ? s[3] : s[2]);
    p.rect(10, 17, 2, 4, s[2]);
    p.set(11, 19, s[1]);
    p.rect(28, 17, 2, 4, s[1]);
  }
  // mood: calm | happy | awe | shy
  function face(p, s, mood, shut, o) {
    o = o || {};
    const L = 15,
      R = 23,
      y = o.eyeY || 17,
      brow = o.brow || mix(s[0], s[1], 0.25);
    for (const x of [L, R]) {
      if (shut) {
        p.rect(x - (x === L ? 0 : 0), y + 2, 2, 1, EYE);
        p.set(x === L ? x - 1 : x + 2, y + 1, EYE);
      } else if (mood === 'happy') {
        p.set(x - 1, y + 2, EYE);
        p.rect(x, y + 1, 2, 1, EYE);
        p.set(x + 2, y + 2, EYE);
      } else if (mood === 'awe') {
        p.rect(x - 1, y - 1, 4, 5, '#ffffff');
        p.rect(x, y, 2, 3, EYE);
        p.set(x, y, '#ffffff');
        p.set(x - 1, y - 1, s[2]);
        p.set(x + 2, y - 1, s[2]);
        p.set(x - 1, y + 3, s[2]);
        p.set(x + 2, y + 3, s[2]);
      } else {
        p.rect(x, y, 2, 3, EYE);
        p.set(x, y, '#ffffff');
      }
    }
    const by = y - (mood === 'awe' ? 4 : 2);
    if (!o.noBrow) {
      if (mood === 'shy') {
        p.rect(L, by, 2, 1, brow);
        p.set(L - 1, by + 1, brow);
        p.rect(R, by, 2, 1, brow);
        p.set(R + 2, by + 1, brow);
      } else {
        p.rect(L - 1, by, 3, 1, brow);
        p.rect(R, by, 3, 1, brow);
      }
    }
    p.rect(19, y + 3, 2, 1, s[1]);
    p.set(20, y + 2, s[1]);
    p.rect(13, y + 4, 2, 1, s[4]);
    p.rect(25, y + 4, 2, 1, s[4]);
    if (o.noMouth) return;
    const m = mix(s[0], '#7a1f1a', 0.35),
      my = y + 5;
    if (mood === 'awe') {
      p.rect(18, my, 4, 3, m);
      p.rect(19, my + 1, 2, 1, '#d9685c');
    } else if (mood === 'happy') {
      p.rect(17, my, 6, 1, m);
      p.rect(18, my + 1, 4, 1, '#fff4e4');
      p.rect(18, my + 2, 4, 1, m);
    } else if (mood === 'shy') {
      p.set(18, my + 1, m);
      p.set(19, my, m);
      p.set(20, my + 1, m);
      p.set(21, my, m);
    } else {
      p.set(17, my, m);
      p.rect(18, my + 1, 4, 1, m);
      p.set(22, my, m);
    }
  }
  function shortHair(p, h) {
    p.rect(14, 8, 12, 1, h[2]);
    p.rect(12, 9, 16, 2, h[1]);
    p.rect(11, 11, 18, 2, h[1]);
    p.rect(11, 13, 2, 5, h[1]);
    p.rect(27, 13, 2, 5, h[0]);
    p.dots(
      [
        [13, 13],
        [15, 13],
        [16, 13],
        [18, 13],
        [21, 13],
        [22, 13],
        [24, 13],
        [26, 13],
        [15, 14],
        [22, 14]
      ],
      h[1]
    );
    p.rect(14, 9, 6, 1, h[2]);
    p.rect(13, 10, 3, 1, h[2]);
  }
  function curls(p, h) {
    for (const [x, y, r] of [
      [13, 11, 3],
      [18, 8, 3],
      [23, 8, 3],
      [27, 12, 3],
      [11, 16, 2.4],
      [29, 17, 2.4],
      [15, 9, 3],
      [21, 10, 3],
      [26, 9, 2.5],
      [11, 20, 2],
      [29, 21, 2]
    ])
      p.ellipse(x, y, r, r, (u, v) => (u + v < -0.5 ? h[2] : u + v > 0.7 ? h[0] : h[1]));
  }
  function longHair(p, h) {
    // falls behind the shoulders
    p.rect(12, 8, 16, 4, h[1]);
    p.rect(9, 11, 22, 20, h[1]);
    p.rect(8, 15, 24, 15, h[1]);
    p.rect(27, 12, 4, 19, h[0]);
    p.rect(9, 14, 2, 14, h[2]);
  }
  function fringe(p, h) {
    p.rect(14, 8, 12, 1, h[2]);
    p.rect(12, 9, 16, 3, h[1]);
    p.rect(11, 11, 2, 10, h[1]);
    p.rect(27, 11, 2, 10, h[0]);
    p.rect(13, 12, 7, 1, h[1]);
    p.rect(13, 13, 4, 1, h[1]);
    p.rect(24, 12, 3, 2, h[1]);
    p.rect(14, 9, 7, 1, h[2]);
  }
  function hood(p, c, deep) {
    // c = [dark, mid, light]
    p.part(
      (x, y) => {
        const u = (x - 19.5) / 13.2,
          v = (y - 19) / 15.5;
        if (u * u + v * v > 1 || y > 33) return false;
        const a = (x - 19.5) / (deep ? 7.4 : 8.4),
          b = (y - (deep ? 20.5 : 20)) / (deep ? 7.6 : 9.2);
        return a * a + b * b > 1;
      },
      (x, y) => {
        const u = (x - 19.5) / 13;
        return u < -0.6 || y < 7 ? c[2] : u > 0.55 ? c[0] : c[1];
      },
      null
    );
    p.set(19, 2, c[1]);
    p.set(20, 2, c[1]);
    p.rect(18, 3, 4, 1, c[2]);
  }
  function beard(p, h, len, wide) {
    const w = wide || 8;
    for (let y = 20; y < 20 + len; y++) {
      const t = (y - 20) / len,
        half = y < 23 ? w : w * Math.sqrt(1 - Math.pow((y - 23) / (len - 2), 2));
      for (let x = Math.ceil(19.5 - half); x <= 19.5 + half; x++) {
        if (y < 23 && Math.abs(x - 19.5) < 5.6 - (y - 20) * 0.8) continue;
        const wave = (x + Math.round(Math.sin(y / 2.2) * 1.2) + 40) % 4 === 0;
        p.set(x, y, wave ? h[0] : x < 17 && t < 0.7 ? h[2] : h[1]);
      }
    }
    p.rect(16, 22, 8, 1, h[1]);
    p.rect(15, 21, 3, 1, h[2]);
    p.rect(22, 21, 3, 1, h[1]); // moustache
  }
  function smileOver(p, mood, y) {
    // a mouth on top of a beard
    if (mood === 'awe') {
      p.rect(18, y, 4, 2, '#4a1512');
    } else if (mood === 'happy') {
      p.rect(17, y, 6, 1, '#4a1512');
      p.rect(18, y + 1, 4, 1, '#fff0dc');
    } else p.rect(18, y, 4, 1, '#4a1512');
  }

  /* ---------- one painter for each kind of hero ---------- */
  const PAINT = {
    squire(p, k, mood, shut) {
      // a helmet two sizes too big
      const tab = [
        ['#7a1d1a', '#b5342a', '#dc5b46'],
        ['#174a6a', '#2673a0', '#4a9cc8'],
        ['#2c5a22', '#47873a', '#70b05c']
      ][k.v3];
      shoulders(p, tab, 13);
      p.rect(16, 31, 8, 9, '#efe3c4');
      p.dots(
        [
          [19, 33],
          [20, 33],
          [17, 35],
          [18, 35],
          [19, 35],
          [20, 35],
          [21, 35],
          [22, 35],
          [18, 36],
          [19, 36],
          [20, 36],
          [21, 36],
          [18, 38],
          [21, 38],
          [18, 37],
          [19, 37],
          [20, 37],
          [21, 37],
          [19, 34],
          [20, 34]
        ],
        tab[1]
      );
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood === 'calm' ? 'shy' : mood, shut, { eyeY: 18, noBrow: true });
      p.rect(12, 14, 2, 4, k.hair[1]);
      p.rect(26, 14, 2, 4, k.hair[0]);
      p.dots(
        [
          [14, 15],
          [15, 15],
          [17, 15],
          [23, 15],
          [25, 15]
        ],
        k.hair[1]
      );
      const m = ['#3f4c58', '#7f919f', '#b9c7d1'];
      p.ellipse(19.5, 9, 10, 7, (u, v) =>
        u + v < -0.5 ? '#e6eef3' : u > 0.45 ? m[0] : u < -0.1 ? m[2] : m[1]
      );
      p.rect(7, 12, 26, 2, m[1]);
      p.rect(7, 12, 12, 1, m[2]);
      p.rect(26, 13, 7, 1, m[0]);
      p.rect(19, 2, 2, 11, m[2]);
      p.dots(
        [
          [10, 13],
          [15, 13],
          [24, 13],
          [29, 13]
        ],
        '#f2d27a'
      );
      if (mood === 'calm') {
        p.set(29, 16, '#8fd4f5');
        p.rect(29, 17, 2, 2, '#8fd4f5');
        p.set(29, 17, '#e4f7ff');
      }
    },
    dwarf(p, k, mood, shut) {
      const c = [
        ['#5b3512', '#8a5521', '#b87c38'],
        ['#3c2450', '#5e3a7c', '#8558a8'],
        ['#1c4a46', '#2e716a', '#4f9c92']
      ][k.v3];
      shoulders(p, c, 18, 28);
      p.rect(4, 32, 6, 3, '#9aa6ae');
      p.rect(30, 32, 6, 3, '#6f7b84');
      neck(p, k.skin);
      head(p, k.skin);
      p.rect(11, 14, 1, 8, k.skin[2]);
      p.rect(28, 14, 1, 8, k.skin[1]);
      face(p, k.skin, mood, shut, { noMouth: true, brow: k.hair[1] });
      p.rect(14, 15, 4, 1, k.hair[1]);
      p.rect(22, 15, 4, 1, k.hair[0]);
      p.rect(13, 16, 13, 1, k.skin[2]);
      if (mood !== 'awe') {
        p.rect(14, 17, 1, 3, k.skin[3]);
        p.rect(17, 17, 1, 3, k.skin[3]);
      }
      p.ellipse(19.5, 20.5, 2.4, 1.8, k.skin[4]);
      p.set(18, 20, k.skin[3]);
      beard(p, k.hair, 18, 10.5);
      smileOver(p, mood, 24);
      for (const x of [13, 25]) {
        p.rect(x, 33, 3, 6, k.hair[2]);
        p.rect(x, 36, 3, 1, '#f0c04a');
        p.rect(x, 34, 3, 1, k.hair[0]);
      }
      const m = ['#4a3a20', '#a07a2e', '#e0b550'];
      p.ellipse(19.5, 10, 10, 7, (u, v) =>
        v > 0.45 ? null : u + v < -0.6 ? '#dfe7ec' : u > 0.4 ? '#566370' : '#8d9ba7'
      );
      p.rect(9, 11, 22, 2, m[1]);
      p.rect(9, 11, 10, 1, m[2]);
      p.rect(18, 3, 4, 9, m[1]);
      p.rect(18, 3, 1, 9, m[2]);
      p.dots(
        [
          [11, 12],
          [15, 12],
          [24, 12],
          [28, 12]
        ],
        m[0]
      );
    },
    rogue(p, k, mood, shut) {
      const c = [
        ['#231a38', '#3d2f5e', '#5d4a88'],
        ['#14302e', '#22504c', '#3a7770'],
        ['#33181c', '#5a2a30', '#844248']
      ][k.v3];
      shoulders(p, c, 16, 28);
      neck(p, k.skin);
      head(p, k.skin);
      p.rect(12, 11, 16, 3, k.hair[1]);
      p.rect(12, 14, 3, 2, k.hair[1]);
      p.rect(17, 14, 5, 1, k.hair[1]);
      p.rect(12, 16, 16, 5, '#1a1418');
      p.rect(12, 16, 6, 1, '#3a2d36'); // the mask that definitely isn't a mask
      face(p, k.skin, mood, shut, { noBrow: true });
      if (!shut && mood !== 'happy')
        for (const x of [15, 23]) {
          p.rect(x - 1, 17, 4, 3, '#f4efe4');
          p.rect(x + (mood === 'awe' ? 0 : 1), 17, 2, 3, EYE);
        }
      if (shut || mood === 'happy') for (const x of [15, 23]) p.rect(x - 1, 18, 4, 1, '#f4efe4');
      if (mood === 'calm') {
        p.rect(18, 23, 5, 1, k.skin[0]);
        p.set(23, 22, k.skin[0]);
      }
      hood(p, c);
      p.ellipse(19.5, 33, 2.4, 2.4, '#f0c04a');
      p.set(19, 32, '#fff3b8');
    },
    knight(p, k, mood, shut) {
      const m = ['#48545f', '#8797a4', '#c6d3dc', '#f4f9fc'],
        pl = [
          ['#8f1d1d', '#d23a30', '#ff7860'],
          ['#123f72', '#2a74bd', '#6cb2ee'],
          ['#5e4a08', '#c79a1e', '#ffdd6a']
        ][k.v3];
      shoulders(p, m, 17, 28);
      p.ellipse(7, 33, 5, 4, (u, v) => (u + v < -0.3 ? m[3] : m[2]));
      p.ellipse(32, 33, 5, 4, (u) => (u < 0 ? m[1] : m[0]));
      p.rect(14, 29, 12, 3, m[2]);
      p.rect(14, 31, 12, 1, m[0]);
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, {});
      if (k.v2) {
        p.rect(15, 21, 4, 1, k.hair[1]);
        p.rect(21, 21, 4, 1, k.hair[1]);
        p.set(14, 20, k.hair[1]);
        p.set(25, 20, k.hair[1]);
      }
      p.part(
        (x, y) => {
          const u = (x - 19.5) / 11,
            v = (y - 18) / 12.5;
          if (u * u + v * v > 1 || y > 27) return false;
          return !(x >= 13 && x <= 26 && y >= 14 && y <= 25);
        },
        (x, y) => (x < 12 || y < 8 ? m[2] : x > 26 ? m[0] : m[1]),
        null
      );
      p.rect(9, 10, 21, 4, m[2]);
      p.rect(9, 13, 21, 1, m[0]);
      p.rect(10, 10, 9, 1, m[3]);
      for (let x = 12; x < 28; x += 3) p.rect(x, 11, 1, 2, m[0]); // raised visor
      for (let i = 0; i < 9; i++)
        p.ellipse(20 + i * 1.15, 5 - Math.sin(i / 2.6) * 3 + i * 0.35, 2.3, 2.3, (u, v) =>
          v < -0.2 ? pl[2] : u > 0.3 ? pl[0] : pl[1]
        );
    },
    bard(p, k, mood, shut) {
      const c = [
        ['#6a1550', '#a02a7a', '#d458a8'],
        ['#17606a', '#2a93a0', '#58c4cc'],
        ['#8a4a08', '#c9781c', '#f2a746']
      ][k.v3];
      if (k.v2) longHair(p, k.hair);
      shoulders(p, c, 14);
      for (let x = 8; x < 32; x += 6) p.rect(x, 34, 2, 6, '#f7dc8a');
      p.rect(28, 21, 3, 14, '#5b3517');
      p.rect(28, 21, 1, 14, '#8d5d32');
      p.rect(27, 17, 5, 4, '#7a4a22');
      p.dots(
        [
          [26, 18],
          [26, 20],
          [32, 18],
          [32, 20]
        ],
        '#f0c04a'
      ); // lute neck
      neck(p, k.skin);
      for (let x = 12; x < 28; x += 3)
        p.ellipse(x + 1, 28, 1.8, 1.8, (u, v) => (v < 0 ? '#ffffff' : '#d9d2c4'));
      head(p, k.skin);
      face(p, k.skin, mood, shut, {});
      if (k.v2) fringe(p, k.hair);
      else curls(p, k.hair);
      p.part(
        (x, y) => {
          const u = (x - 18) / 12,
            v = (y - 8.5) / 4.6;
          return u * u + v * v <= 1 && y <= 11;
        },
        (x, y) => (y > 9 ? c[0] : x < 15 ? c[2] : c[1]),
        null
      );
      for (let i = 0; i < 12; i++) {
        p.rect(24 + i * 0.75, 8 - i * 0.62, 2, 2, i % 3 ? '#f7f3e6' : '#d8d2bf');
        if (i > 3) p.set(25 + i * 0.75, 6 - i * 0.62, '#ffffff');
      }
    },
    granny(p, k, mood, shut) {
      const h = GREY[1],
        c = [
          ['#5a2340', '#8a3a62', '#b9628c'],
          ['#2c3f6a', '#47619a', '#7390c6'],
          ['#35542c', '#567f48', '#83ab70']
        ][k.v3];
      p.ellipse(19.5, 5, 4.6, 4, (u, v) => (u + v < -0.4 ? h[2] : u > 0.3 ? h[0] : h[1]));
      shoulders(p, c, 14, 29);
      for (let y = 30; y < 40; y++)
        for (let x = 6; x < 34; x++) if (p.get(x, y) && (x + y) % 4 === 0) p.set(x, y, c[2]);
      p.ellipse(19.5, 33, 2.6, 2.6, '#cf3550');
      p.dots(
        [
          [19, 31],
          [21, 31],
          [17, 32],
          [22, 33]
        ],
        '#ff8fa0'
      );
      p.rect(19, 35, 1, 3, '#4f9a4a'); // the Red Thistle
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, { brow: h[0] });
      p.dots(
        [
          [14, 21],
          [25, 21],
          [15, 24],
          [24, 24]
        ],
        k.skin[1]
      );
      p.line(25, 12, 27, 16, k.skin[4]);
      p.rect(13, 9, 14, 3, h[1]);
      p.rect(12, 11, 3, 4, h[1]);
      p.rect(25, 11, 3, 3, h[0]);
      p.rect(14, 8, 8, 2, h[2]);
      p.rect(17, 12, 6, 1, h[1]);
      const g = '#e8c15a';
      for (const x of [13, 22]) {
        p.rect(x + 1, 16, 4, 1, g);
        p.rect(x + 1, 20, 4, 1, g);
        p.rect(x, 17, 1, 3, g);
        p.rect(x + 5, 17, 1, 3, g);
      }
      p.rect(19, 17, 3, 1, g);
    },
    ranger(p, k, mood, shut) {
      const c = [
        ['#1f3a1c', '#36602f', '#588a4a'],
        ['#3a3016', '#645226', '#927a3e'],
        ['#1b3a40', '#2f5f68', '#4e8a94']
      ][k.v3];
      if (k.v2) longHair(p, k.hair);
      shoulders(p, c, 16, 28);
      p.line(8, 30, 24, 39, '#5a3417', 2);
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, {});
      if (k.v2) fringe(p, k.hair);
      else {
        shortHair(p, k.hair);
        p.dots(
          [
            [15, 24],
            [17, 25],
            [19, 24],
            [21, 25],
            [23, 24]
          ],
          k.skin[0]
        );
      }
      p.part(
        (x, y) =>
          (y >= 4 && y <= 10 && Math.abs(x - 19.5) <= 3 + (y - 4) * 1.4) ||
          (y > 8 && y <= 10 && x >= 6 && x <= 33),
        (x, y) => (y > 9 ? c[0] : x < 17 ? c[2] : c[1]),
        null
      );
      p.rect(11, 8, 18, 1, '#5a3417');
      p.line(25, 8, 31, 1, '#c8452e', 2);
      p.line(25, 8, 30, 3, '#f0803a');
      const q = ['#7a3d14', '#b5642a', '#e09a58']; // the squirrel who recommended you
      p.ellipse(4, 25, 2.8, 4.4, (u) => (u < 0 ? q[1] : q[0]));
      p.ellipse(3, 21, 2.2, 2.4, q[2]);
      p.ellipse(8, 27, 2.6, 3, q[1]);
      p.ellipse(9, 23.5, 2.4, 2, q[1]);
      p.set(8, 21, q[1]);
      p.set(10, 21, q[1]);
      p.set(10, 23, EYE);
      p.rect(8, 27, 2, 2, q[2]);
    },
    wizard(p, k, mood, shut) {
      const h = GREY[k.v2],
        c = [
          ['#221c5a', '#3a329a', '#6258cc'],
          ['#4a164e', '#7a2c82', '#ad54b4'],
          ['#0f4247', '#1c6d74', '#3c9ea4']
        ][k.v3];
      if (k.v2) longHair(p, h);
      shoulders(p, c, 15);
      p.dots(
        [
          [8, 34],
          [12, 38],
          [28, 35],
          [31, 38],
          [25, 38]
        ],
        '#ffe487'
      );
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, { brow: h[1], noMouth: !k.v2 });
      p.rect(14, 14, 4, 1, h[2]);
      p.rect(22, 14, 4, 1, h[1]);
      if (k.v2) {
        p.rect(11, 12, 3, 12, h[1]);
        p.rect(26, 12, 3, 12, h[0]);
      } else {
        beard(p, h, 19, 8.5);
        smileOver(p, mood, 23);
      }
      p.part(
        (x, y) => {
          if (y >= 11 && y <= 13) return Math.abs(x - 19.5) <= 14.5 - Math.abs(y - 12) * 1.5;
          if (y < 0 || y > 11) return false;
          const lean = Math.pow((11 - y) / 11, 2) * 5;
          return Math.abs(x - 19.5 - lean) <= 1 + y * 0.78;
        },
        (x, y) => (y >= 12 ? c[0] : y === 11 ? c[1] : x < 18 + (11 - y) * 0.3 ? c[2] : c[1]),
        null
      );
      p.rect(11, 9, 18, 2, '#e8b53e');
      p.rect(11, 9, 8, 1, '#ffe08a');
      p.dots(
        [
          [17, 6],
          [22, 4],
          [16, 8],
          [24, 7]
        ],
        '#ffe487'
      );
      p.dots(
        [
          [20, 4],
          [19, 5],
          [19, 6],
          [20, 7],
          [21, 7]
        ],
        '#fff6cf'
      );
    },
    captain(p, k, mood, shut) {
      const c = [
        ['#152a4e', '#24477e', '#4470ae'],
        ['#4e1518', '#82272b', '#b34a48'],
        ['#15403a', '#256a60', '#46988a']
      ][k.v3];
      if (k.v2) longHair(p, k.hair);
      shoulders(p, c, 16, 28);
      p.rect(17, 29, 6, 11, '#efe6d2');
      p.rect(15, 29, 2, 11, '#e8b53e');
      p.rect(23, 29, 2, 11, '#c08a22');
      p.rect(4, 31, 7, 2, '#e8b53e');
      p.rect(29, 31, 7, 2, '#c08a22');
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, { noMouth: !k.v2 });
      p.rect(22, 16, 5, 5, '#17100e');
      p.line(12, 14, 22, 17, '#17100e');
      p.line(26, 16, 28, 14, '#17100e');
      if (k.v2) {
        p.set(29, 22, '#ffd45e');
        p.set(29, 23, '#ffd45e');
      } else {
        beard(p, k.hair, 10, 8.5);
        smileOver(p, mood, 23);
      }
      const b = ['#161a26', '#2b3246', '#4b5570'];
      p.part(
        (x, y) => {
          const u = Math.abs(x - 19.5) / 15.5;
          if (u > 1) return false;
          const lowEdge = 13 - u * 1.5,
            top = 3 + Math.pow(Math.abs(u - 0.45), 1.5) * 9 - (u < 0.2 ? (0.2 - u) * 12 : 0);
          return y <= lowEdge && y >= top;
        },
        (x, y) => (x < 14 ? b[2] : x > 26 ? b[0] : b[1]),
        null
      );
      for (let x = 5; x <= 34; x++) {
        const u = Math.abs(x - 19.5) / 15.5;
        p.set(x, Math.round(13 - u * 1.5), '#e8b53e');
      }
      p.ellipse(19.5, 8, 2, 1.8, '#f4efe2');
      p.rect(19, 10, 2, 1, '#f4efe2');
      p.dots(
        [
          [19, 8],
          [21, 8]
        ],
        b[0]
      );
      p.ellipse(35, 24, 3, 4.4, (u, v) => (u < -0.2 ? '#4fc36a' : '#2b9550'));
      p.ellipse(34.5, 19.5, 2.6, 2.6, '#e0452f');
      p.set(33, 19, '#ffffff');
      p.rect(31, 20, 2, 2, '#f2c33c');
      p.rect(34, 28, 2, 4, '#3a6fd0'); // parrot
    },
    farmer(p, k, mood, shut) {
      const c = [
        ['#7a2a1c', '#b5452e', '#dd7350'],
        ['#2f5a78', '#4b86ac', '#7ab2d2'],
        ['#6a5a1c', '#9c8730', '#c9b254']
      ][k.v3];
      if (k.v2) longHair(p, k.hair);
      shoulders(p, c, 15);
      for (let y = 31; y < 40; y += 3) for (let x = 5; x < 35; x++) if (p.get(x, y)) p.set(x, y, c[2]);
      p.rect(11, 30, 4, 10, '#2f4a74');
      p.rect(25, 30, 4, 10, '#243a5e');
      p.rect(12, 35, 16, 5, '#3a5a8c');
      p.rect(12, 34, 2, 2, '#f0c04a');
      p.rect(26, 34, 2, 2, '#f0c04a');
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, {});
      p.dots(
        [
          [14, 19],
          [16, 21],
          [24, 21],
          [26, 19],
          [25, 20]
        ],
        k.skin[4]
      );
      if (k.v2) fringe(p, k.hair);
      else shortHair(p, k.hair);
      const s = ['#8a6418', '#cc9a34', '#f2cd6e'];
      p.ellipse(19.5, 11, 18, 3, (u, v) => (v < -0.2 ? s[2] : u > 0.3 ? s[0] : s[1]));
      p.ellipse(19.5, 7, 8.5, 5.4, (u, v) => (u + v < -0.4 ? s[2] : u > 0.4 ? s[0] : s[1]));
      p.rect(11, 9, 17, 2, '#a83a2a');
      for (let x = 4; x < 36; x += 4) p.set(x, 12, s[0]);
      if (mood !== 'awe') {
        p.line(23, 23, 31, 20, '#d8b04a');
        p.dots(
          [
            [31, 19],
            [32, 19],
            [32, 18],
            [33, 18],
            [33, 20],
            [32, 21]
          ],
          '#f2cd6e'
        );
      }
    },
    north(p, k, mood, shut) {
      const c = [
          ['#3a4a5c', '#5d7389', '#8ba2b8'],
          ['#5c3a2a', '#86583f', '#b2805f'],
          ['#3f4a34', '#647352', '#8f9f78']
        ][k.v3],
        fur = ['#8a7a66', '#c4b49c', '#efe4d0'];
      shoulders(p, c, 17, 29);
      for (let i = 0; i < 26; i++)
        p.ellipse(5 + i * 1.18, 30 + Math.abs(i - 12.5) * 0.16 + (i % 2), 2.2, 2.6, (u, v) =>
          v < -0.2 ? fur[2] : u > 0.3 ? fur[0] : fur[1]
        );
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, { noMouth: !k.v2 });
      if (!k.v2) {
        beard(p, k.hair, 12, 8.5);
        smileOver(p, mood, 23);
      }
      for (const [x, col] of [
        [9, 1],
        [28, 0]
      ])
        for (let y = 16; y < 36; y++) {
          const f = y % 4;
          p.rect(x + (f === 0 ? 1 : 0), y, f === 0 ? 2 : 4, 1, f === 1 ? k.hair[2] : k.hair[col]);
          if (y > 33) p.rect(x, y, 4, 1, '#c83a30');
        }
      p.rect(13, 12, 14, 2, k.hair[1]);
      p.ellipse(19.5, 7.5, 10, 5.5, (u, v) => (u + v < -0.5 ? c[2] : u > 0.4 ? c[0] : c[1]));
      for (let i = 0; i < 12; i++)
        p.ellipse(8.5 + i * 2, 11 + (i % 2) * 0.6, 2.2, 2.2, (u, v) =>
          v < -0.2 ? fur[2] : u > 0.3 ? fur[0] : fur[1]
        );
      p.set(27, 20, '#5a86c8');
      p.line(24, 21, 26, 22, '#5a86c8');
    },
    baker(p, k, mood, shut) {
      const c = [
        ['#6a3a5a', '#965a82', '#c288ac'],
        ['#3a5a6a', '#58869a', '#86b4c6'],
        ['#7a4a1c', '#aa702e', '#d69c52']
      ][k.v3];
      if (k.v2) longHair(p, k.hair);
      shoulders(p, c, 15);
      p.rect(12, 31, 16, 9, '#f6efe0');
      p.rect(24, 31, 4, 9, '#d8cfbc');
      p.rect(13, 28, 3, 4, '#f6efe0');
      p.rect(24, 28, 3, 4, '#d8cfbc');
      neck(p, k.skin);
      head(p, k.skin);
      face(p, k.skin, mood, shut, {});
      if (k.v2) fringe(p, k.hair);
      else {
        shortHair(p, k.hair);
        p.rect(15, 21, 4, 1, k.hair[1]);
        p.rect(21, 21, 4, 1, k.hair[1]);
        p.set(14, 20, k.hair[1]);
        p.set(25, 20, k.hair[1]);
      }
      p.dots(
        [
          [13, 22],
          [14, 23],
          [26, 18],
          [20, 20]
        ],
        '#ffffff'
      );
      const w = ['#cfc6b4', '#f2ebdc', '#ffffff'];
      for (const [x, y, r] of [
        [13, 5, 4.6],
        [19.5, 3.6, 5],
        [26, 5, 4.6]
      ])
        p.ellipse(x, y, r, r, (u, v) => (u + v < 0 ? w[2] : u > 0.45 ? w[0] : w[1]));
      p.rect(11, 7, 17, 5, w[1]);
      p.rect(11, 7, 8, 5, w[2]);
      p.rect(25, 7, 3, 5, w[0]);
      p.dots(
        [
          [15, 7],
          [15, 8],
          [20, 6],
          [20, 7],
          [24, 7],
          [24, 8]
        ],
        w[0]
      );
      p.rect(11, 11, 17, 1, w[0]);
    },
    friar(p, k, mood, shut) {
      const c = [
        ['#3c2817', '#5f4128', '#87613f'],
        ['#3a3a40', '#5b5b63', '#84848e'],
        ['#5a4a30', '#80694a', '#a98f6a']
      ][k.v3];
      shoulders(p, c, 16, 28);
      p.ellipse(19.5, 29.5, 11, 4, (u, v) => (v < 0 ? c[2] : u > 0.3 ? c[0] : c[1]));
      p.ellipse(19.5, 28.5, 7, 2.2, c[0]);
      p.rect(8, 36, 23, 2, '#e2d2a8');
      for (let x = 8; x < 31; x += 3) p.set(x, 37, '#b8a578');
      p.rect(23, 38, 2, 2, '#e2d2a8');
      p.rect(27, 38, 1, 2, '#b8a578');
      neck(p, k.skin);
      head(p, k.skin);
      p.rect(11, 20, 1, 3, k.skin[2]);
      p.rect(28, 20, 1, 3, k.skin[1]);
      face(p, k.skin, mood, shut, {});
      p.rect(12, 20, 3, 2, k.skin[4]);
      p.rect(25, 20, 3, 2, k.skin[4]);
      p.ellipse(19.5, 11, 7, 3, k.skin[3]);
      p.rect(10, 11, 3, 7, k.hair[1]);
      p.rect(27, 11, 3, 7, k.hair[0]);
      p.rect(11, 9, 3, 3, k.hair[1]);
      p.rect(26, 9, 3, 3, k.hair[0]);
      p.rect(13, 13, 14, 1, k.hair[1]);
      p.dots(
        [
          [14, 14],
          [17, 14],
          [20, 14],
          [23, 14],
          [25, 14]
        ],
        k.hair[1]
      );
      p.ellipse(33, 9, 2.4, 1.8, (u, v, x) => (x % 2 ? '#2a1c08' : '#f6c53a'));
      p.dots(
        [
          [32, 6],
          [33, 6],
          [34, 7]
        ],
        '#e8f4ff'
      ); // a bee, says hello
    },
    goblin(p, k, mood, shut) {
      const s = GREEN,
        c = [
          ['#4a2d6a', '#6f4a98', '#9a74c4'],
          ['#6a2a1c', '#9c4630', '#c97250'],
          ['#23506a', '#397a9c', '#62a8c8']
        ][k.v3];
      shoulders(p, ['#c9bfa4', '#efe6cc', '#ffffff'], 13, 30);
      p.rect(9, 32, 7, 8, c[1]);
      p.rect(24, 32, 7, 8, c[0]);
      p.rect(9, 32, 2, 8, c[2]);
      p.rect(17, 30, 6, 2, '#c83a30');
      p.rect(15, 29, 3, 4, '#e0564a');
      p.rect(22, 29, 3, 4, '#a82a24');
      neck(p, s);
      p.part(
        (x, y) => {
          const d = Math.abs(x - 19.5);
          return d >= 7 && d <= 19 && Math.abs(y - (17 - (d - 7) * 0.35)) <= 4.2 * (1 - (d - 7) / 13);
        },
        (x, y) => {
          const d = Math.abs(x - 19.5);
          return d > 9 && d < 15 && Math.abs(y - (17 - (d - 7) * 0.35)) < 1.4 ? s[4] : x < 19 ? s[3] : s[1];
        },
        s[0]
      );
      p.ellipse(19.5, 18, 10, 8.6, (u, v) => (u > 0.62 || v > 0.72 ? s[1] : u + v < -0.75 ? s[3] : s[2]));
      face(p, s, mood, shut, { noMouth: true, brow: s[0] });
      if (!shut && mood === 'calm')
        for (const x of [15, 23]) {
          p.rect(x - 1, 16, 4, 4, '#ffe98a');
          p.rect(x, 17, 2, 3, EYE);
          p.set(x, 17, '#ffffff');
        }
      p.ellipse(19.5, 20.5, 2.2, 1.6, s[1]);
      p.set(19, 20, s[3]);
      if (mood === 'awe') p.rect(17, 23, 6, 3, '#2c1410');
      else {
        p.rect(14, 23, 12, 1, s[0]);
        p.set(13, 22, s[0]);
        p.set(26, 22, s[0]);
        p.dots(
          [
            [15, 24],
            [18, 24],
            [21, 24],
            [24, 24]
          ],
          '#fff8e6'
        );
        if (mood === 'happy') p.rect(15, 24, 10, 1, '#fff8e6');
      }
      p.dots(
        [
          [17, 9],
          [19, 8],
          [20, 8],
          [22, 9],
          [18, 9],
          [21, 9]
        ],
        s[0]
      );
      p.rect(31, 24, 1, 12, '#b9c4cc');
      p.ellipse(31, 22, 1.8, 2.6, (u) => (u < 0 ? '#f2f8fb' : '#97a5b0')); // today's spoon
    },
    princess(p, k, mood, shut) {
      const c = [
        ['#3f4a5a', '#5f6f84', '#8797ad'],
        ['#54402e', '#7c6046', '#a6876a'],
        ['#3b4c42', '#5a7364', '#85a08f']
      ][k.v3];
      const h = [
        ['#a8701e', '#e0a83e', '#ffdc84'],
        ['#8a3a14', '#c9622a', '#f09a56'],
        ['#6a2f1e', '#9c4c34', '#cc7a5a']
      ][k.v3];
      longHair(p, h);
      shoulders(p, ['#a83a78', '#dc5fa0', '#ff9acb'], 13, 29); // that isn't a normal traveller's dress
      p.part(
        (x, y) => y >= 27 && Math.abs(x - 19.5) >= 8 + (y - 27) * 0.1 && Math.abs(x - 19.5) <= 17,
        (x) => (x < 7 ? c[2] : x > 30 ? c[0] : c[1]),
        null
      );
      neck(p, k.skin);
      p.rect(16, 28, 8, 1, '#fff0b4');
      p.rect(19, 29, 2, 2, '#57b8ff');
      p.set(19, 29, '#e4f7ff');
      head(p, k.skin);
      face(p, k.skin, mood, shut, { noMouth: true, brow: h[0] });
      if (!shut)
        p.dots(
          [
            [14, 16],
            [13, 15],
            [25, 16],
            [26, 15]
          ],
          EYE
        );
      if (mood === 'awe') p.rect(18, 24, 4, 2, '#8a2a34');
      else {
        p.rect(18, 24, 4, 1, '#d8506a');
        if (mood === 'happy')
          p.dots(
            [
              [17, 23],
              [22, 23]
            ],
            '#d8506a'
          );
      }
      const m = '#1c1412'; // a completely real moustache
      p.rect(15, 22, 4, 1, m);
      p.rect(21, 22, 4, 1, m);
      p.dots(
        [
          [18, 21],
          [21, 21],
          [14, 21],
          [13, 20],
          [25, 21],
          [26, 20],
          [16, 23],
          [23, 23]
        ],
        m
      );
      hood(p, c);
      p.rect(13, 11, 14, 2, h[1]);
      p.rect(14, 11, 6, 1, h[2]);
      p.rect(12, 13, 2, 7, h[1]);
      p.rect(26, 13, 2, 7, h[0]);
      p.dots(
        [
          [14, 13],
          [15, 13],
          [24, 13],
          [25, 13]
        ],
        h[1]
      );
      for (const [x, w] of [
        [9, 0],
        [27, 1]
      ])
        for (let y = 23; y < 38; y++) {
          const b = Math.round(Math.sin(y / 2.4 + w * 2));
          p.rect(x + b, y, 4, 1, w ? h[0] : h[1]);
          p.set(x + b + 1, y, w ? h[1] : h[2]);
        } // long curls
      p.rect(14, 5, 12, 2, '#f0c04a');
      p.rect(14, 5, 5, 1, '#fff0a8');
      for (const x of [14, 19, 25]) p.rect(x, 2, x === 19 ? 2 : 1, 3, '#f0c04a');
      p.set(19, 2, '#ff6a8a');
      p.set(20, 2, '#ff6a8a'); // oh, bother
    },
    hooded(p, k, mood, shut) {
      const c = ['#0f1f22', '#1c3a3e', '#33605f'];
      shoulders(p, c, 18, 27);
      p.ellipse(19.5, 20, 8.6, 10, '#0a0c0e');
      if (!shut) {
        const w = mood === 'awe' ? 3 : 2;
        p.rect(15, 18, 2, w, '#ffc45a');
        p.rect(23, 18, 2, w, '#ffc45a');
        p.set(15, 18, '#fff3c4');
        p.set(23, 18, '#fff3c4');
      } else {
        p.rect(15, 19, 2, 1, '#9a6a2a');
        p.rect(23, 19, 2, 1, '#9a6a2a');
      }
      hood(p, c, true);
      p.ellipse(19.5, 33, 3, 3, '#8a5a1a');
      p.ellipse(19.5, 33, 2, 2, '#ff9a3c');
      p.set(19, 32, '#ffe9b0');
      p.line(6, 33, 12, 39, c[2]);
      p.line(33, 33, 28, 39, c[0]);
    },
    oldsmith(p, k, mood, shut) {
      const s = SKIN[2],
        h = GREY[1],
        c = ['#0f1f22', '#1c3a3e', '#33605f'];
      p.ellipse(19.5, 28, 15, 6, (u, v) => (v < -0.3 ? c[2] : c[1]));
      shoulders(p, c, 18, 28);
      p.rect(12, 31, 16, 9, '#7a4a28');
      p.rect(12, 31, 4, 9, '#9c6538');
      p.rect(14, 28, 2, 4, '#7a4a28');
      p.rect(24, 28, 2, 4, '#5a3218');
      p.rect(17, 35, 6, 1, '#4a2816');
      neck(p, s);
      head(p, s);
      face(p, s, mood, shut, { brow: h[1], noMouth: true });
      p.rect(14, 14, 4, 2, h[2]);
      p.rect(22, 14, 4, 2, h[1]);
      p.dots(
        [
          [13, 17],
          [13, 19],
          [26, 17],
          [26, 19]
        ],
        s[1]
      );
      beard(p, h, 12, 8.8);
      smileOver(p, mood, 23);
      p.ellipse(19.5, 10.5, 8, 3, s[3]);
      p.rect(10, 11, 3, 8, h[1]);
      p.rect(27, 11, 3, 8, h[0]);
      p.rect(11, 9, 3, 3, h[2]);
      p.rect(26, 9, 3, 3, h[1]);
      p.dots(
        [
          [24, 20],
          [25, 20],
          [25, 21],
          [26, 21],
          [24, 21],
          [15, 11],
          [16, 11],
          [16, 12],
          [17, 12]
        ],
        '#6b5144'
      ); // soot no bath will shift
    }
  };
  /* ---------- finding and caching a face ---------- */
  function lookOf(hero, seed) {
    const r = seeded(seed * 7 + 13);
    const skin = SKIN[Math.floor(r() * SKIN.length)];
    let hair = HAIR[Math.floor(r() * HAIR.length)];
    if (hero === 'dwarf' && hair === HAIR[1]) hair = HAIR[2]; // so the beard shows up in firelight
    if ((hero === 'dwarf' || hero === 'captain' || hero === 'friar') && r() < 0.25) hair = GREY[0];
    return { skin, hair, v2: r() < 0.5 ? 0 : 1, v3: Math.floor(r() * 3) };
  }
  const cache = new Map();
  function portrait(hero, seed, mood, shut) {
    const key =
      hero +
      '|' +
      (hero === 'hooded' || hero === 'oldsmith' ? 0 : seed) +
      '|' +
      (mood || 'calm') +
      '|' +
      (shut ? 1 : 0);
    let c = cache.get(key);
    if (!c) {
      const p = new Pix(SIZE, SIZE);
      PAINT[hero](p, lookOf(hero, seed), mood || 'calm', !!shut);
      p.outline('#120c0a');
      if (cache.size > 240) cache.delete(cache.keys().next().value);
      cache.set(key, (c = p.canvas()));
    }
    return c;
  }
  return { portrait };
})();
