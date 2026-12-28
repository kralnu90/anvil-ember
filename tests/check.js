/* ==========================================================================
   Quick health check for the words, numbers and rules. No browser needed.
   After changing anything in js/data.js or js/rules.js, run:

       node tests/check.js

   It counts the content, proves the hints never lie, plays hundreds of whole
   careers at different skill levels, and feeds the save loader rubbish.
   ========================================================================== */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const root = path.join(__dirname, '..');
const box = { console };
box.globalThis = box;
vm.createContext(box);
for (const f of ['js/data.js', 'js/rules.js'])
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f });
const AE = box.AE,
  R = AE.rules,
  B = AE.BALANCE;
let failed = 0;
const check = (ok, what, detail) => {
  if (!ok) failed++;
  console.log((ok ? 'ok    ' : 'FAIL  ') + what + (detail === undefined ? '' : '  (' + detail + ')'));
};
const size = (o) => Object.keys(o).length,
  uniq = (a) => new Set(a).size;

/* ---------- 1. is it all there? ---------- */
const heroes = Object.values(AE.HEROES),
  names = uniq(AE.NAMES.concat(...heroes.map((h) => h.names || [])));
check(heroes.length >= 12, 'at least 12 heroes', heroes.length);
check(names >= 40, 'at least 40 names', names);
check(
  heroes.reduce((a, h) => a + h.lines.length, 0) >= 30,
  'at least 30 commission lines',
  heroes.reduce((a, h) => a + h.lines.length, 0) +
    ' plus ' +
    Object.values(AE.TRAITS).reduce((a, t) => a + t.says.length, 0) +
    ' trait requests'
);
check(
  AE.REACTIONS.reduce((a, r) => a + r.yes.length + r.no.length, 0) >= 24,
  'at least 24 reactions',
  AE.REACTIONS.reduce((a, r) => a + r.yes.length + r.no.length, 0)
);
check(
  AE.TALES.length >= 20 && uniq(AE.TALES.map((t) => t.t)) === AE.TALES.length,
  'at least 20 tales, all different',
  AE.TALES.length
);
check(size(AE.TRAITS) >= 8, 'at least 8 traits', size(AE.TRAITS));
check(
  size(AE.MATERIALS) === 7 &&
    size(AE.TYPES) === 6 &&
    size(AE.GEMS) === 7 &&
    size(AE.UPGRADES) === 6 &&
    AE.RANKS.length === 8,
  '7 metals, 6 weapons, 6 gems (and none), 6 upgrades, 8 ranks'
);
for (const k of ['front', 'back', 'noun', 'adj', 'place', 'epithet'])
  check(
    uniq(AE.NAME_PARTS[k]) >= 24 && uniq(AE.NAME_PARTS[k]) === AE.NAME_PARTS[k].length,
    'name parts: ' + k,
    AE.NAME_PARTS[k].length
  );
check(
  AE.VERSION === JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version &&
    AE.VERSION === AE.WHATS_NEW[0].version,
  'version number matches everywhere',
  AE.VERSION
);

/* ---------- 2. the hint never lies ---------- */
let designs = 0,
  lies = 0,
  unmet = 0;
for (let rank = 1; rank <= 8; rank++)
  for (const type of R.unlocked(AE.TYPES, rank))
    for (const trait of R.possibleTraits(rank, Math.max(25, B.budgetByRank[rank - 1] * 0.8), type)) {
      const c = { trait, type, budget: 100 };
      let any = false;
      for (const material of R.unlocked(AE.MATERIALS, rank))
        for (const gem of R.unlocked(AE.GEMS, rank))
          for (const grip of R.unlocked(AE.GRIPS, rank)) {
            const d = { material, gem, grip },
              hint = !!R.traitMatch(c, d),
              job = {
                commission: c,
                design: d,
                heats: [1],
                strikes: [1],
                polish: [1],
                quench: 1,
                bestCombo: 0
              };
            const tagged =
              [AE.MATERIALS[material], AE.GEMS[gem], AE.GRIPS[grip]].some((x) => x.tags.includes(trait)) &&
              !(AE.TRAITS[trait].noGem && gem !== 'none');
            designs++;
            if (hint) any = true;
            if (hint !== tagged || hint !== R.judge(job).matched || hint !== R.judge(job).pay.bonus > 0)
              lies++;
            for (const part of ['material', 'gem', 'grip'])
              if (R.optionSuits(c, d, part, d[part]) && !hint) lies++;
          }
      if (!any) unmet++;
    }
check(lies === 0, 'hint, tags, judging and pay always agree', designs.toLocaleString() + ' designs');
check(unmet === 0, 'every trait a hero can ask for can be met');

