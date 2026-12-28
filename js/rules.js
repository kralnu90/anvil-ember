/* ==========================================================================
   Anvil & Ember: the rules.
   Plain sums and decisions with no screens or drawing in here, so it can be
   tested on its own. Everything on screen asks these functions for answers.
   ========================================================================== */
'use strict';

AE.rules = (function () {
  const B = AE.BALANCE;
  const SAVE_VERSION = 1;

  /* ---------- little helpers ---------- */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (list) => list[rnd(list.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const has = (table, key) => Object.prototype.hasOwnProperty.call(table, key);

  // Deals from a shuffled deck kept in the save, so lines don't repeat until all are used.
  function deal(state, deck, size) {
    let left = state.decks[deck];
    if (!Array.isArray(left) || !left.length) {
      const last = state.decks[deck + '!'];
      left = Array.from({ length: size }, (_, i) => i);
      for (let i = left.length - 1; i > 0; i--) {
        const j = rnd(i + 1);
        [left[i], left[j]] = [left[j], left[i]];
      }
      if (size > 1 && left[left.length - 1] === last) left.unshift(left.pop());
    }
    const card = left.pop();
    state.decks[deck] = left;
    state.decks[deck + '!'] = card;
    return card < size ? card : 0;
  }

  /* ---------- ranks and unlocks ---------- */
  function rankOf(rep) {
    let r = 1;
    AE.RANKS.forEach((rank, i) => {
      if (rep >= rank.rep) r = i + 1;
    });
    return r;
  }
  const unlocked = (table, rank) => Object.keys(table).filter((k) => table[k].rank <= rank);

  // What a given rank newly opens up, for the rank-up ceremony.
  function unlocksAt(rank) {
    const out = [];
    const add = (table, kind) =>
      Object.keys(table).forEach((k) => {
        if (table[k].rank === rank) out.push({ kind, key: k, name: table[k].name });
      });
    add(AE.MATERIALS, 'material');
    add(AE.TYPES, 'type');
    add(AE.GEMS, 'gem');
    add(AE.GRIPS, 'grip');
    (AE.RANKS[rank - 1].extra || []).forEach((e) =>
      out.push({ kind: 'extra', key: e.icon, name: e.name, text: e.text })
    );
    return out;
  }

  /* ---------- traits: the one and only judge ---------- */
  // Returns the part that meets the trait ({ part, key, name }) or null.
  function traitMatch(commission, design) {
    if (commission.trial) return { part: 'yours', key: 'yours', name: 'Yours' };
    const trait = commission.trait,
      rule = AE.TRAITS[trait];
    if (!rule || !design) return null;
    if (rule.noGem && design.gem !== 'none') return null;
    const parts = [
      ['material', AE.MATERIALS],
      ['gem', AE.GEMS],
      ['grip', AE.GRIPS]
    ];
    for (const [part, table] of parts) {
      const item = table[design[part]];
      if (item && item.tags.includes(trait)) return { part, key: design[part], name: item.name };
    }
    return null;
  }
  // Would choosing this one option be a reason the trait is met?
  function optionSuits(commission, design, part, key) {
    if (commission.trial) return false;
    const table = part === 'material' ? AE.MATERIALS : part === 'gem' ? AE.GEMS : AE.GRIPS;
    if (!table[key].tags.includes(commission.trait)) return false;
    return !!traitMatch(commission, Object.assign({}, design, { [part]: key }));
  }
  // Traits that can honestly be met with what's unlocked, inside a budget.
  function possibleTraits(rank, budget, type) {
    return Object.keys(AE.TRAITS).filter((t) => {
      const rule = AE.TRAITS[t];
      if (rule.notFor && rule.notFor.includes(type)) return false;
      return [AE.MATERIALS, AE.GEMS, AE.GRIPS].some((table) =>
        unlocked(table, rank).some((k) => table[k].tags.includes(t) && table[k].cost <= budget)
      );
    });
  }

  /* ---------- commissions ---------- */
  function budgetFor(state, type) {
    const base = B.budgetByRank[rankOf(state.rep) - 1] * AE.TYPES[type].pay * (0.88 + Math.random() * 0.28);
    return Math.max(25, Math.round((base * (state.upgrades.sign ? B.signBonus : 1)) / 5) * 5);
  }

  function makeCommission(state) {
    const rank = rankOf(state.rep);
    const onBoard = state.board.filter(Boolean);
    const busy = onBoard.map((c) => c.hero).concat(state.recent);
    const hero = pick(Object.keys(AE.HEROES).filter((h) => !busy.includes(h)));
    const info = AE.HEROES[hero];
    const types = unlocked(AE.TYPES, rank);
    let liked = info.types.filter((t) => types.includes(t));
    if (!liked.length) liked = types;
    const varied = liked.filter((t) => !onBoard.some((c) => c.type === t)); // three different jobs, when we can
    const type = pick(varied.length ? varied : liked);
    const budget = budgetFor(state, type);
    let traits = possibleTraits(rank, budget, type);
    const fresh = traits.filter((t) => !onBoard.some((c) => c.trait === t));
    if (fresh.length) traits = fresh;
    const pool = info.names || AE.NAMES;
    const taken = onBoard.map((c) => c.name);
    const names = pool.filter((n) => !taken.includes(n));
    const trait = pick(traits);
    return {
      id: state.nextId++,
      hero,
      name: names[deal(state, 'name:' + (info.names ? hero : 'any'), pool.length) % names.length],
      seed: rnd(1e9),
      type,
      trait,
      budget,
      line: deal(state, 'line:' + hero, info.lines.length),
      says: deal(state, 'says:' + trait, AE.TRAITS[trait].says.length)
    };
  }

  // The first three faces at the door are always these three.
  function firstBoard(state) {
    const make = (hero, name, type, trait, budget, line, says, seed) => ({
      id: state.nextId++,
      hero,
      name,
      seed,
      type,
      trait,
      budget,
      line,
      says
    });
    return [
      make('squire', 'Pip', 'sword', 'light', 45, 0, 0, 7),
      make('dwarf', 'Brunna', 'axe', 'hefty', 45, 0, 0, 12),
      make('rogue', 'Vesper', 'dagger', 'quiet', 40, 0, 0, 5)
    ];
  }

  // A nearly broke smith always has at least one hero who'd be thrilled with free parts.
  function kindBoard(state) {
    if (state.kb >= 15 || state.board.length < 3) return;
    const free = { material: 'scrap', gem: 'none', grip: 'plain' };
    if (state.board.some((c) => c && traitMatch(c, free))) return;
    const c = state.board[2];
    c.trait = pick(['humble', 'hefty']);
    c.says = deal(state, 'says:' + c.trait, AE.TRAITS[c.trait].says.length);
  }

  const trialCommission = (state, type) => ({
    id: state.nextId++,
    hero: 'hooded',
    name: AE.TRIAL.name,
    seed: 1,
    type: type || 'sword',
    trait: 'yours',
    budget: 0,
    line: 0,
    says: 0,
    trial: true
  });

  function heroName(c) {
    if (c.trial || c.hero === 'hooded') return c.unmasked ? AE.TRIAL.unmasked : AE.TRIAL.name;
    const info = AE.HEROES[c.hero];
    return info.form === 'before' ? info.title + ' ' + c.name : c.name + ' the ' + info.title;
  }

  /* ---------- costs and pay ---------- */
  const partValue = (d) => AE.MATERIALS[d.material].cost + AE.GEMS[d.gem].cost + AE.GRIPS[d.grip].cost;
  function materialCost(state, key) {
    return state.stock[key] > 0 ? 0 : AE.MATERIALS[key].cost;
  }
  function designCost(state, commission, d) {
    if (commission.trial) return 0;
    return materialCost(state, d.material) + AE.GEMS[d.gem].cost + AE.GRIPS[d.grip].cost;
  }

  function payFor(commission, design, grade, matched) {
    if (commission.trial) return { work: B.trialPay[grade], bonus: 0, mats: 0, total: B.trialPay[grade] };
    const g = AE.GRADES[grade];
    const work = Math.round(commission.budget * g.pay);
    const bonus = matched ? Math.round(work * (B.traitPay - 1)) : 0;
    const mats = Math.round(Math.min(partValue(design), commission.budget) * g.mats);
    return { work, bonus, mats, total: work + bonus + mats };
  }

  /* ---------- scoring ---------- */
  function gradeFor(quality) {
    let g = 0;
    AE.GRADES.forEach((grade, i) => {
      if (quality >= grade.min) g = i;
    });
    return g;
  }

  // job = { commission, design, heats[], strikes[], bestCombo, quench, polish[] } with every score 0..1
  function judge(job) {
    const { commission, design } = job;
    const match = traitMatch(commission, design);
    const heat = avg(job.heats),
      hit = avg(job.strikes),
      quench = job.quench || 0,
      polish = avg(job.polish);
    const quality = clamp(
      94 * (0.3 * heat + 0.4 * hit + 0.15 * quench + 0.15 * polish) +
        Math.min(3, (job.bestCombo || 0) * 0.375) +
        (match ? B.traitQuality : 0),
      0,
      100
    );
    const grade = gradeFor(quality);
    const base = AE.TYPES[commission.type].base;
    const parts = [
      AE.MATERIALS[design.material].stats,
      AE.GEMS[design.gem].stats,
      AE.GRIPS[design.grip].stats
    ];
    const sum = (i) => base[i] + parts.reduce((a, s) => a + s[i], 0);
    const stats = [
      sum(0) + 14 * heat + 16 * hit,
      sum(1) + 16 * hit + 14 * polish,
      sum(2) + 10 * quench + 8 * heat + (match ? 12 : 0)
    ].map((v) => clamp(Math.round(v), 1, 100));
    return {
      quality: Math.round(quality),
      grade,
      matched: !!match,
      stats,
      pay: payFor(commission, design, grade, !!match),
      rep: commission.trial ? B.trialRep : AE.GRADES[grade].rep + (match ? B.traitRep : 0)
    };
  }

  /* ---------- timing gauges ---------- */
  // Speed multiplier for every gauge: metal difficulty and Steady Hands.
  function gaugeSpeed(design, settings) {
    return (1 + AE.MATERIALS[design.material].tight) * (settings.steady ? B.steadySpeed : 1);
  }
  const zoneScale = (design) => 1 - AE.MATERIALS[design.material].tight;

  // Zone edges for one heat, as shares of the gauge: cold | warm | perfect | hot
  function heatZones(design, upgrades) {
    const size = (upgrades.bellows ? B.perfectGlowUpgrade : B.perfectGlow) * zoneScale(design);
    const mid = 0.66 + Math.random() * 0.1;
    const from = mid - size / 2,
      to = Math.min(0.9, mid + size / 2);
    return { warm: from * 0.5, perfect: from, hot: to };
  }
  function heatResult(zones, pos) {
    if (pos < zones.warm) return { zone: 'cold', score: 0.15 };
    if (pos < zones.perfect) return { zone: 'warm', score: 0.5 };
    if (pos <= zones.hot) return { zone: 'perfect', score: 1 };
    return { zone: 'hot', score: 0.25 };
  }
  function strikeResult(distance, design) {
    const k = zoneScale(design);
    if (distance <= B.hammerPerfect * k) return { hit: 'perfect', score: 1 };
    if (distance <= B.hammerGood * k) return { hit: 'good', score: 0.6 };
    if (distance <= B.hammerOk * k) return { hit: 'ok', score: 0.35 };
    return { hit: 'off', score: 0.1 };
  }
  function quenchZones(design, upgrades) {
    const size = (upgrades.barrel ? B.quenchZoneUpgrade : B.quenchZone) * zoneScale(design);
    const mid = 0.62 + Math.random() * 0.1;
    return { from: mid - size / 2, to: mid + size / 2 };
  }
  function quenchResult(z, pos) {
    if (pos >= z.from && pos <= z.to) return { zone: 'perfect', score: 1 };
    const off = pos < z.from ? z.from - pos : pos - z.to;
    if (off < 0.1) return { zone: 'good', score: 0.65 };
    return { zone: pos < z.from ? 'calm' : 'steamy', score: 0.3 };
  }
  const polishScore = (age, settings) => (age <= B.polishFresh * (settings.steady ? 2 : 1) ? 1 : 0.6);

  /* ---------- finishing a job ---------- */
  // Moves a judged job into the gallery and pays out. Returns the gallery entry.
  function commit(state, job) {
    const { commission: c, design: d, result: r } = job;
    const weapon = {
      id: state.nextId++,
      name: job.name,
      type: c.type,
      material: d.material,
      gem: d.gem,
      grip: d.grip,
      grade: r.grade,
      stats: r.stats,
      hero: c.hero,
      heroName: c.name,
      seed: c.seed,
      trait: c.trait,
      matched: r.matched,
      pay: r.pay.total,
      says: job.reaction,
      tale: '',
      gift: '',
      trial: !!c.trial
    };
    state.gallery.push(weapon);
    state.kb += r.pay.total;
    state.rep += r.rep;
    state.done += 1;
    state.earned += r.pay.total;
    state.grades[r.grade] += 1;
    const [lo, hi] = B.returnAfter;
    state.returns.push({ weapon: weapon.id, due: state.done + lo + rnd(hi - lo + 1) });
    if (c.trial) {
      state.trial = 'done';
    } else {
      state.recent.push(c.hero);
      while (state.recent.length > 4) state.recent.shift();
      const slot = state.board.findIndex((b) => b && b.id === c.id);
      if (slot >= 0) {
        state.board[slot] = null;
        state.board[slot] = makeCommission(state);
      }
    }
    state.job = null;
    return weapon;
  }

  function reactionFor(state, commission, result) {
    if (commission.trial) return AE.TRIAL.react[result.grade];
    const side = result.matched ? 'yes' : 'no';
    const lines = AE.REACTIONS[result.grade][side];
    const type = AE.TYPES[commission.type],
      trait = AE.TRAITS[commission.trait];
    return lines[deal(state, 'react:' + result.grade + side, lines.length)]
      .replace(/\{type\}/g, type.name.toLowerCase())
      .replace(/\{a\}/g, type.a)
      .replace(/\{adj\}/g, trait.adj);
  }

  /* ---------- heroes coming back ---------- */
  const shortName = (full) => full.split(',')[0].split(' of the ')[0];

  // Sets up the next visit if somebody is due. The gift is decided once and saved,
  // so closing the game mid-visit can't lose it or pay it twice.
  function nextVisit(state) {
    if (state.visit) return state.visit;
    const i = state.returns.findIndex((r) => state.done >= r.due);
    if (i < 0) return null;
    const w = state.gallery.find((g) => g.id === state.returns[i].weapon);
    if (!w) {
      state.returns.splice(i, 1);
      return nextVisit(state);
    }
    let tale;
    if (w.trial) tale = AE.TRIAL.tale;
    else {
      const ok = AE.TALES.map((t, n) => n).filter((n) => {
        const t = AE.TALES[n];
        return (!t.type || t.type === w.type) && (!t.hero || t.hero === w.hero);
      });
      const least = Math.min(...ok.map((n) => state.told[n] || 0));
      const n = pick(ok.filter((k) => (state.told[k] || 0) === least));
      state.told[n] = (state.told[n] || 0) + 1;
      tale = AE.TALES[n].t;
    }
    const metals = unlocked(AE.MATERIALS, rankOf(state.rep)).filter((m) => m !== 'scrap');
    const gift =
      Math.random() < B.giftChance
        ? { material: metals[Math.floor(Math.pow(Math.random(), 1.4) * metals.length)] }
        : { kb: Math.max(5, Math.round(w.pay * (0.08 + w.stats[2] * 0.0022))) };
    state.visit = { weapon: w.id, tale: tale.replace(/\{w\}/g, shortName(w.name)), gift };
    return state.visit;
  }
  function finishVisit(state) {
    const v = state.visit;
    if (!v) return;
    const w = state.gallery.find((g) => g.id === v.weapon);
    if (w) {
      w.tale = v.tale;
      w.gift = giftText(v.gift);
    }
    applyGift(state, v.gift);
    state.returns = state.returns.filter((r) => r.weapon !== v.weapon);
    state.visit = null;
  }
  function applyGift(state, gift) {
    if (gift.material) state.stock[gift.material] = (state.stock[gift.material] || 0) + 1;
    if (gift.kb) {
      state.kb += gift.kb;
      state.earned += gift.kb;
    }
  }
  const giftText = (gift) => (gift.material ? AE.MATERIALS[gift.material].name : gift.kb + ' Kb');

  /* ---------- the cat ---------- */
  const cheapestMetal = (rank) =>
    Math.min(
      ...unlocked(AE.MATERIALS, rank)
        .filter((m) => m !== 'scrap')
        .map((m) => AE.MATERIALS[m].cost)
    );
  function isBroke(state) {
    return state.kb < cheapestMetal(rankOf(state.rep)) && !Object.values(state.stock).some((n) => n > 0);
  }
  // Called whenever you walk back to the board. Returns { text, gift } or null.
  // One lucky look round per job, plus a guaranteed find if you're ever broke.
  function catFind(state) {
    const broke = isBroke(state) && state.catBroke !== state.done;
    if (broke) {
      state.catBroke = state.done;
    } else {
      if (state.catLast >= state.done) return null;
      state.catLast = state.done;
      if (Math.random() >= (state.upgrades.catbed ? B.catChanceBed : B.catChance)) return null;
    }
    const rank = rankOf(state.rep);
    const metals = unlocked(AE.MATERIALS, rank).filter((m) => m !== 'scrap');
    const roll = Math.random();
    let find;
    if (broke) {
      find = { gift: { material: 'copper' }, text: AE.CAT.broke.replace('{n}', 'a piece of Copper') };
    } else if (roll < 0.4) {
      const m = metals[Math.floor(Math.pow(Math.random(), 1.8) * metals.length)];
      find = {
        gift: { material: m },
        text: AE.CAT.material.replace('{n}', 'a piece of ' + AE.MATERIALS[m].name)
      };
    } else if (roll < 0.7) {
      const n = 5 + rnd(6) + rank * 3;
      find = { gift: { kb: n }, text: AE.CAT.kb.replace('{n}', n + ' K-Buks') };
    } else {
      const [thing, worth] = pick(AE.CAT.finds);
      find = { gift: { kb: worth + rank }, text: AE.CAT.thing.replace('{n}', thing) };
    }
    applyGift(state, find.gift);
    return find;
  }

  const trialReady = (state) =>
    state.trial !== 'done' && rankOf(state.rep) >= B.trialRank && state.done >= B.trialDone;
  const refreshFee = (state) => B.refreshFee[rankOf(state.rep) - 1];

  /* ---------- weapon names ---------- */
  function nameWeapon(c) {
    const P = AE.NAME_PARTS;
    let front, back;
    do {
      front = pick(P.front);
      back = Math.random() < 0.25 ? pick(P.backByType[c.type]) : pick(P.back);
    } while (
      front.toLowerCase() === back ||
      front.slice(-1).toLowerCase() === back[0] ||
      (front === 'Bright' && back === 'light') ||
      (front === 'Lantern' && back === 'light')
    );
    const first = front + back;
    const roll = Math.random();
    if (c.trial || roll < 0.5) {
      const info = AE.HEROES[c.hero];
      const owner = c.trial
        ? 'the Smith'
        : info.form === 'before'
          ? heroName(c)
          : Math.random() < 0.6
            ? 'the ' + info.title
            : c.name;
      return first + ', ' + owner + "'s " + pick(P.noun);
    }
    if (roll < 0.75) {
      const place = pick(P.place);
      return first + ' of the ' + pick(P.adj) + ' ' + place;
    }
    return first + ', ' + pick(P.epithet);
  }
  // Tidies a name: no control characters, sensible length. Players get 32 letters; made-up names can run longer.
  const cleanName = (text, max) =>
    String(text)
      .replace(/[\u0000-\u001f\u007f<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max || 32);

  /* ---------- saves ---------- */
  function newSave() {
    const state = {
      v: SAVE_VERSION,
      kb: B.startKb,
      rep: 0,
      done: 0,
      earned: 0,
      rankSeen: 1,
      nextId: 1,
      board: [],
      stock: {},
      upgrades: {},
      gallery: [],
      display: [],
      returns: [],
      visit: null,
      job: null,
      trial: 'none',
      recent: [],
      told: {},
      decks: {},
      grades: [0, 0, 0, 0, 0],
      catLast: 0,
      catBroke: -1,
      intro: false
    };
    state.board = firstBoard(state);
    return state;
  }

  const num = (v, lo, hi, or) => (typeof v === 'number' && isFinite(v) ? clamp(Math.floor(v), lo, hi) : or);
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const list = (v) => (Array.isArray(v) ? v : []);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

  function cleanCommission(c) {
    c = obj(c);
    const trial = c.trial === true;
    if (!trial && !has(AE.HEROES, c.hero)) return null;
    if (!has(AE.TYPES, c.type) || (!trial && !has(AE.TRAITS, c.trait))) return null;
    const out = {
      id: num(c.id, 1, 1e9, 1),
      hero: trial ? 'hooded' : c.hero,
      name: str(c.name, 24) || 'Pip',
      seed: num(c.seed, 0, 1e9, 1),
      type: c.type,
      trait: trial ? 'yours' : c.trait,
      budget: num(c.budget, 0, 5000, 40),
      line: trial ? 0 : num(c.line, 0, AE.HEROES[c.hero].lines.length - 1, 0),
      says: trial ? 0 : num(c.says, 0, AE.TRAITS[c.trait].says.length - 1, 0)
    };
    if (trial) out.trial = true;
    return out;
  }
  function cleanDesign(d) {
    d = obj(d);
    return has(AE.MATERIALS, d.material) && has(AE.GEMS, d.gem) && has(AE.GRIPS, d.grip)
      ? { material: d.material, gem: d.gem, grip: d.grip }
      : null;
  }
  const score = (v) => (typeof v === 'number' && isFinite(v) ? clamp(v, 0, 1) : 0.5);
  // Which step a half-made weapon is really on. The scores decide, never the saved label.
  function stageFor(job) {
    if (job.heats.length < B.heats) return 'heat';
    if (job.strikes.length < B.strikes) return 'hammer';
    if (job.quench == null) return 'quench';
    return job.polish.length < B.spots ? 'polish' : 'reveal';
  }
  function cleanJob(j) {
    if (!j) return null;
    j = obj(j);
    const commission = cleanCommission(j.commission),
      design = cleanDesign(j.design);
    if (!commission || !design) return null;
    const job = {
      commission,
      design,
      stage: 'heat',
      heats: list(j.heats).slice(0, B.heats).map(score),
      strikes: list(j.strikes).slice(0, B.strikes).map(score),
      bestCombo: num(j.bestCombo, 0, B.strikes, 0),
      combo: num(j.combo, 0, B.strikes, 0),
      quench: j.quench == null ? null : score(j.quench),
      polish: list(j.polish).slice(0, B.spots).map(score),
      name: cleanName(j.name || '', 90),
      reaction: str(j.reaction, 300),
      result: null
    };
    job.stage = stageFor(job);
    return job;
  }
  function cleanWeapon(w) {
    w = obj(w);
    if (!has(AE.TYPES, w.type) || !cleanDesign(w)) return null;
    const trial = w.trial === true;
    if (!trial && !has(AE.HEROES, w.hero)) return null;
    const stats = list(w.stats);
    return {
      id: num(w.id, 1, 1e9, 0),
      name: cleanName(w.name || '', 90) || 'A Good Try',
      type: w.type,
      material: w.material,
      gem: w.gem,
      grip: w.grip,
      grade: num(w.grade, 0, 4, 0),
      stats: [0, 1, 2].map((i) => num(stats[i], 1, 100, 20)),
      hero: trial ? 'hooded' : w.hero,
      heroName: str(w.heroName, 24) || 'Pip',
      seed: num(w.seed, 0, 1e9, 1),
      trait: str(w.trait, 12),
      matched: w.matched === true,
      pay: num(w.pay, 0, 1e6, 0),
      says: str(w.says, 300),
      tale: str(w.tale, 500),
      gift: str(w.gift, 40),
      trial
    };
  }

  // Turns whatever was in storage into a safe, complete save. Bad pieces are
  // dropped or mended one by one, so one broken field never costs the lot.
  function cleanSave(raw) {
    const s = newSave();
    raw = obj(raw);
    s.kb = num(raw.kb, 0, 1e9, s.kb);
    s.rep = num(raw.rep, 0, 1e9, 0);
    s.done = num(raw.done, 0, 1e9, 0);
    s.earned = num(raw.earned, 0, 1e9, 0);
    s.intro = raw.intro === true;
    s.catLast = num(raw.catLast, 0, 1e9, 0);
    s.catBroke = num(raw.catBroke, -1, 1e9, -1);
    const seen = new Set();
    s.gallery = list(raw.gallery)
      .map(cleanWeapon)
      .filter((w) => w && w.id && !seen.has(w.id) && seen.add(w.id));
    s.display = list(raw.display)
      .filter((id) => seen.has(id))
      .slice(0, 3);
    s.grades = [0, 1, 2, 3, 4].map((i) => num(list(raw.grades)[i], 0, 1e9, 0));
    Object.keys(AE.MATERIALS).forEach((m) => {
      const n = num(obj(raw.stock)[m], 0, 9999, 0);
      if (n && m !== 'scrap') s.stock[m] = n;
    });
    Object.keys(AE.UPGRADES).forEach((u) => {
      if (obj(raw.upgrades)[u] === true) s.upgrades[u] = true;
    });
    s.returns = list(raw.returns)
      .map(obj)
      .filter((r) => seen.has(r.weapon))
      .map((r) => ({ weapon: r.weapon, due: num(r.due, 0, 1e9, s.done) }));
    s.recent = list(raw.recent)
      .filter((h) => has(AE.HEROES, h))
      .slice(-4);
    Object.keys(obj(raw.told)).forEach((k) => {
      if (AE.TALES[k]) s.told[k] = num(raw.told[k], 0, 1e6, 0);
    });
    Object.keys(obj(raw.decks)).forEach((k) => {
      const d = raw.decks[k];
      if (Array.isArray(d)) s.decks[k] = d.filter((n) => Number.isInteger(n) && n >= 0);
      else if (Number.isInteger(d)) s.decks[k] = d;
    });
    s.trial = raw.trial === 'done' || raw.trial === 'met' ? raw.trial : 'none';
    s.rankSeen = num(raw.rankSeen, 1, rankOf(s.rep), rankOf(s.rep));
    const board = list(raw.board)
      .map(cleanCommission)
      .filter((c) => c && !c.trial)
      .slice(0, 3);
    s.job = cleanJob(raw.job);
    const ids = [s.nextId, num(raw.nextId, 1, 1e9, 1)].concat(
      s.gallery.map((w) => w.id + 1),
      board.map((c) => c.id + 1),
      s.job ? s.job.commission.id + 1 : 1
    );
    s.nextId = Math.max(...ids);
    if (Array.isArray(raw.board)) {
      s.board = board;
      while (s.board.length < 3) s.board.push(makeCommission(s));
    }
    const v = obj(raw.visit);
    const gift = obj(v.gift);
    if (seen.has(v.weapon) && s.returns.some((r) => r.weapon === v.weapon) && typeof v.tale === 'string') {
      s.visit = {
        weapon: v.weapon,
        tale: str(v.tale, 500),
        gift: has(AE.MATERIALS, gift.material) ? { material: gift.material } : { kb: num(gift.kb, 1, 1e6, 5) }
      };
    }
    return s;
  }

  return {
    SAVE_VERSION,
    rnd,
    pick,
    clamp,
    deal,
    rankOf,
    unlocked,
    unlocksAt,
    traitMatch,
    optionSuits,
    possibleTraits,
    makeCommission,
    kindBoard,
    trialCommission,
    heroName,
    partValue,
    designCost,
    payFor,
    gradeFor,
    judge,
    gaugeSpeed,
    heatZones,
    heatResult,
    strikeResult,
    quenchZones,
    quenchResult,
    polishScore,
    commit,
    reactionFor,
    nextVisit,
    finishVisit,
    giftText,
    catFind,
    isBroke,
    trialReady,
    refreshFee,
    nameWeapon,
    cleanName,
    shortName,
    stageFor,
    newSave,
    cleanSave
  };
})();
