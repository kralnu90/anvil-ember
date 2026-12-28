/* ==========================================================================
   Anvil & Ember: the game.
   What happens on each screen, from the first knock at the door to the final
   dawn. Decisions and sums come from rules.js; words come from data.js.
   ========================================================================== */
'use strict';

AE.game = (function () {
  const R = AE.rules,
    B = AE.BALANCE,
    S = AE.scene,
    A = AE.audio,
    app = AE.app;
  const { $, esc, fmt, ico, kb, screens, actions, after, face } = app;

  let state = null; // everything that gets saved (see rules.newSave)
  let draft = null; // the design being chosen, before the forge is lit
  let stage = null; // the forging step in progress
  const st = {}; // that step's moving parts: { run, pos, dir, ... }
  let reveal = null; // where we are in the ceremony
  let page = 0,
    looking = 0; // gallery page and the weapon being looked at

  const save = () => {
    if (state && state.intro) app.writeSave(state);
  };
  const rank = () => R.rankOf(state.rep);
  const lookOf = (w) => ({
    type: w.type,
    material: w.material,
    gem: w.gem,
    grip: w.grip,
    grade: w.grade,
    seed: w.seed
  });
  const heroOf = (w) =>
    w.trial
      ? { hero: 'oldsmith', name: AE.TRIAL.unmasked }
      : { hero: w.hero, name: R.heroName({ hero: w.hero, name: w.heroName }) };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  /* ---------- shared bits of page ---------- */
  function paintPurse() {
    document.querySelectorAll('.purse').forEach((p) => {
      p.innerHTML = kb(state.kb);
    });
  }
  function rankProgress(rep) {
    const r = R.rankOf(rep),
      here = AE.RANKS[r - 1].rep,
      next = AE.RANKS[r] && AE.RANKS[r].rep;
    return next
      ? { r, next, share: (rep - here) / (next - here), text: fmt(rep) + ' of ' + fmt(next) + ' rep' }
      : { r, next: 0, share: 1, text: fmt(rep) + ' rep' };
  }
  const kbPlus = (n) => '<i class="kb"></i>+' + fmt(n) + ' Kb';
  const meter = (share) => '<div class="meter"><i style="width:' + Math.round(share * 100) + '%"></i></div>';
  const STATS = [
    ['power', 'Power'],
    ['edge', 'Edge'],
    ['heart', 'Heart']
  ];
  const statRow = (values, max, numbers) =>
    STATS.map(
      ([i, name], k) =>
        '<div class="stat"><p>' +
        ico(i) +
        name +
        (numbers ? '<span>' + values[k] + '</span>' : '') +
        '</p>' +
        meter(Math.min(1, values[k] / max)) +
        '</div>'
    ).join('');
  const traitChip = (key, cls) =>
    '<span class="chip ' +
    (cls || '') +
    '">' +
    ico(cls === 'yes' ? 'tick' : key) +
    AE.TRAITS[key].label +
    '</span>';
  const typeChip = (key) => '<span class="chip">' + ico(key) + AE.TYPES[key].name + '</span>';
  const iconFor = (u) => (({ material: 'm-', gem: 'g-', grip: 'h-' })[u.kind] || '') + u.key;

  // Dresses the forge to match the save: upgrades, the time of day, the display shelf.
  function dressForge() {
    const s = state || { done: 3, upgrades: {}, display: [], gallery: [], rep: 0 };
    S.setRoom({
      day: s.done % 4,
      upgrades: Object.assign({}, s.upgrades),
      golden: R.rankOf(s.rep) >= AE.RANKS.length,
      display: s.display
        .map((id) => s.gallery.find((w) => w.id === id))
        .filter(Boolean)
        .map((w) => Object.assign({ id: w.id }, lookOf(w)))
    });
  }
  const forgeView = (dim) => {
    dressForge();
    S.setView('forge', { dim: dim || 0 });
  };
  const usualSong = () => A.setSong('hearth', !!state && rank() >= AE.RANKS.length);

  /* ---------- menu and its panels ---------- */
  screens.menu = {
    enter() {
      app.clearTrail();
      app.frozen = false;
      stage = null;
      forgeView();
      usualSong();
      $('play-label').textContent = state && state.intro ? 'Continue' : 'Play';
    },
    update: followCat
  };
  // Keeps the invisible "stroke me" button on top of Cinder.
  function followCat() {
    const b = $('s-' + app.current).querySelector('.pet'),
      box = b.parentNode.getBoundingClientRect(),
      home = $('app').getBoundingClientRect(),
      c = S.catSpot;
    const x = Math.round(c.x - (box.left - home.left) - 2) + 'px',
      y = Math.round(c.y - (box.top - home.top) - 14) + 'px';
    if (b.style.left !== x) b.style.left = x;
    if (b.style.top !== y) b.style.top = y;
  }
  actions.pet = () => {
    S.petCat();
    A.play('purr');
    app.toast(R.pick(AE.CAT.pet), 'cat');
  };
  const quietScreen = (extra) => ({
    enter() {
      if (app.current !== 'pause' && !app.frozen) forgeView(0.3);
      if (extra) extra();
    }
  });
  screens.more = quietScreen();
  screens.settings = quietScreen(() => {
    $('save-note').hidden = app.store.ok;
  });
  screens.news = quietScreen(() => {
    $('news-list').innerHTML = AE.WHATS_NEW.map(
      (n) =>
        '<article class="news"><h3>' +
        esc(n.title) +
        '</h3><p>Version ' +
        n.version +
        '</p><ul>' +
        n.points.map((x) => '<li>' + esc(x) + '</li>').join('') +
        '</ul></article>'
    ).join('');
  });
  const creditsHtml =
    '<p>' +
    AE.CREDITS +
    '</p><p class="brand">Kralnu Games</p><p><a href="' +
    AE.LINKS.site +
    '" target="_blank" rel="noopener">kralnugames.com</a><a href="mailto:' +
    AE.LINKS.email +
    '">' +
    AE.LINKS.email +
    '</a></p>';
  screens.credits = quietScreen(() => {
    $('credits-body').innerHTML = '<canvas id="credits-mark"></canvas>' + creditsHtml;
    app.lettering($('credits-mark'), 'Anvil & Ember', 2, 'ember');
  });
  screens.howto = quietScreen(() => {
    const listEl = $('howto-list');
    if (!listEl.children.length) {
      AE.HOW_TO.forEach((h) => {
        const li = document.createElement('li');
        li.append(howPicture(h.pic));
        li.insertAdjacentHTML(
          'beforeend',
          '<div><h3>' + esc(h.title) + '</h3><p>' + esc(h.text) + '</p></div>'
        );
        listEl.append(li);
      });
      $('howto-note').textContent = AE.HOW_TO_NOTE;
    }
  });
  // Little scenes for How to Play, made from the game's own art.
  function howPicture(kind) {
    const c = AE.pix.make(64, 46),
      g = c.getContext('2d'),
      icon = (n, x, y, k) => {
        const i = AE.icons.get(n).canvas();
        g.drawImage(i, x, y, i.width * (k || 1), i.height * (k || 1));
      };
    c.setAttribute('aria-hidden', 'true');
    g.imageSmoothingEnabled = false;
    const d = { type: 'sword', material: 'steel', gem: 'ruby', grip: 'leather', grade: 3, seed: 5 };
    if (kind === 'board') {
      g.drawImage(AE.heroes.portrait('dwarf', 12, 'happy'), 27, 6);
      g.drawImage(AE.heroes.portrait('squire', 7, 'calm'), -2, 6);
    }
    if (kind === 'design') {
      icon('m-copper', 2, 2);
      icon('g-ruby', 38, 2);
      icon('h-leather', 20, 20);
    }
    if (kind === 'heat') {
      const m = AE.weapons.metal(d, 0, 0.74);
      g.drawImage(m.canvas, -8, 0);
      for (const [x, w, col] of [
        [2, 15, '#1f3f5c'],
        [17, 14, '#7e3714'],
        [31, 18, '#ffc93f'],
        [49, 13, '#96261a']
      ]) {
        g.fillStyle = col;
        g.fillRect(x, 32, w, 9);
      }
      g.fillStyle = '#1a110c';
      g.fillRect(38, 28, 5, 17);
      g.fillStyle = '#fff';
      g.fillRect(39, 29, 3, 15);
    }
    if (kind === 'hammer') {
      const m = AE.weapons.metal(d, 0.6, 0.66);
      g.fillStyle = '#35414b';
      g.fillRect(0, 33, 64, 13);
      g.fillStyle = '#8fa1ad';
      g.fillRect(0, 33, 64, 2);
      g.drawImage(m.canvas, -30, 17);
      icon('star', 36, 25);
      icon('hammer', 34, 2, 1.4);
    }
    if (kind === 'quench') {
      icon('barrel', 0, 14, 2);
      icon('steam', 5, -2, 1.4);
      icon('star', 40, 4);
      icon('star', 46, 26);
    }
    if (kind === 'return') {
      g.drawImage(AE.heroes.portrait('granny', 3, 'happy'), 0, 6);
      icon('gift', 40, 24, 1.3);
      icon('heart', 44, 4);
    }
    return c;
  }
  actions.reset = () =>
    app.popup(
      {
        title: 'Reset your save?',
        text: 'Your gallery, rank and K-Buks will be gone for good. Settings stay as they are.',
        yes: 'Reset it',
        no: 'Keep it',
        warn: true
      },
      (yes) => {
        if (!yes) return;
        state = null;
        draft = null;
        reveal = null;
        app.store.remove(app.SAVE_KEY);
        app.show('menu');
        app.toast("All clear. The hammer's where you left it.", 'hammer');
      }
    );

  /* ---------- between commissions: one thing at a time, politely ---------- */
  actions.play = goForge;
  function goForge() {
    if (!state) state = R.newSave();
    app.clearTrail();
    app.frozen = false;
    usualSong();
    if (!state.intro) return showIntro();
    if (state.job) {
      state.job.stage = R.stageFor(state.job);
      return state.job.stage === 'reveal' ? openReveal() : openStage();
    }
    if (state.rankSeen < rank()) return showRankUp();
    if (R.nextVisit(state)) {
      save();
      return app.show('visit');
    }
    if (R.trialReady(state) && state.trial === 'none') return showTrial();
    R.kindBoard(state);
    app.show('board');
    const find = R.catFind(state);
    if (find) {
      S.petCat();
      after(0.5, () => {
        A.play(find.gift.kb ? 'kbuks' : 'purr');
        app.toast(
          find.text + (find.gift.kb && !/\d/.test(find.text) ? ' +' + find.gift.kb + ' Kb' : ''),
          'cat'
        );
      });
      screens.board.enter();
    }
    save();
  }

  // A page or two of story over the forge. last = the buttons on the final page.
  function story(o) {
    let i = 0;
    const draw = () => {
      const f = $('story-face');
      f.hidden = !o.hero;
      if (o.hero) {
        f.dataset.hero = o.hero;
        f.dataset.seed = 1;
        f.dataset.mood = o.mood || 'calm';
      }
      $('story-text').innerHTML =
        (o.title ? '<h2>' + esc(o.title) + '</h2>' : '') +
        (o.together ? o.pages : [o.pages[i]]).map((p) => '<p>' + esc(p) + '</p>').join('');
      const end = o.together || i === o.pages.length - 1;
      $('story-buttons').innerHTML = end
        ? o.last
        : '<button class="primary" data-act="page">' + ico('next') + '<span>Go on</span></button>';
      app.layout();
      app.drawFaces(true);
      const b = $('story-buttons').querySelector('.primary');
      if (b) b.focus({ preventScroll: true });
    };
    actions.page = () => {
      A.play('page');
      i = Math.min(o.pages.length - 1, i + 1);
      draw();
    };
    screens.story = {
      enter() {
        if (o.view) o.view();
        else forgeView(0.25);
        draw();
      }
    };
    app.show('story');
  }
  function showIntro() {
    story({
      pages: AE.INTRO,
      together: true,
      last: '<button class="primary" data-act="begin">' + ico('door') + '<span>Open the door</span></button>'
    });
  }
  actions.begin = () => {
    state.intro = true;
    A.play('door');
    goForge();
  };

  function showRankUp() {
    const n = state.rankSeen + 1,
      info = AE.RANKS[n - 1];
    screens.rank = {
      enter() {
        forgeView(0.12);
        const words = info.name.split(' '),
          lines = [];
        for (const w of words) {
          const l = lines[lines.length - 1];
          if (l && (l + ' ' + w).length <= 11) lines[lines.length - 1] = l + ' ' + w;
          else lines.push(w);
        }
        $('rank-title').innerHTML = '<p>You are now</p>' + lines.map(() => '<canvas></canvas>').join('');
        const size =
          lines.every((l) => AE.pix.lettering(l, 3, ['#fff']).w * 2 < $('app').clientWidth - 30) &&
          lines.length < 3
            ? 3
            : 2; // one size for every line
        $('rank-title')
          .querySelectorAll('canvas')
          .forEach((c, i) => app.lettering(c, lines[i], size, 'ember'));
        $('rank-card').innerHTML =
          '<p>' +
          esc(info.line) +
          '</p>' +
          R.unlocksAt(n)
            .map((u) => {
              const text =
                u.text ||
                {
                  material: 'New metal. ',
                  gem: 'New core gem. ',
                  grip: 'New grip. ',
                  type: 'Heroes will start asking for these.'
                }[u.kind] +
                  (u.kind === 'type'
                    ? ''
                    : { material: AE.MATERIALS, gem: AE.GEMS, grip: AE.GRIPS }[u.kind][u.key].note);
              return (
                '<div class="unlock">' +
                ico(iconFor(u)) +
                '<span>' +
                esc(u.name) +
                '<small>' +
                esc(text) +
                '</small></span></div>'
              );
            })
            .join('');
      }
    };
    app.show('rank');
    A.play('rank');
    S.confetti(70);
    S.flash(0.5);
  }
  actions.onward = () => {
    state.rankSeen = Math.min(rank(), state.rankSeen + 1);
    save();
    goForge();
  };

  screens.visit = {
    enter() {
      forgeView(0.1);
      const v = state.visit,
        w = state.gallery.find((g) => g.id === v.weapon),
        who = heroOf(w),
        g = v.gift;
      const thanks = g.material
        ? "They've brought you a piece of " + AE.MATERIALS[g.material].name
        : 'They press something into your hand';
      $('visit-card').innerHTML =
        '<header>' +
        face(who.hero, w.seed, 'happy') +
        '<div><h2>' +
        esc(who.name) +
        ' is back</h2><p>with ' +
        esc(R.shortName(w.name)) +
        ', and a story</p></div></header>' +
        '<p class="tale">\u201c' +
        esc(v.tale) +
        '\u201d</p><div class="gift">' +
        (g.material ? ico('m-' + g.material) : ico('gift')) +
        '<span>' +
        thanks +
        (g.material ? '' : ': ' + kbPlus(g.kb)) +
        '</span></div>';
      A.play('bell');
    }
  };
  actions.thanks = () => {
    const g = state.visit && state.visit.gift;
    R.finishVisit(state);
    save();
    A.play(g && g.kb ? 'kbuks' : 'page');
    goForge();
  };

  /* ---------- the commission board ---------- */
  screens.board = {
    enter() {
      forgeView();
      usualSong();
      $('board-title').textContent = state.done ? 'Commission board' : 'Commission board: tap a hero to begin';
      const p = rankProgress(state.rep),
        fee = R.refreshFee(state),
        can = state.kb >= fee;
      $('rank').innerHTML =
        '<p><b' +
        (AE.RANKS[p.r - 1].name.length > 16 ? ' class="long"' : '') +
        '>' +
        esc(AE.RANKS[p.r - 1].name) +
        '</b><strong>' +
        kb(state.kb) +
        '</strong></p><p>' +
        meter(p.share) +
        '<small>' +
        p.text +
        '</small></p>';
      $('cards').innerHTML = state.board
        .map(
          (c, i) =>
            '<button class="card" data-act="pick" data-i="' +
            i +
            '" aria-label="' +
            esc(
              R.heroName(c) +
                ' would like ' +
                AE.TYPES[c.type].a +
                ', ' +
                AE.TRAITS[c.trait].adj +
                '. Budget: ' +
                c.budget +
                ' K-Buks. ' +
                AE.HEROES[c.hero].lines[c.line]
            ) +
            '"><span class="who">' +
            face(c.hero, c.seed) +
            '<b>' +
            kb(c.budget) +
            '</b></span><span class="told"><span class="name">' +
            esc(R.heroName(c)) +
            '</span><span class="line">' +
            esc(AE.HEROES[c.hero].lines[c.line]) +
            '</span><span class="chips">' +
            typeChip(c.type) +
            traitChip(c.trait) +
            '</span></span></button>'
        )
        .join('');
      $('refresh').disabled = !can;
      $('refresh').innerHTML =
        ico('door') + '<span>New faces<small>' + (can ? kb(fee) : 'Needs ' + fee + ' Kb') + '</small></span>';
      $('trial-button').hidden = !(R.trialReady(state) && state.trial === 'met');
      $('trial-button').querySelector('span').textContent = AE.TRIAL.board;
    },
    update: followCat,
    back: () => actions.home(),
    escape: () => actions.home()
  };
  actions.home = () => {
    save();
    app.show('menu');
  };
  actions.refresh = () => {
    const fee = R.refreshFee(state);
    if (state.kb < fee) return;
    state.kb -= fee;
    state.recent = state.recent.concat(state.board.map((c) => c.hero)).slice(-7);
    state.board = [];
    for (let i = 0; i < 3; i++) state.board.push(R.makeCommission(state));
    R.kindBoard(state);
    save();
    A.play('door');
    app.show('board');
    app.toast('Word gets round. Three new faces.', 'door');
  };
  actions.pick = (b) => {
    const c = state.board[Number(b.dataset.i)];
    if (c) openDesign(c);
  };

  /* ---------- designing ---------- */
  const PARTS = [
    ['material', 'Metal', AE.MATERIALS, 'm-'],
    ['gem', 'Core', AE.GEMS, 'g-'],
    ['grip', 'Grip', AE.GRIPS, 'h-']
  ];
  function openDesign(commission) {
    draft = {
      commission,
      design: { material: 'scrap', gem: 'none', grip: 'plain' },
      tab: commission.trial ? 'type' : 'material'
    };
    app.go('design');
  }
  screens.design = {
    enter() {
      forgeView(0.4);
      $('design-title').textContent = draft.commission.trial
        ? 'Whatever you like'
        : cap(AE.TYPES[draft.commission.type].a) + ' for ' + draft.commission.name;
      drawDesign();
    }
  };
  function drawDesign() {
    const { commission: c, design: d, tab } = draft,
      r = rank(),
      match = R.traitMatch(c, d),
      cost = R.designCost(state, c, d),
      worth = R.partValue(d);
    paintPurse();
    $('ask').innerHTML =
      face(c.hero, c.seed, match ? 'happy' : 'calm', 'mid') +
      '<div class="bubble ' +
      (match ? 'yes' : '') +
      '">' +
      (match && !c.trial
        ? "That's exactly what I meant!"
        : esc(c.trial ? AE.TRIAL.says : AE.TRAITS[c.trait].says[c.says])) +
      (c.trial ? '' : '<div class="chips">' + traitChip(c.trait, match ? 'yes' : '') + '</div>') +
      '</div>';
    app.paintWeapon(
      $('preview'),
      { type: c.type, material: d.material, gem: d.gem, grip: d.grip, grade: 2, seed: c.seed },
      { lying: true, maxH: $('app').clientHeight < 700 ? 66 : 88, maxW: $('app').clientWidth - 60 }
    );
    const parts = [AE.MATERIALS[d.material].stats, AE.GEMS[d.gem].stats, AE.GRIPS[d.grip].stats],
      base = AE.TYPES[c.type].base;
    $('lean').innerHTML = statRow(
      [0, 1, 2].map((i) => base[i] + parts.reduce((a, s) => a + s[i], 0)),
      60,
      false
    );
    const tabs = PARTS.map(([key, name, table]) => [key, name, table[d[key]].name]);
    if (c.trial) tabs.unshift(['type', 'Shape', AE.TYPES[c.type].name]);
    $('tabs').className = 'tabs' + (c.trial ? ' four' : '');
    $('tabs').innerHTML = tabs
      .map(
        ([key, name, now]) =>
          '<button class="tab" role="tab" aria-selected="' +
          (key === tab) +
          '" data-act="tab" data-key="' +
          key +
          '">' +
          name +
          '<b>' +
          esc(now) +
          '</b></button>'
      )
      .join('');

    const chosen = '<span class="chosen">' + ico('tick') + 'Chosen</span>';
    let html = '';
    if (tab === 'type') {
      html = Object.keys(AE.TYPES)
        .map(
          (k) =>
            '<button class="option" aria-pressed="' +
            (c.type === k) +
            '" data-act="choose" data-key="' +
            k +
            '">' +
            ico(k) +
            '<span class="what"><span class="top"><span class="name">' +
            AE.TYPES[k].name +
            '</span>' +
            (c.type === k ? chosen : '') +
            '</span></span></button>'
        )
        .join('');
    } else {
      const [, , table, prefix] = PARTS.find((p) => p[0] === tab);
      html = R.unlocked(table, r)
        .map((k) => {
          const item = table[k],
            picked = d[tab] === k,
            swap = Object.assign({}, d, { [tab]: k }),
            short = R.designCost(state, c, swap) - state.kb;
          const held = tab === 'material' ? state.stock[k] || 0 : 0,
            suits = R.optionSuits(c, d, tab, k);
          const price = c.trial
            ? 'Paid for'
            : held
              ? 'Free, ' + held + ' in store'
              : item.cost
                ? kb(item.cost)
                : 'Free';
          const gives = STATS.map(([, n], i) => (item.stats[i] ? '+' + item.stats[i] + ' ' + n : ''))
            .filter(Boolean)
            .join(', ');
          return (
            '<button class="option" aria-pressed="' +
            picked +
            '" data-act="choose" data-key="' +
            k +
            '"' +
            (short > 0 && !picked ? ' disabled' : '') +
            '>' +
            ico(prefix + k) +
            '<span class="what"><span class="top"><span class="name">' +
            esc(item.name) +
            '</span><span class="price">' +
            price +
            '</span></span>' +
            '<span class="top">' +
            (item.tags.length
              ? '<span class="chips">' +
                item.tags.map((t) => traitChip(t, suits && t === c.trait ? 'yes' : '')).join('') +
                '</span>'
              : '<span class="gives">' + esc(item.note) + '</span>') +
            (picked ? chosen : short > 0 ? '<span class="short">' + fmt(short) + ' Kb short</span>' : '') +
            '</span>' +
            (gives ? '<span class="gives">' + gives + '</span>' : '') +
            '</span></button>'
          );
        })
        .join('');
      const next = Object.keys(table).find((k) => table[k].rank > r);
      if (next)
        html +=
          '<p class="locked">' +
          ico('lock') +
          '<span>' +
          esc(table[next].name) +
          ' comes with the rank of ' +
          esc(AE.RANKS[table[next].rank - 1].name) +
          '</span></p>';
    }
    $('options').innerHTML = html;
    const over = !c.trial && worth > c.budget;
    $('total').className = 'total' + (over ? ' over' : '');
    $('total').innerHTML = c.trial
      ? '<span>The knight is covering the materials.</span>'
      : over
        ? '<span>Worth ' + kb(worth) + '</span><span>They can only cover ' + kb(c.budget) + '</span>'
        : '<span>Costs you ' + kb(cost) + '</span><span>Their budget ' + kb(c.budget) + '</span>';
  }
  actions.tab = (b) => {
    draft.tab = b.dataset.key;
    drawDesign();
    $('options').scrollTop = 0;
  };
  actions.choose = (b) => {
    const was = !!R.traitMatch(draft.commission, draft.design),
      top = $('options').scrollTop;
    if (draft.tab === 'type') draft.commission.type = b.dataset.key;
    else draft.design[draft.tab] = b.dataset.key;
    drawDesign();
    $('options').scrollTop = top;
    app.drawFaces(true);
    if (!was && !draft.commission.trial && R.traitMatch(draft.commission, draft.design))
      A.play('heat', 'perfect');
  };
  actions.light = () => {
    const { commission, design } = draft,
      cost = R.designCost(state, commission, design);
    if (cost > state.kb) return;
    state.kb -= cost;
    if (!commission.trial && state.stock[design.material] > 0) state.stock[design.material]--;
    state.job = {
      commission: Object.assign({}, commission),
      design: Object.assign({}, design),
      stage: 'heat',
      heats: [],
      strikes: [],
      combo: 0,
      bestCombo: 0,
      quench: null,
      polish: [],
      name: '',
      reaction: '',
      result: null
    };
    save();
    A.play('bellows');
    S.flash(0.35, '#ff9a3c');
    openStage();
  };

  /* ---------- forging: shared machinery ---------- */
  const design = () =>
    Object.assign({ type: state.job.commission.type, seed: state.job.commission.seed }, state.job.design);
  function openStage() {
    app.clearTrail();
    stage = null;
    if (state.job.commission.trial) A.setSong('trial');
    app.show('stage');
    enterStage(state.job.stage);
  }
  function enterStage(name) {
    state.job.stage = name;
    save();
    stage = STAGES[name];
    for (const k of Object.keys(st)) delete st[k];
    Object.assign(st, { run: false, pos: 0, dir: 1 });
    $('stage-say').textContent = '';
    $('stage-tip').textContent = stage.tip;
    $('spots').innerHTML = '';
    $('heat-gauge').hidden = name !== 'heat';
    $('steam-gauge').hidden = name !== 'quench';
    $('combo').hidden = true;
    $('strike').hidden = !stage.label;
    if (stage.label) $('strike').innerHTML = ico(stage.label[0]) + '<span>' + stage.label[1] + '</span>';
    stage.enter();
    app.layout();
    if (stage.label) $('strike').focus({ preventScroll: true });
  }
  const say = (text) => {
    $('stage-say').textContent = text;
  };
  const pips = (total, scores) => {
    $('pips').innerHTML = Array.from(
      { length: total },
      (_, i) =>
        '<i class="pip ' +
        (i < scores.length
          ? scores[i] >= 1
            ? 'p'
            : scores[i] >= 0.5
              ? 'g'
              : scores[i] >= 0.24
                ? 'o'
                : 'x'
          : i === scores.length
            ? 'now'
            : '') +
        '"></i>'
    ).join('');
  };
  const speed = (sweep) => R.gaugeSpeed(state.job.design, app.settings) / sweep;
  const moving = () => st.run && !(st.grace > 0); // grace: the short breath after resuming
  function sweepTo(dt, sweep) {
    // the needle's walk, there and back
    st.pos += st.dir * dt * speed(sweep);
    if (st.pos >= 1) {
      st.pos = 2 - st.pos;
      st.dir = -1;
    } else if (st.pos <= 0) {
      st.pos = -st.pos;
      st.dir = 1;
    }
  }
  // Where the needle was when the player decided to tap.
  const tapped = (sweep) => {
    st.pos = R.clamp(st.pos - st.dir * B.tapLag * speed(sweep), 0, 1);
  };
  const zoneHtml = (cls, icon, label, size) =>
    '<div class="zone ' +
    cls +
    '" style="flex:' +
    size +
    ' 0 0">' +
    ico(icon) +
    '<span>' +
    label +
    '</span></div>';

  const STAGES = {
    heat: {
      tip: 'Tap when the needle is in the Perfect Glow.',
      label: ['hot', 'Pull it out!'],
      enter() {
        S.setView('heat', { design: design(), heat: 0, lift: 0 });
        this.next();
      },
      next() {
        const n = state.job.heats.length,
          z = (st.zones = R.heatZones(state.job.design, state.upgrades));
        $('stage-title').textContent = 'Heat ' + (n + 1) + ' of ' + B.heats;
        pips(B.heats, state.job.heats);
        $('heat-gauge').innerHTML =
          zoneHtml('cold', 'cold', 'Too Cold', z.warm) +
          zoneHtml('warm', 'warm', 'Warm', z.perfect - z.warm) +
          zoneHtml('perfect', 'star', 'Perfect Glow', z.hot - z.perfect) +
          zoneHtml('hot', 'hot', 'Too Hot', 1 - z.hot) +
          '<div class="needle"></div>';
        Object.assign(st, { pos: 0, dir: 1, lift: 0 });
        this.needle();
        after(n ? 0.35 : 0.9, () => {
          st.run = true;
        });
      },
      needle() {
        const g = $('heat-gauge');
        g.lastChild.style.transform = 'translateX(' + (st.pos * g.clientWidth).toFixed(1) + 'px)';
      },
      update(dt) {
        const d = S.data;
        if (moving()) {
          sweepTo(dt, B.heatSweep);
          this.needle();
        }
        d.heat +=
          ((st.run ? st.pos : st.held == null ? 0 : st.held) - d.heat) * Math.min(1, dt * (st.run ? 30 : 4));
        d.lift += ((st.held == null ? 0 : 1) - d.lift) * Math.min(1, dt * 7);
      },
      tap() {
        tapped(B.heatSweep);
        this.needle();
        const r = R.heatResult(st.zones, st.pos);
        st.run = false;
        st.held = st.pos;
        state.job.heats.push(r.score);
        save();
        pips(B.heats, state.job.heats);
        say(AE.SMITH.heat[r.zone][R.deal(state, 'smith:' + r.zone, AE.SMITH.heat[r.zone].length)]);
        A.play('heat', r.zone);
        A.play('bellows');
        S.sparks(
          S.size.W / 2,
          $('stage-view').offsetTop / 2 + $('stage-view').offsetHeight * 0.3,
          r.zone === 'perfect' ? 34 : 10,
          r.zone === 'perfect' ? 1 : 0.6
        );
        if (r.zone === 'perfect') S.flash(0.32, '#ffd98a');
        after(1.35, () => {
          st.held = null;
          if (state.job.heats.length < B.heats) this.next();
          else enterStage('hammer');
        });
      }
    },

    hammer: {
      tip: 'Tap when the hammer is over the star.',
      label: ['hammer', 'Strike!'],
      enter() {
        const n = state.job.strikes.length;
        S.setView('hammer', {
          design: design(),
          progress: n / B.strikes,
          struck: n / B.strikes,
          glow: 0.7 - n * 0.018,
          marker: 0,
          sweet: null,
          swing: 0,
          hitGlow: 0,
          dip: 0
        });
        this.count();
        this.star();
        after(0.9, () => {
          st.run = true;
        });
      },
      sweep: () => B.hammerSweep / (state.upgrades.hammer ? B.hammerUpgradeSpeed : 1),
      count() {
        const n = state.job.strikes.length;
        $('stage-title').textContent = 'Strike ' + Math.min(B.strikes, n + 1) + ' of ' + B.strikes;
        pips(B.strikes, state.job.strikes);
        const c = $('combo');
        c.hidden = state.job.combo < 2;
        c.textContent = 'Combo \u00d7' + state.job.combo;
      },
      star() {
        let x;
        do {
          x = 0.1 + Math.random() * 0.8;
        } while (Math.abs(x - (st.sweet == null ? st.pos : st.sweet)) < 0.22 || Math.abs(x - st.pos) < 0.16);
        st.sweet = S.data.sweet = x;
      },
      update(dt) {
        const d = S.data,
          goal = state.job.strikes.length / B.strikes;
        d.progress += (goal - d.progress) * Math.min(1, dt * 16);
        d.hitGlow = Math.max(0, d.hitGlow - dt * 3);
        d.dip = Math.max(0, d.dip - dt * 22);
        if (moving()) {
          sweepTo(dt, this.sweep());
          d.marker = st.pos;
        }
        if (st.swing != null) {
          // down fast, a beat on the metal, back up
          const was = st.swing;
          st.swing += dt;
          d.swing =
            st.swing < 0.075
              ? Math.pow(st.swing / 0.075, 2)
              : st.swing < 0.17
                ? 1
                : Math.max(0, 1 - (st.swing - 0.17) / 0.2);
          if (was < 0.075 && st.swing >= 0.075) this.land();
          if (st.swing >= 0.37) {
            st.swing = null;
            d.swing = 0;
            if (state.job.strikes.length < B.strikes) st.run = true;
          }
        }
      },
      tap() {
        st.run = false;
        tapped(this.sweep());
        S.data.marker = st.pos;
        st.off = Math.abs(st.pos - st.sweet);
        st.swing = 0;
      },
      land() {
        const j = state.job,
          r = R.strikeResult(st.off, j.design),
          good = R.clamp(1 - st.off / 0.3, 0, 1),
          sweet = r.hit === 'perfect' || r.hit === 'good';
        j.strikes.push(r.score);
        j.combo = sweet ? j.combo + 1 : 0;
        j.bestCombo = Math.max(j.bestCombo, j.combo);
        save();
        const lane = S.strikeLane(),
          x = lane.x0 + (lane.x1 - lane.x0) * st.pos,
          d = S.data;
        A.play('clang', Math.max(0, j.combo - 1), good);
        S.shake(1 + good * 3);
        S.sparks(x, S.metalSpot().top - 2, 8 + Math.round(good * 36), 0.6 + good * 0.75);
        if (r.hit === 'perfect') {
          S.flash(0.24);
          S.twinkle(x, S.metalSpot().top - 4, '#fff3c0');
        }
        d.hitGlow = 0.4 + good * 0.6;
        d.dip = 2;
        d.glow = 0.7 - j.strikes.length * 0.018;
        d.struck = j.strikes.length / B.strikes;
        say(AE.SMITH.strike[r.hit][R.deal(state, 'smith:' + r.hit, AE.SMITH.strike[r.hit].length)]);
        this.count();
        if (j.combo >= 2) {
          $('combo').classList.remove('pop');
          void $('combo').offsetWidth;
          $('combo').classList.add('pop');
        }
        if (j.strikes.length < B.strikes) this.star();
        else {
          d.sweet = null;
          after(0.55, () => say(AE.SMITH.shaped));
          after(1.7, () => enterStage('quench'));
        }
      }
    },

    quench: {
      tip: 'Tap to plunge when the steam is just right.',
      label: ['steam', 'Plunge!'],
      enter() {
        const z = (st.zones = R.quenchZones(state.job.design, state.upgrades));
        S.setView('quench', { design: design(), glow: 0.56, sink: 0, steam: 0 });
        $('stage-title').textContent = 'Quench';
        $('pips').innerHTML = '';
        $('steam-gauge').innerHTML =
          zoneHtml('steamy', 'steam', 'Too steamy', 1 - z.to) +
          zoneHtml('perfect', 'star', 'Just right', z.to - z.from) +
          zoneHtml('calm', 'cold', 'Too calm', z.from) +
          '<div class="needle"></div>';
        this.needle();
        after(0.9, () => {
          st.run = true;
        });
      },
      needle() {
        const g = $('steam-gauge');
        g.lastChild.style.transform = 'translateY(' + ((1 - st.pos) * g.clientHeight).toFixed(1) + 'px)';
      },
      update(dt) {
        const d = S.data;
        if (moving()) {
          sweepTo(dt, B.quenchSweep);
          this.needle();
          d.steam = st.pos * 0.8;
        }
        if (st.sunk != null) {
          st.sunk += dt;
          d.sink = Math.min(1, Math.pow(st.sunk / 0.26, 2));
          if (st.sunk > 0.2) d.glow = Math.max(0, d.glow - dt * 0.9);
          d.steam = Math.max(0.2, 1.6 - st.sunk);
        }
      },
      tap() {
        tapped(B.quenchSweep);
        this.needle();
        const r = R.quenchResult(st.zones, st.pos),
          good = r.score,
          w = S.water;
        st.run = false;
        st.sunk = 0;
        state.job.quench = r.score;
        after(0.22, () => {
          A.play('plunge', good);
          S.steam(w.x, w.y, 46 + Math.round(good * 50), 46, 1.5);
          S.flash(0.3 + good * 0.3, '#e6f2f4');
          S.shake(1.5);
          say(AE.SMITH.quench[r.zone][R.deal(state, 'smith:q' + r.zone, AE.SMITH.quench[r.zone].length)]);
        });
        save();
        after(2.3, () => enterStage('polish'));
      }
    },

    polish: {
      tip: 'Tap each sparkle to buff it up.',
      label: null,
      enter() {
        const done = state.job.polish.length,
          d = design();
        S.setView('polish', { design: d, buffed: [], shine: null });
        app.layout();
        st.places = this.places(d);
        st.age = 0;
        S.data.buffed = st.places.slice(0, done).map((p) => ({ x: p.x, y: p.y, r: st.reach, to: st.reach }));
        this.count();
        after(done ? 0.3 : 0.7, () => this.sparkle());
      },
      // Five spots that really are on the metal, well spread, the same every time for one job.
      places(d) {
        const m = S.polishSpot().m,
          w = m.canvas.width,
          h = m.canvas.height,
          solid = (x, y) => m.canvas.mask[(y | 0) * w + (x | 0)] === 1,
          r = AE.pix.seeded(d.seed + 77),
          out = [];
        let gap = Math.max(w, h) * 0.34;
        for (let n = 0; out.length < B.spots && n < 6000; n++) {
          if (n % 200 === 199) gap *= 0.9;
          const x = 6 + r() * (w - 12),
            y = 4 + r() * (h - 8);
          if (
            solid(x, y) &&
            solid(x - 3, y) &&
            solid(x + 3, y) &&
            out.every((p) => Math.hypot(p.x - x, p.y - y) > gap)
          )
            out.push({ x, y });
        }
        while (out.length < B.spots) out.push({ x: w * (0.15 + out.length * 0.17), y: m.oy });
        st.reach = Math.max(18, Math.max(w, h) / 4.6);
        return out;
      },
      count() {
        $('stage-title').textContent = 'Polish';
        pips(B.spots, state.job.polish);
      },
      sparkle() {
        const b = document.createElement('button');
        b.className = 'spot';
        b.innerHTML = ico('star');
        b.setAttribute('aria-label', 'Sparkle ' + (state.job.polish.length + 1) + ' of ' + B.spots);
        $('spots').replaceChildren(b);
        st.age = 0;
        st.run = true;
        this.layout();
        b.focus({ preventScroll: true });
      },
      layout() {
        const b = $('spots').firstChild;
        if (!b) return;
        const p = st.places[state.job.polish.length],
          s = S.polishSpot(),
          v = $('stage-view').getBoundingClientRect(),
          a = $('app').getBoundingClientRect();
        if (p) {
          b.style.left = (s.x + p.x) * S.SCALE - (v.left - a.left) + 'px';
          b.style.top = (s.y + p.y) * S.SCALE - (v.top - a.top) + 'px';
        }
      },
      update(dt) {
        const d = S.data;
        if (moving()) {
          st.age += dt;
          const b = $('spots').firstChild;
          if (b && R.polishScore(st.age, app.settings) < 1) b.classList.add('dull');
        }
        for (const k of d.buffed) k.r += (k.to - k.r) * Math.min(1, dt * 7);
        if (d.shine != null) d.shine += dt * 1.5;
      },
      tap(target) {
        if (!target || !target.closest || !target.closest('.spot')) return;
        const j = state.job,
          i = j.polish.length,
          p = st.places[i],
          score = R.polishScore(st.age, app.settings),
          s = S.polishSpot();
        st.run = false;
        j.polish.push(score);
        save();
        $('spots').innerHTML = '';
        this.count();
        S.data.buffed.push({ x: p.x, y: p.y, r: 2, to: st.reach });
        A.play('polish', i * 2, score);
        S.twinkle(s.x + p.x, s.y + p.y);
        S.motes(s.x + p.x, s.y + p.y, 10, '#fff3c0', 12);
        say(AE.SMITH.polish[i % AE.SMITH.polish.length]);
        if (j.polish.length < B.spots) after(0.32, () => this.sparkle());
        else {
          S.data.buffed.push({ x: p.x, y: p.y, r: 4, to: 260 });
          after(0.35, () => {
            S.data.shine = 0;
            A.play('fanfare', 0);
          });
          after(1.6, openReveal);
        }
      }
    }
  };
  screens.stage = {
    enter() {
      app.frozen = false;
    },
    update(dt) {
      if (st.grace > 0) st.grace -= dt;
      if (stage) stage.update(dt);
    },
    layout() {
      if (stage && stage.layout) stage.layout();
      if (stage && stage.needle && $(stage === STAGES.heat ? 'heat-gauge' : 'steam-gauge').lastChild)
        stage.needle();
    },
    escape: () => actions.pause()
  };
  function tapStage(target) {
    if (app.current === 'stage' && !app.frozen && stage && moving()) stage.tap(target);
  }
  // Anywhere on the picture, the gauge or the big button counts as a tap.
  for (const id of ['stage-view', 'heat-gauge', 'strike'])
    $(id).addEventListener('pointerdown', (e) => {
      if (e.button) return;
      tapStage(e.target);
    });
  // Keyboards (and screen readers) press the button instead.
  $('strike').addEventListener('click', (e) => {
    if (e.detail === 0) tapStage(e.target);
  });
  $('spots').addEventListener('click', (e) => {
    if (e.detail === 0) tapStage(e.target);
  });

  actions.pause = () => {
    if (app.current !== 'stage') return;
    save();
    app.frozen = true;
    app.go('pause');
  };
  actions.resume = () => {
    if (app.current !== 'pause') return;
    app.back();
  };
  screens.pause = {
    back() {
      st.grace = 0.7;
      app.clearTrail();
      app.show('stage');
    },
    escape: () => screens.pause.back()
  };
  actions.quit = () => {
    save();
    app.clearTrail();
    app.frozen = false;
    app.show('menu');
  };

  /* ---------- the reveal ---------- */
  const madeWeapon = (j) => Object.assign(design(), { grade: j.result.grade });
  function openReveal() {
    const j = state.job;
    j.stage = 'reveal';
    j.result = R.judge(j);
    if (!j.reaction) j.reaction = R.reactionFor(state, j.commission, j.result);
    if (!j.name) j.name = R.nameWeapon(j.commission);
    save();
    app.clearTrail();
    if (j.commission.trial) A.setSong('trial');
    reveal = { phase: 'covered', show: 0, trial: !!j.commission.trial };
    app.show('reveal');
  }
  screens.reveal = {
    enter() {
      const j = state.job; // null once it has been handed over
      if (j) S.setView('reveal', { weapon: madeWeapon(j), show: reveal.show, trial: reveal.trial });
      $('stamp').className = 'stamp';
      $('stamp').innerHTML =
        "<h2>It's ready.</h2><p>" +
        esc(reveal.trial ? AE.TRIAL.reveal : "Go on. You've earned this bit.") +
        '</p>';
      $('reveal-panel').innerHTML = '';
      $('crowd').hidden = !reveal.trial;
      if (reveal.trial) {
        const seen = new Set();
        $('crowd').innerHTML = state.gallery
          .slice()
          .reverse()
          .filter((w) => !w.trial && !seen.has(w.hero) && seen.add(w.hero))
          .slice(0, 8)
          .map((w) => face(w.hero, w.seed, 'happy', 'tiny', ' data-cheer="1"'))
          .join('');
      }
      $('reveal-buttons').innerHTML =
        '<button class="primary" data-act="uncover">' +
        ico('star') +
        '<span>Pull off the cloth</span></button>';
    },
    update(dt) {
      if (reveal.phase === 'flying') {
        reveal.show = Math.min(1, reveal.show + dt * 1.5);
        S.data.show = reveal.show;
        if (reveal.show >= 1) {
          reveal.phase = 'shown';
          unveil();
        }
      }
    },
    escape() {}
  };
  actions.uncover = () => {
    if (reveal.phase !== 'covered') return;
    reveal.phase = 'drums';
    $('reveal-buttons').innerHTML = '';
    app.layout();
    A.play('roll');
    after(app.settings.calm ? 0.3 : 1.0, () => {
      reveal.phase = 'flying';
      A.play('whoosh');
    });
  };
  function unveil() {
    const g = state.job.result.grade,
      { W, H } = S.size;
    S.flash(0.35 + g * 0.12);
    S.sparks(
      W / 2,
      H * 0.5,
      20 + g * 26,
      0.9 + g * 0.12,
      g >= 3 ? ['#ffffff', '#fff3b0', '#ffd24a', '#ff9a3c', '#98260f'] : null
    );
    if (g >= 2) S.confetti(g * 34);
    if (reveal.trial) S.confetti(150);
    after(0.35, () => {
      $('stamp').innerHTML = '<canvas id="stamp-word"></canvas><p>' + esc(AE.GRADES[g].line) + '</p>';
      app.lettering($('stamp-word'), AE.GRADES[g].name, g === 3 ? 2 : 3, g);
      $('stamp').classList.add('slam');
      A.play('stamp', g);
      S.shake(2 + g);
      after(0.25, () => A.play('fanfare', g));
      after(0.9, askName);
    });
  }
  function askName() {
    reveal.phase = 'naming';
    $('reveal-panel').innerHTML =
      '<div class="panel name-panel"><p>Every good weapon needs a name</p><h2 id="new-name" aria-live="polite"></h2></div>';
    $('new-name').textContent = state.job.name;
    $('reveal-buttons').innerHTML =
      '<div class="tiles two"><button class="small" data-act="reroll">' +
      ico('dice') +
      '<span>Another name</span></button><button class="small" data-act="own">' +
      ico('quill') +
      '<span>Name it myself</span></button></div><button class="primary" data-act="accept">' +
      ico('tick') +
      "<span>That's the one</span></button>";
    app.layout();
  }
  const setName = (name) => {
    state.job.name = name;
    $('new-name').textContent = name;
    save();
    app.layout();
  };
  actions.reroll = () => {
    if (state.job) setName(R.nameWeapon(state.job.commission));
  };
  actions.own = () =>
    app.popup(
      { title: "What's it called?", input: R.shortName(state.job.name), yes: 'Name it', no: 'Never mind' },
      (text) => {
        const name = typeof text === 'string' ? R.cleanName(text) : '';
        if (name && state.job) setName(name);
      }
    );
  actions.accept = () => {
    if (reveal.phase !== 'naming' || !state.job) return;
    const j = state.job,
      r = j.result,
      before = rankProgress(state.rep),
      w = R.commit(state, j),
      now = rankProgress(state.rep);
    save();
    reveal.phase = 'paid';
    reveal.trialDone = w.trial;
    const p = r.pay,
      extra = [];
    if (!w.trial) {
      extra.push(AE.GRADES[r.grade].name + ' work: ' + fmt(p.work) + ' Kb');
      if (p.bonus) extra.push('Just as asked: +' + fmt(p.bonus) + ' Kb');
      if (p.mats) extra.push('Materials: +' + fmt(p.mats) + ' Kb');
    } else extra.push('A purse left on the anvil');
    $('stamp').className = 'stamp';
    $('stamp').innerHTML = '<h2>' + esc(w.name) + '</h2>';
    $('reveal-panel').innerHTML =
      '<div class="panel"><div class="meet">' +
      face(j.commission.hero, w.seed, w.grade >= 3 ? 'awe' : 'happy') +
      '<div class="bubble">' +
      esc(w.says) +
      '</div></div><div class="stats">' +
      statRow(w.stats, 100, true) +
      '</div>' +
      '<div class="pay"><strong><i class="kb"></i>+<span id="paid">0</span> Kb</strong><ul>' +
      extra.map((x) => '<li>' + x + '</li>').join('') +
      '</ul></div><div class="repline"><span>+' +
      r.rep +
      ' reputation</span>' +
      meter(before.share) +
      '<span id="rep-note">' +
      esc(AE.RANKS[before.r - 1].name) +
      '</span></div></div>';
    $('reveal-buttons').innerHTML =
      '<button class="primary" data-act="bye">' +
      ico('hand') +
      '<span>' +
      (w.trial ? 'Wait. Who are you?' : 'Wave ' + esc(w.heroName) + ' off') +
      '</span></button>';
    S.data.weapon = lookOf(w);
    app.layout();
    app.drawFaces(true);
    $('reveal-buttons').firstChild.focus({ preventScroll: true });
    // K-Buks count up, then the reputation bar fills.
    const steps = Math.min(24, p.total);
    for (let i = 1; i <= steps; i++)
      after(0.35 + i * 0.045, () => {
        const el = $('paid');
        if (el) el.textContent = fmt((p.total * i) / steps);
        A.play('tick', i);
      });
    after(0.35 + steps * 0.045 + 0.08, () => A.play('kbuks'));
    after(0.5 + steps * 0.045, () => {
      const bar = document.querySelector('.repline .meter i'),
        note = $('rep-note');
      if (bar) bar.style.width = (now.r > before.r ? 100 : now.share * 100) + '%';
      if (note && now.r > before.r) note.textContent = 'Rank up!';
    });
  };
  actions.bye = () => {
    if (reveal && reveal.trialDone) return showTruth();
    goForge();
  };

  /* ---------- the Master Trial ---------- */
  function showTrial() {
    state.trial = 'met';
    save();
    A.play('door');
    story({
      hero: 'hooded',
      title: 'The Master Trial',
      view() {
        forgeView(0.25);
        S.wakeCat(600);
      },
      pages: AE.TRIAL.arrive,
      last:
        '<button class="primary" data-act="trial-yes">' +
        ico('anvil') +
        '<span>Take the commission</span></button><button class="wide" data-act="trial-no">' +
        ico('hood') +
        '<span>Not tonight</span></button>'
    });
    A.setSong('trial');
  }
  actions.trial = showTrial;
  actions['trial-no'] = () => {
    S.wakeCat(0);
    goForge();
  };
  actions['trial-yes'] = () => {
    app.clearTrail();
    app.show('board');
    A.setSong('trial');
    openDesign(R.trialCommission(state));
  };
  function showTruth() {
    A.setSong('hearth', true);
    story({
      hero: 'oldsmith',
      mood: 'happy',
      title: AE.TRIAL.unmasked,
      pages: [AE.TRIAL.hoodDown, AE.TRIAL.truth],
      view() {
        forgeView(0.25);
        S.wakeCat(600);
      },
      last:
        '<button class="primary" data-act="dawn">' +
        ico('door') +
        '<span>Step outside together</span></button>'
    });
  }
  actions.dawn = () => {
    S.wakeCat(0);
    app.show('ending');
  };
  screens.ending = {
    enter() {
      S.setView('dawn');
      A.setSong('hearth', true);
      $('ending-line').textContent = AE.TRIAL.ending;
      $('ending-credits').innerHTML =
        '<p>' +
        AE.CREDITS +
        '</p><p><b>Kralnu Games</b><br><a href="' +
        AE.LINKS.site +
        '" target="_blank" rel="noopener">kralnugames.com</a><a href="mailto:' +
        AE.LINKS.email +
        '">' +
        AE.LINKS.email +
        '</a></p>';
      after(0.6, () => {
        A.play('rank');
        S.confetti(60);
      });
    },
    escape() {}
  };
  actions.keep = goForge;

  /* ---------- gallery ---------- */
  const PER_PAGE = 12;
  const shot = (w) =>
    '<button class="shot g' +
    w.grade +
    '" data-act="weapon" data-id="' +
    w.id +
    '"><canvas data-w="' +
    w.id +
    '"></canvas><span>' +
    esc(R.shortName(w.name)) +
    '</span><small>' +
    AE.GRADES[w.grade].name +
    '</small></button>';
  actions.gallery = () => {
    page = 0;
    app.go('gallery');
  };
  screens.gallery = {
    enter() {
      forgeView(0.4);
      const all = state.gallery.slice().reverse(),
        pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
      page = R.clamp(page, 0, pages - 1);
      $('gallery-count').textContent = all.length ? fmt(all.length) + ' made' : '';
      const shown = state.display.map((id) => state.gallery.find((w) => w.id === id)).filter(Boolean);
      const showcase =
        state.upgrades.shelf && all.length
          ? '<section class="showcase"><h3>On the display shelf</h3><div class="shots">' +
            [0, 1, 2]
              .map((i) =>
                shown[i] ? shot(shown[i]) : '<p class="slot empty">Pick a favourite to put here</p>'
              )
              .join('') +
            '</div></section>'
          : '';
      $('gallery-body').innerHTML = all.length
        ? showcase +
          '<div class="shots">' +
          all
            .slice(page * PER_PAGE, (page + 1) * PER_PAGE)
            .map(shot)
            .join('') +
          '</div>'
        : '<p class="empty">Nothing here yet. Your first is out there on the board, waiting to be made.</p>';
      $('gallery-body')
        .querySelectorAll('canvas')
        .forEach((c) =>
          app.paintWeapon(c, lookOf(state.gallery.find((w) => w.id === Number(c.dataset.w))), {
            small: true,
            scale: 1,
            maxH: 70,
            maxW: 84
          })
        );
      $('pager').innerHTML =
        pages > 1
          ? (page
              ? '<button class="small" data-act="newer">' + ico('back') + '<span>Newer</span></button>'
              : '') +
            '<span>Page ' +
            (page + 1) +
            ' of ' +
            pages +
            '</span>' +
            (page < pages - 1
              ? '<button class="small" data-act="older"><span>Older</span>' + ico('next') + '</button>'
              : '')
          : '';
    }
  };
  actions.older = () => {
    page++;
    app.show('gallery');
  };
  actions.newer = () => {
    page--;
    app.show('gallery');
  };
  actions.weapon = (b) => {
    looking = Number(b.dataset.id);
    app.go('weapon');
  };
  screens.weapon = {
    enter() {
      forgeView(0.4);
      const w = state.gallery.find((x) => x.id === looking),
        who = heroOf(w),
        out = state.returns.some((r) => r.weapon === w.id),
        on = state.display.includes(w.id);
      $('weapon-title').textContent = AE.GRADES[w.grade].name + ' ' + AE.TYPES[w.type].name.toLowerCase();
      $('weapon-body').innerHTML =
        '<div class="weapon-view"><canvas class="weapon" id="big-weapon"></canvas><h2>' +
        esc(w.name) +
        '</h2><p class="madeof">' +
        [AE.MATERIALS[w.material].name, w.gem === 'none' ? '' : AE.GEMS[w.gem].name, AE.GRIPS[w.grip].name]
          .filter(Boolean)
          .join(', ') +
        '</p>' +
        '<div class="stats">' +
        statRow(w.stats, 100, true) +
        '</div><div class="ask">' +
        face(who.hero, w.seed, 'happy', 'mid') +
        '<div class="bubble"><b>' +
        esc(who.name) +
        '</b><br>' +
        esc(w.says) +
        '</div></div>' +
        '<div class="parchment"><p class="tale">' +
        (w.tale
          ? '\u201c' + esc(w.tale) + '\u201d'
          : out
            ? 'Still out in the world somewhere. The tale will come home when they do.'
            : 'No tale has come back from this one.') +
        '</p>' +
        (w.gift ? '<p>They brought you: ' + esc(w.gift) + '</p>' : '') +
        '</div>' +
        (state.upgrades.shelf
          ? '<button class="wide" data-act="shelve">' +
            ico('shelf') +
            '<span>' +
            (on ? 'Take it off the shelf' : 'Put it on the display shelf') +
            '</span></button>'
          : '') +
        '</div>';
      app.paintWeapon($('big-weapon'), lookOf(w), {
        scale: 2,
        maxH: $('app').clientHeight < 700 ? 190 : 236,
        maxW: 300
      });
    }
  };
  actions.shelve = () => {
    const i = state.display.indexOf(looking);
    if (i >= 0) state.display.splice(i, 1);
    else {
      state.display.push(looking);
      if (state.display.length > 3) state.display.shift();
    }
    save();
    const top = $('weapon-body').scrollTop;
    app.show('weapon');
    $('weapon-body').scrollTop = top;
    app.toast(i >= 0 ? 'Back in the gallery.' : 'Pride of place on the shelf.', 'shelf');
  };

  /* ---------- workshop ---------- */
  actions.workshop = () => app.go('workshop');
  screens.workshop = {
    enter() {
      forgeView(0.4);
      paintPurse();
      $('upgrades').innerHTML = Object.keys(AE.UPGRADES)
        .map((k) => {
          const u = AE.UPGRADES[k],
            own = state.upgrades[k],
            can = state.kb >= u.cost;
          return (
            '<button class="upgrade ' +
            (own ? 'owned' : can ? 'can' : '') +
            '" data-act="buy" data-key="' +
            k +
            '"' +
            (own || !can ? ' disabled' : '') +
            '>' +
            ico(u.icon) +
            '<b>' +
            u.name +
            '</b><small>' +
            u.text +
            '</small><em>' +
            (own ? ico('tick', 'mini') + 'Yours' : kb(u.cost)) +
            '</em></button>'
          );
        })
        .join('');
    }
  };
  actions.buy = (b) => {
    const k = b.dataset.key,
      u = AE.UPGRADES[k];
    if (!u || state.upgrades[k] || state.kb < u.cost) return;
    state.kb -= u.cost;
    state.upgrades[k] = true;
    save();
    A.play('kbuks');
    A.play('fanfare', 1);
    const top = $('s-workshop').querySelector('.body').scrollTop;
    app.show('workshop');
    $('s-workshop').querySelector('.body').scrollTop = top;
    app.toast(u.name + ' is yours. ' + u.text, u.icon);
  };

  /* ---------- start ---------- */
  function start() {
    const got = app.loadSave();
    state = got.state;
    app.lettering($('logo'), 'Anvil', 4, 'steel');
    paintLogo();
    dressForge();
    after(1.5, () => {
      app.show('menu');
      if (got.damaged)
        app.toast('That save was too badly bent to read, so the forge has been set up fresh.', 'hammer');
    });
  }
  // The title: ANVIL in cold steel, EMBER fresh from the fire.
  function paintLogo() {
    const P = AE.pix,
      top = P.lettering(
        'Anvil',
        4,
        ['#ffffff', '#dbe6ee', '#b4c5d2', '#8397a6', '#5c6f80', '#46565f'],
        '#0d0907'
      ),
      and = P.lettering('&', 2, ['#ffe9a0', '#f5c04a', '#b07a1c'], '#0d0907'),
      low = P.lettering(
        'Ember',
        4,
        ['#fffbe0', '#ffe88a', '#ffc23f', '#ff942b', '#f0641c', '#c23a12'],
        '#0d0907'
      );
    const w = Math.max(top.w, low.w),
      p = new P.Pix(w, 78),
      x = (q) => Math.round((w - q.w) / 2);
    p.paste(low, x(low), 46);
    p.paste(top, x(top), 0);
    p.paste(and, x(and), 30);
    for (const s of [-1, 1])
      for (let i = 0; i < 42; i++) {
        const a = Math.round(w / 2 + s * (13 + i));
        if (i < 40) p.rect(a, 37, 1, 2, i % 7 === 6 ? '#8a5a1a' : '#e0a83a');
        p.set(a, 39, '#6b4510');
      }
    for (let y = 0; y < p.h; y++)
      for (let a = 0; a < p.w; a++) {
        // cracks of heat, and a cold gleam
        const c = p.get(a, y);
        if (!c || c === '#0d0907') continue;
        if (y > 46 && Math.abs(P.noise(a / 6, y / 5, 3) - 0.5) < 0.035) p.set(a, y, '#fff6c8');
        if (y < 30 && (a + y * 1.4) % 46 < 4) p.set(a, y, '#ffffff');
      }
    const c = p.canvas(),
      t = $('logo'),
      k = Math.min(2, ($('app').clientWidth - 24) / c.width);
    t.width = c.width;
    t.height = c.height;
    t.getContext('2d').drawImage(c, 0, 0);
    t.style.width = c.width * k + 'px';
    t.style.height = c.height * k + 'px';
    t.setAttribute('aria-label', 'Anvil and Ember');
  }
  // Called when the phone locks or the player switches away.
  const asleep = () => {
    if (app.current === 'stage' && !app.frozen) actions.pause();
  };

  return {
    start,
    save,
    asleep,
    get state() {
      return state;
    },
    set state(v) {
      state = v;
    },
    get st() {
      return st;
    },
    get stageName() {
      return state && state.job && state.job.stage;
    },
    get reveal() {
      return reveal;
    },
    goForge
  };
})();

AE.app.boot();