/* ---------- 3. nobody can get stuck ---------- */
const gauss = () => {
  let u = 0;
  while (!u) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
};
const SKILL = { tapping: null, beginner: [0.11, 0.03], steady: [0.065, 0.02], expert: [0.035, 0.01] }; // timing error in seconds: spread, lateness
function forge(st, c, d, skill) {
  const e = SKILL[skill],
    miss = (sweep) => (gauss() * e[0] + e[1]) / sweep,
    job = { commission: c, design: d, heats: [], strikes: [], polish: [], bestCombo: 0 };
  let combo = 0;
  while (job.heats.length < B.heats) {
    const z = R.heatZones(d, st.upgrades);
    job.heats.push(
      R.heatResult(z, e ? R.clamp((z.perfect + z.hot) / 2 + miss(B.heatSweep), 0, 1) : Math.random()).score
    );
  }
  while (job.strikes.length < B.strikes) {
    const r = R.strikeResult(
      e ? Math.abs(miss(B.hammerSweep)) : Math.abs(Math.random() - 0.1 - Math.random() * 0.8),
      d
    );
    job.strikes.push(r.score);
    combo = r.hit === 'perfect' || r.hit === 'good' ? combo + 1 : 0;
    job.bestCombo = Math.max(job.bestCombo, combo);
  }
  const z = R.quenchZones(d, st.upgrades);
  job.quench = R.quenchResult(
    z,
    e ? R.clamp((z.from + z.to) / 2 + miss(B.quenchSweep), 0, 1) : Math.random()
  ).score;
  while (job.polish.length < B.spots) job.polish.push(e || Math.random() < 0.5 ? 1 : 0.6);
  job.result = R.judge(job);
  job.name = R.nameWeapon(c);
  job.reaction = R.reactionFor(st, c, job.result);
  return job;
}
function career(skill, jobs, spend) {
  const st = R.newSave(),
    log = { trial: 0, minKb: 1e9, loss: 0, tales: 0, rank5: 0, upgrades: 0, kb3: 0, grades: [0, 0, 0, 0, 0] };
  for (let n = 1; n <= jobs; n++) {
    while (R.nextVisit(st)) {
      R.finishVisit(st);
      log.tales++;
    }
    if (spend) {
      st.kb = 0;
      st.stock = {};
    }
    const before = R.isBroke(st),
      find = R.catFind(st);
    if (before && !find) throw new Error('broke and the cat did nothing');
    R.kindBoard(st);
    const c = R.trialReady(st) ? R.trialCommission(st, 'sword') : st.board[R.rnd(3)],
      rank = R.rankOf(st.rep);
    let best = null;
    for (const material of R.unlocked(AE.MATERIALS, rank))
      for (const gem of R.unlocked(AE.GEMS, rank))
        for (const grip of R.unlocked(AE.GRIPS, rank)) {
          const d = { material, gem, grip },
            cost = R.designCost(st, c, d);
          if (cost > st.kb || (!c.trial && R.partValue(d) > c.budget)) continue;
          const worth = SKILL[skill] ? (R.traitMatch(c, d) ? 1e4 : 0) + R.partValue(d) : Math.random();
          if (!best || worth > best.worth) best = { d, cost, worth };
        }
    if (!best) throw new Error('no design could be afforded'); // this would be a soft-lock
    const start = st.kb;
    st.kb -= best.cost;
    if (!c.trial && st.stock[best.d.material] > 0) st.stock[best.d.material]--;
    const job = forge(st, c, best.d, skill);
    R.commit(st, job);
    log.grades[job.result.grade]++;
    if (st.kb <= start) log.loss++;
    if (c.trial) log.trial = n;
    if (n === 3) log.kb3 = st.kb;
    if (!log.rank5 && R.rankOf(st.rep) >= 5) log.rank5 = n;
    const next = Object.keys(AE.UPGRADES)
      .filter((u) => !st.upgrades[u])
      .sort((a, b) => AE.UPGRADES[a].cost - AE.UPGRADES[b].cost)[0];
    if (!spend && next && st.kb >= AE.UPGRADES[next].cost) {
      st.kb -= AE.UPGRADES[next].cost;
      st.upgrades[next] = true;
      if (size(st.upgrades) === 6) log.upgrades = n;
    }
    log.minKb = Math.min(log.minKb, st.kb);
    if (st.board.length !== 3 || st.board.some((b) => !b)) throw new Error('a gap on the board');
    if (n % 10 === 0) {
      const copy = R.cleanSave(JSON.parse(JSON.stringify(st)));
      if (
        JSON.stringify(copy) !== JSON.stringify(R.cleanSave(JSON.parse(JSON.stringify(copy)))) ||
        copy.kb !== st.kb ||
        copy.gallery.length !== st.gallery.length ||
        copy.returns.length !== st.returns.length
      )
        throw new Error('save did not survive a round trip');
    }
  }
  return log;
}
const mean = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
for (const skill of Object.keys(SKILL)) {
  const runs = Array.from({ length: 60 }, () => career(skill, 60)),
    total = runs.length * 60;
  check(
    runs.every((r) => r.trial > 0 && r.loss === 0 && r.minKb >= 0),
    skill.padEnd(8) + ' always reaches the Master Trial and never loses K-Buks on a job',
    'Kb after 3 jobs ' +
      mean(runs.map((r) => r.kb3)) +
      ', Forge Master at job ' +
      mean(runs.map((r) => r.rank5)) +
      ', trial at ' +
      mean(runs.map((r) => r.trial)) +
      ', all upgrades by ' +
      mean(runs.map((r) => r.upgrades || 60)) +
      ', grades % ' +
      [0, 1, 2, 3, 4]
        .map((g) => Math.round((100 * runs.reduce((a, r) => a + r.grades[g], 0)) / total))
        .join('/')
  );
}
let broke = true;
try {
  for (let i = 0; i < 40; i++) career('tapping', 40, true);
} catch (e) {
  broke = e.message;
}
check(
  broke === true,
  'robbed back to 0 Kb before every job, the forge still runs',
  broke === true ? '1,600 jobs' : broke
);

