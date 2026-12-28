/* ==========================================================================
   Anvil & Ember: the shell around the game.
   Screens and buttons, saving, settings, pop-ups, installing and updating.
   The game itself (what happens on each screen) lives in game.js.
   ========================================================================== */
'use strict';

AE.app = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const fmt = (n) => Math.round(n).toLocaleString('en-GB');
  const ico = (name, cls) => '<i class="ico i-' + name + (cls ? ' ' + cls : '') + '"></i>';
  const kb = (n) => '<i class="kb"></i>' + fmt(n) + ' Kb';

  /* ---------- storage: always wrapped, always this game's own keys -------- */
  const SAVE_KEY = 'anvil-ember-save',
    SETTINGS_KEY = 'anvil-ember-settings',
    DAMAGED_KEY = 'anvil-ember-save-damaged';
  const store = {
    ok: true,
    read(key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        store.ok = false;
        return null;
      }
    },
    write(key, text) {
      try {
        localStorage.setItem(key, text);
        return true;
      } catch (e) {
        store.ok = false;
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        store.ok = false;
      }
    }
  };
  // Returns { state, damaged }. A save that can't be read is set aside, never fatal.
  function loadSave() {
    const text = store.read(SAVE_KEY);
    if (text == null) return { state: null, damaged: false };
    try {
      const raw = JSON.parse(text);
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a save');
      return { state: AE.rules.cleanSave(raw), damaged: false };
    } catch (e) {
      store.write(DAMAGED_KEY, text);
      store.remove(SAVE_KEY);
      return { state: null, damaged: true };
    }
  }
  const writeSave = (state) => store.write(SAVE_KEY, JSON.stringify(state));

  /* ---------- settings ---------- */
  const settings = { music: 60, sfx: 80, steady: false, calm: false, large: false };
  function loadSettings() {
    try {
      settings.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      /* older browsers */
    }
    try {
      const raw = JSON.parse(store.read(SETTINGS_KEY) || '{}') || {};
      for (const k of ['music', 'sfx'])
        if (typeof raw[k] === 'number' && isFinite(raw[k]))
          settings[k] = AE.rules.clamp(Math.round(raw[k]), 0, 100);
      for (const k of ['steady', 'calm', 'large']) if (typeof raw[k] === 'boolean') settings[k] = raw[k];
    } catch (e) {
      /* unreadable settings fall back to the defaults above */
    }
  }
  function applySettings(keep) {
    const root = document.documentElement;
    root.classList.toggle('large', settings.large);
    root.classList.toggle('calm', settings.calm);
    AE.scene.setCalm(settings.calm);
    AE.audio.setVolumes({ music: settings.music / 100, sfx: settings.sfx / 100 });
    for (const k of ['music', 'sfx']) {
      const el = $('set-' + k);
      el.value = settings[k];
      el.style.setProperty('--fill', settings[k] + '%');
      $('out-' + k).textContent = settings[k] ? settings[k] + '%' : 'Off';
    }
    document.querySelectorAll('.switch').forEach((b) => {
      const on = settings[b.dataset.key];
      b.setAttribute('aria-checked', on);
      b.querySelector('b').textContent = on ? 'On' : 'Off';
    });
    if (keep) store.write(SETTINGS_KEY, JSON.stringify(settings));
  }

  /* ---------- screens ---------- */
  const screens = {}; // name -> { enter, update, layout, back, escape }, filled in by game.js
  const trail = []; // where Back goes
  let current = 'splash',
    frozen = false,
    tasks = [],
    epoch = 0;
  const OVER = ['pause']; // drawn on top of the frozen forge
  const over = () => current !== 'stage' && (OVER.includes(current) || trail.includes('pause'));

  function show(name) {
    const wasOver = over();
    current = name;
    $('toast').hidden = true;
    // Waiting steps survive a pause; any other change of screen drops them.
    if (!over() && !(wasOver && name === 'stage')) {
      tasks = [];
      epoch++;
    }
    document.querySelectorAll('.screen').forEach((s) => {
      const mine = s.id === 's-' + name,
        under = s.id === 's-stage' && over();
      s.hidden = !(mine || under);
      s.inert = under;
      s.style.zIndex = mine && over() ? 3 : '';
    });
    const now = screens[name];
    if (now && now.enter) now.enter();
    const body = $('s-' + name).querySelector('.body, .options');
    if (body) body.scrollTop = 0;
    layout();
    drawFaces(true);
    const own = $('s-' + name),
      first = own.querySelector('.primary:not([disabled]):not([hidden])') || own.querySelector('.nav');
    if (first) first.focus({ preventScroll: true });
    updateBanner();
  }
  function go(name) {
    trail.push(current);
    show(name);
  }
  function back() {
    const own = screens[current] && screens[current].back;
    if (own) return own();
    show(trail.pop() || 'menu');
  }
  const clearTrail = () => {
    trail.length = 0;
  };

  // Tells the scene which part of the screen is clear glass.
  function layout() {
    const app = $('app').getBoundingClientRect();
    AE.scene.resize(app.width, app.height);
    const host = over() ? $('s-stage') : $('s-' + current),
      clear = host && host.querySelector('.clear');
    if (clear) {
      const r = clear.getBoundingClientRect();
      if (r.height > 0)
        AE.scene.setRect({
          x: 0,
          y: r.top - app.top,
          w: app.width - (AE.scene.view === 'quench' ? 96 : 0),
          h: r.height
        });
    }
    if (screens[current] && screens[current].layout) screens[current].layout();
  }

  /* ---------- time: everything runs on this clock, so pausing stops it all -- */
  const after = (seconds, fn) => tasks.push({ left: seconds, fn });
  let last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
    last = ms;
    if (!frozen) {
      const due = tasks.filter((k) => (k.left -= dt) <= 0);
      tasks = tasks.filter((k) => k.left > 0);
      const now = epoch;
      for (const k of due) {
        if (epoch !== now) break;
        k.fn();
      }
      if (screens[current] && screens[current].update) screens[current].update(dt);
      AE.scene.update(dt);
    }
    AE.scene.draw();
    faceClock += dt;
    if (faceClock > 0.09) {
      faceClock = 0;
      drawFaces(false);
    }
    AE.audio.tick(AE.scene.view);
  }

  /* ---------- small canvases inside the page ---------- */
  let faceClock = 0,
    faceTime = 0;
  function drawFaces(all) {
    faceTime += 0.09;
    document.querySelectorAll('.screen:not([hidden]) canvas.face:not([hidden])').forEach((c) => {
      const d = c.dataset;
      if (!d.hero) return;
      const seed = Number(d.seed) || 1,
        mood = d.mood || 'calm';
      const blink = (faceTime + (seed % 37) / 7) % (2.6 + (seed % 5) * 0.4) < 0.14;
      const bob = settings.calm
        ? 0
        : d.cheer
          ? Math.sin(faceTime * 9 + seed) > 0
            ? 2
            : 0
          : Math.sin(faceTime * 2.1 + seed) > 0.2
            ? 1
            : 0;
      const key = d.hero + seed + mood + blink + bob;
      if (!all && c._key === key) return;
      c._key = key;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 40, 40);
      g.drawImage(AE.heroes.portrait(d.hero, seed, mood, blink), 0, 1 - bob);
    });
  }
  const face = (hero, seed, mood, cls, extra) =>
    '<canvas class="face ' +
    (cls || '') +
    '" width="40" height="40" data-hero="' +
    hero +
    '" data-seed="' +
    seed +
    '" data-mood="' +
    (mood || 'calm') +
    '"' +
    (extra || '') +
    ' aria-hidden="true"></canvas>';

  // Draws a weapon into a page canvas. lying = turned on its side.
  function paintWeapon(target, w, opt) {
    opt = opt || {};
    const src = opt.small ? AE.weapons.thumb(w) : AE.weapons.full(w),
      b = src.box; // cropped to what's painted
    const lying = opt.lying && w.type !== 'shield';
    target.width = lying ? b.h : b.w;
    target.height = lying ? b.w : b.h;
    const g = target.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (lying) {
      g.translate(b.h, 0);
      g.rotate(Math.PI / 2);
    }
    g.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    const k = Math.min(opt.scale || 2, (opt.maxH || 1e4) / target.height, (opt.maxW || 1e4) / target.width);
    target.style.width = Math.round(target.width * k) + 'px';
    target.style.height = Math.round(target.height * k) + 'px';
  }
  const RAMPS = {
    0: ['#cbbcab', '#a08f7f', '#7d6b5d'],
    1: ['#fff4dc', '#dfbc80', '#956b37'],
    2: ['#dcfff6', '#5fd6c6', '#1f8a80'],
    3: ['#fff9d6', '#ffd24a', '#c18014'],
    4: ['#ffffff', '#ffe07a', '#ff9a3c', '#e0452f'],
    steel: ['#f8fdff', '#c2d1dc', '#8ea1b1', '#5c6f80'],
    ember: ['#fff3b0', '#ffc93f', '#ff8a2b', '#d9401c'],
    cream: ['#ffffff', '#fbeed3', '#d9c08f']
  };
  // Pixel lettering on a page canvas, as big as fits.
  function lettering(target, text, size, ramp) {
    const wide = $('app').clientWidth - 24;
    let p = AE.pix.lettering(text, size, RAMPS[ramp], '#160d08');
    while (size > 1 && p.w * 2 > wide) {
      size--;
      p = AE.pix.lettering(text, size, RAMPS[ramp], '#160d08');
    }
    const c = p.canvas();
    target.width = c.width;
    target.height = c.height;
    target.getContext('2d').drawImage(c, 0, 0);
    const k = Math.min(2, wide / c.width);
    target.style.width = c.width * k + 'px';
    target.style.height = c.height * k + 'px';
    target.setAttribute('role', 'img');
    target.setAttribute('aria-label', text);
  }

  /* ---------- messages and pop-ups ---------- */
  let toastTimer = 0;
  function toast(text, icon) {
    const t = $('toast');
    t.hidden = true;
    void t.offsetWidth; // restart its little entrance
    t.innerHTML = (icon ? ico(icon) : '') + '<span>' + esc(text) + '</span>';
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      () => {
        t.hidden = true;
      },
      2200 + text.length * 38
    );
  }
  let popupDone = null,
    popupFrom = null;
  // popup({ title, text, input, yes, no, warn }, answer => ...)  answer is false, true or the typed text
  function popup(o, done) {
    popupDone = done;
    popupFrom = document.activeElement;
    $('popup-title').textContent = o.title;
    $('popup-text').textContent = o.text || '';
    $('popup-text').hidden = !o.text;
    const input = $('popup-input');
    input.hidden = o.input == null;
    input.value = o.input || '';
    input.setAttribute('aria-label', o.title);
    $('popup-buttons').innerHTML =
      '<button data-act="popup-no">' +
      esc(o.no || 'Cancel') +
      '</button><button class="' +
      (o.warn ? 'warn' : 'go') +
      '" data-act="popup-yes">' +
      esc(o.yes || 'OK') +
      '</button>';
    $('popup').hidden = false;
    if (o.input != null) {
      input.focus();
      input.select();
    } else $('popup-buttons').firstChild.focus();
  }
  function closePopup(answer) {
    if ($('popup').hidden) return;
    const input = $('popup-input'),
      text = input.value,
      done = popupDone;
    $('popup').hidden = true;
    popupDone = null;
    input.blur();
    if (popupFrom && popupFrom.focus) popupFrom.focus({ preventScroll: true });
    if (done) done(answer && !input.hidden ? text : answer);
  }

  /* ---------- buttons ---------- */
  const actions = {}; // name -> function(button), filled in here and by game.js
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    AE.audio.play(act === 'back' || act === 'resume' || act === 'popup-no' ? 'back' : 'tap');
    if (actions[act]) actions[act](b, e);
  });
  Object.assign(actions, {
    back,
    settings: () => go('settings'),
    more: () => go('more'),
    howto: () => go('howto'),
    news: () => go('news'),
    credits: () => go('credits'),
    toggle(b) {
      const k = b.dataset.key;
      settings[k] = !settings[k];
      applySettings(true);
      layout();
    },
    'popup-yes': () => closePopup(true),
    'popup-no': () => closePopup(false),
    install,
    update: getLatest,
    latest: getLatest,
    later: () => {
      bannerOff = true;
      updateBanner();
    }
  });
  // Focus rings are for keyboards; a tap never leaves one behind.
  document.addEventListener('keydown', () => document.documentElement.classList.add('keys'), true);
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
  document.addEventListener('keydown', (e) => {
    if (!$('popup').hidden) {
      if (e.key === 'Escape') closePopup(false);
      if (e.key === 'Enter' && document.activeElement === $('popup-input')) {
        e.preventDefault();
        closePopup(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      if (screens[current] && screens[current].escape) screens[current].escape();
      else if ($('s-' + current).querySelector('[data-act=back]')) back();
    }
  });
  // Sound may only begin after a real tap or key press.
  for (const ev of ['pointerdown', 'keydown'])
    document.addEventListener(ev, () => AE.audio.start(), { passive: true });
  for (const k of ['music', 'sfx']) {
    const el = $('set-' + k);
    el.addEventListener('input', () => {
      settings[k] = Number(el.value);
      applySettings(true);
    });
    el.addEventListener('change', () => {
      if (k === 'sfx') AE.audio.play('clang', 2, 0.7);
    });
  }

  // The phone's own Back button or swipe steps back a screen instead of closing the game.
  let guard = false;
  const setGuard = () => {
    if (guard) return;
    try {
      history.pushState({ forge: 1 }, '');
      guard = true;
    } catch (e) {
      /* not allowed here, no matter */
    }
  };
  addEventListener('popstate', () => {
    guard = false;
    if (!$('popup').hidden) {
      closePopup(false);
      setGuard();
      return;
    }
    if (current === 'menu' || current === 'splash') {
      if (current === 'menu') toast('Go back once more to leave the forge.');
      return;
    }
    if (screens[current] && screens[current].escape) screens[current].escape();
    else if ($('s-' + current).querySelector('[data-act=back]')) back();
    setGuard();
  });
  document.addEventListener('pointerdown', setGuard, { passive: true });

  /* ---------- install ---------- */
  let installEvent = null;
  const standalone = () => {
    try {
      return (
        matchMedia('(display-mode: standalone)').matches ||
        matchMedia('(display-mode: fullscreen)').matches ||
        navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  };
  const isIos = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let framed = false;
  try {
    framed = window.top !== window.self;
  } catch (e) {
    framed = true;
  }
  function updateInstall() {
    $('install').hidden = standalone() || framed || !(installEvent || isIos());
    if ($('install').hidden) $('ios-tip').hidden = true;
  }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    updateInstall();
    layout();
  });
  addEventListener('appinstalled', () => {
    installEvent = null;
    updateInstall();
    layout();
    toast('Installed. The forge is on your home screen.', 'tick');
  });
  async function install() {
    if (!installEvent) {
      $('ios-tip').hidden = !$('ios-tip').hidden;
      layout();
      return;
    }
    const e = installEvent;
    installEvent = null;
    try {
      e.prompt();
      await e.userChoice;
    } catch (err) {
      /* they changed their mind */
    }
    updateInstall();
    layout();
  }

  /* ---------- versions and updates ---------- */
  let newer = '',
    bannerOff = false,
    busy = false;
  const newerThan = (a, b) => {
    const x = String(a).split('.').map(Number),
      y = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      const d = (x[i] || 0) - (y[i] || 0);
      if (d) return d > 0;
    }
    return false;
  };
  async function onlineVersion() {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('no version file');
    const v = (await r.json()).version;
    if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error('bad version file');
    return v;
  }
  function updateBanner() {
    const showIt = current === 'menu' && !!newer && !bannerOff;
    $('banner').hidden = !showIt;
    $('app').classList.toggle('has-banner', showIt);
    if (newer) $('banner').querySelector('p').textContent = 'A new version is available';
  }
  async function checkVersion() {
    if (navigator.onLine === false) return;
    try {
      const v = await onlineVersion();
      if (newerThan(v, AE.VERSION)) {
        newer = v;
        updateBanner();
      }
    } catch (e) {
      /* offline or not hosted: carry on */
    }
  }
  const HOME = () => new URL('./', location.href).href;
  // Other Kralnu Games may live on the same website, so only this game's files are ever cleared.
  async function getLatest() {
    if (busy) return;
    busy = true;
    toast('Fetching the latest version...', 'refresh');
    AE.game.save();
    let v;
    try {
      v = await onlineVersion();
    } catch (e) {
      busy = false;
      toast(
        "Can't reach the workshop just now, so I've left everything as it is. Try again when you're online."
      );
      return;
    }
    try {
      if (window.caches)
        for (const k of await caches.keys()) if (k.startsWith('anvil-ember-')) await caches.delete(k);
      if (navigator.serviceWorker)
        for (const r of await navigator.serviceWorker.getRegistrations())
          if (r.scope === HOME()) await r.unregister();
      const files = ['index.html', 'style.css', 'manifest.json'].concat(
        [...document.scripts].filter((s) => s.src).map((s) => s.getAttribute('src'))
      );
      await Promise.all(files.map((f) => fetch(f, { cache: 'reload' }).catch(() => {})));
    } catch (e) {
      /* the reload below still helps */
    }
    if (framed) location.reload();
    else location.replace(HOME() + '?v=' + v + '-' + Date.now());
  }
  function registerWorker() {
    if (!('serviceWorker' in navigator) || framed || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js?v=' + AE.VERSION).catch(() => {
      /* the game still plays, just not offline */
    });
  }

  /* ---------- start-up ---------- */
  function boot() {
    try {
      localStorage.setItem('anvil-ember-test', '1');
      localStorage.removeItem('anvil-ember-test');
    } catch (e) {
      store.ok = false;
    }
    if (/[?&]v=/.test(location.search)) {
      try {
        history.replaceState(null, '', HOME());
      } catch (e) {
        /* cosmetic only */
      }
    }
    AE.icons.install();
    AE.scene.init($('scene'));
    loadSettings();
    applySettings(false);
    $('version').textContent = 'v' + AE.VERSION;
    $('review').href =
      'mailto:' +
      AE.LINKS.email +
      '?subject=' +
      encodeURIComponent('Anvil & Ember review (v' + AE.VERSION + ')');
    $('support').href = AE.LINKS.support;
    $('support-text').textContent = AE.LINKS.supportText;
    lettering($('splash-mark'), 'Kralnu Games', 1, 'cream');
    AE.game.start();
    layout();
    AE.scene.snapCamera();
    updateInstall();
    addEventListener('resize', layout);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        AE.game.save();
        AE.game.asleep();
        AE.audio.sleep();
      } else {
        last = performance.now();
        AE.audio.wake();
      }
    });
    for (const ev of ['beforeunload', 'pagehide']) addEventListener(ev, () => AE.game.save());
    try {
      screen.orientation &&
        matchMedia('(orientation: landscape) and (max-height: 440px) and (pointer: coarse)').addEventListener(
          'change',
          (e) => {
            if (e.matches) AE.game.asleep();
          }
        );
    } catch (e) {
      /* fine without */
    }
    requestAnimationFrame((n) => {
      last = n;
      frame(n);
    });
    registerWorker();
    checkVersion();
  }

  return {
    $,
    esc,
    fmt,
    ico,
    kb,
    store,
    settings,
    screens,
    actions,
    show,
    go,
    back,
    clearTrail,
    layout,
    after,
    face,
    paintWeapon,
    lettering,
    toast,
    popup,
    boot,
    loadSave,
    writeSave,
    SAVE_KEY,
    newerThan,
    updateBanner,
    drawFaces,
    get current() {
      return current;
    },
    get frozen() {
      return frozen;
    },
    set frozen(v) {
      frozen = !!v;
    }
  };
})();
