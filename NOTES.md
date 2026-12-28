# Anvil & Ember: handover notes

A cosy forge game from Kralnu Games. You're the village smith. Heroes bring commissions, you choose
the parts, heat, hammer, quench and polish, then present the weapon in a small ceremony. A few jobs
later the hero comes back with a tale about it. There is no way to lose.

**Version:** 1.0.0
**Who worked on it:** Kris (ideas, design, testing), Claude by Anthropic (built it), Muse by Meta (producer).
**Cost to run:** nothing. No ads, purchases, accounts, server, analytics or keys.

## Playing it

It's plain HTML, CSS and JavaScript with no build step. Double-clicking `index.html` works for a quick look.
Installing, offline play and update checks only work from a website, such as GitHub Pages
(repo Settings, then Pages, then deploy from the `main` branch, root folder).

## Where everything is

| File | What it does |
| --- | --- |
| `js/data.js` | **Every word and every number.** Jokes, heroes, tales, prices, ranks, balance, version |
| `js/rules.js` | The sums and decisions: trait matching, grades, pay, returns, the cat, saves. No screens |
| `js/pix.js` | The pixel toolbox all the art is drawn with, plus the title lettering |
| `js/weapons.js` | Weapon art, worked out from type, metal, core gem, grip and grade |
| `js/heroes.js` | The fifteen hero portraits, the Hooded Knight and the Old Smith |
| `js/icons.js` | Icons, drawn as text you can edit: one letter is one pixel |
| `js/scene.js` | The animated picture behind every screen, from the forge to the final dawn |
| `js/audio.js` | Every sound and all the music, made with WebAudio |
| `js/app.js` | The shell: screens, buttons, settings, pop-ups, saving, installing, updating |
| `js/game.js` | What happens on each screen |
| `sw.js` | Offline support. The version is part of its cache name |
| `tests/check.js` | A quick health check. Run `node tests/check.js` after changing data or rules |
| `tools/make-icons.html` | Redraws the app icons, only needed if the icon changes |

## Things worth knowing

- **Trait hints can't lie.** `traitMatch` in `rules.js` decides the hint, the tick, the grade bonus and the pay.
  To change what counts as "light" or "lucky", change the `tags` in `data.js` and all four follow.
- **Pay is safe by design.** A hero always covers your materials up to their budget, then pays for the work on top.
  Scrap iron, no core and plain wood are always free, so nobody can get stuck.
- **Saves** live in the browser under `anvil-ember-save`, with settings under `anvil-ember-settings`.
  Loading mends or drops bad pieces one at a time. A save that can't be read at all is set aside
  under `anvil-ember-save-damaged` and a fresh forge opens. If the save format ever changes,
  raise `SAVE_VERSION` in `rules.js` and convert old saves in `cleanSave`.
- **A half-made weapon is saved too.** Closing the game mid-forge picks up at the same heat, strike or sparkle.
- **Sharing a website with other games:** updating only ever clears caches that start with `anvil-ember-`.

## Releasing a new version

1. Change `AE.VERSION` at the top of `js/data.js`, and add a What's New entry just below it.
2. Put the same number in `version.json`.
3. Run `node tests/check.js`. It fails if the numbers don't match.
4. If you add a file, add it to the list in `sw.js` as well. The check catches this too.
5. Push. Players see "A new version is available" on the main menu.
6. Post the news on the hub and refresh the game's card.

## What's in v1.0.0

- The whole loop: board, design, three heats, eight strikes, quench, five sparkles, reveal, payment.
- 15 heroes, 122 names, 93 request lines, 40 reactions, 49 return tales, 11 traits.
- 6 weapon types, 7 metals, 6 core gems, 6 grips, 5 grades, 8 ranks, 6 upgrades.
- Gallery with a display shelf, returning heroes, Cinder the cat.
- The Master Trial, an ending with credits, and endless play afterwards.
- Steady Hands, Reduce Motion, Large Text, keyboard play, offline play, install and in-game updates.

## Known limits

- Tested in Chrome on a computer at phone sizes, with touch, slow-processor and offline simulation.
  Not yet played on a real iPhone or Android phone, or in Safari or Firefox.
- The music and sounds were recorded and measured (right notes, no crackle), but nobody has judged them by ear yet.
- Once all six upgrades are bought, K-Buks have little left to do except buy better materials.
- On phones around 320 pixels wide, or with Large Text on a small phone, some lists scroll.
- It's a portrait game. A phone held sideways is asked to turn upright.