/* ---------- 4. saves can take a beating ---------- */
const good = (() => {
  const s = R.newSave();
  s.intro = true;
  for (let i = 0; i < 12; i++) {
    const c = s.board[0];
    R.commit(s, forge(s, c, { material: 'copper', gem: 'ruby', grip: 'linen' }, 'steady'));
    while (R.nextVisit(s)) R.finishVisit(s);
  }
  s.job = Object.assign(forge(s, s.board[1], { material: 'scrap', gem: 'none', grip: 'plain' }, 'steady'), {
    stage: 'hammer',
    strikes: [1, 0.6]
  });
  return JSON.parse(JSON.stringify(s));
})();
const junk = [
  null,
  undefined,
  NaN,
  Infinity,
  -5,
  1e99,
  '',
  'x',
  '<b>',
  [],
  {},
  [null],
  [[]],
  true,
  { v: 99 },
  () => 1
];
let crashes = 0,
  rounds = 0;
const usable = (s) => {
  if (s.board.length !== 3) throw new Error('board');
  if (!(s.kb >= 0)) throw new Error('kb');
  if (s.job && s.job.stage === 'reveal') R.judge(s.job);
  while (R.nextVisit(s)) R.finishVisit(s);
  R.catFind(s);
  R.kindBoard(s);
  const j = forge(s, s.board[2], { material: 'scrap', gem: 'none', grip: 'plain' }, 'steady');
  R.commit(s, j);
  JSON.stringify(s);
};
const attempt = (raw) => {
  rounds++;
  try {
    usable(R.cleanSave(raw));
  } catch (e) {
    crashes++;
    console.log('      ', e.message, JSON.stringify(raw).slice(0, 120));
  }
};
for (const j of junk) attempt(j);
for (const key of Object.keys(good))
  for (const j of junk) {
    attempt(Object.assign({}, good, { [key]: j }));
  }
for (let i = 0; i < 1500; i++) {
  // break something somewhere deep inside
  const s = JSON.parse(JSON.stringify(good));
  let o = s;
  for (let d = 0; d < 1 + R.rnd(5); d++) {
    const ks = Object.keys(o);
    if (!ks.length) break;
    const k = R.pick(ks);
    if (d > 3 || typeof o[k] !== 'object' || !o[k] || Math.random() < 0.2) {
      if (Math.random() < 0.3) delete o[k];
      else o[k] = R.pick(junk);
      break;
    }
    o = o[k];
  }
  attempt(s);
}
check(
  crashes === 0,
  'damaged saves always load into a playable game',
  rounds.toLocaleString() + ' broken saves'
);
const kept = R.cleanSave(JSON.parse(JSON.stringify(good)));
check(
  kept.kb === good.kb &&
    kept.gallery.length === 12 &&
    kept.job &&
    kept.job.strikes.length === 2 &&
    kept.job.stage === 'hammer',
  'a healthy save comes back whole, half-made weapon included'
);

/* ---------- 5. leftovers ---------- */
const files = ['index.html', 'style.css', 'sw.js', 'manifest.json'].concat(
  fs.readdirSync(path.join(root, 'js')).map((f) => 'js/' + f)
);
const words = new RegExp(
  ['TO' + 'DO', 'FIX' + 'ME', 'lorem', 'place' + 'holder', '\\bst' + 'ub\\b', 'coming soon'].join('|'),
  'i'
);
const found = files.filter((f) => words.test(fs.readFileSync(path.join(root, f), 'utf8')));
check(found.length === 0, 'no unfinished bits left in the code', found.join(', ') || files.length + ' files');
const shell = fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
  worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
check(
  [...shell.matchAll(/(?:src|href)="((?:js|icons)\/[^"]+|style\.css|manifest\.json)"/g)].every(
    (m) => worker.includes("'" + m[1] + "'") && fs.existsSync(path.join(root, m[1]))
  ),
  'everything the page needs is saved for offline play'
);

console.log(
  failed
    ? '\n' + failed + ' problem' + (failed > 1 ? 's' : '') + ' to look at.'
    : '\nAll good. The forge is safe to open.'
);
process.exit(failed ? 1 : 0);
