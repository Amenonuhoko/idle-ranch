// Run by `npm test` (node strips the types). Fails loudly if the economy maths or save parsing breaks.
import assert from 'node:assert/strict';
import { buy, bulkCost, maxAffordable, milestoneMult, newState, offlineGain, totalIncome, unitCost, type Config, type Producer } from '../src/game/economy.ts';
import { autoHarvest, buyPlot, cropRate, isRipe, plant, plotCost, plotsRate, progress, tapHarvest, TAP_BONUS, type Crop } from '../src/game/crops.ts';
import { addXp, isUnlocked, levelOf, plotCap, recordHarvest, xpForLevel } from '../src/game/progress.ts';
import { claimGoal, ensureGoals, newGoal, progressOf, targetFor, textOf, tickGoals, type GoalTpl } from '../src/game/goals.ts';
import { discover, isDiscovered, syncOwned, type Species } from '../src/game/book.ts';
import { canPair, eggLeftMs, hatch, outcome, ownedCount, partners, startEgg, type BreedCfg } from '../src/game/breeding.ts';
import { achievementStat, checkAchievements, type Achievement } from '../src/game/achievements.ts';
import { claimDaily, dayBefore, dayKey, giftCoins, isDue, nextStreak } from '../src/game/daily.ts';
import { alreadyPlaying, currentStep, STEPS } from '../src/game/tutorial.ts';
import { fmt, fmtDuration } from '../src/game/format.ts';
import { parseSave } from '../src/game/save.ts';

const ps: Producer[] = [
  { id: 'a', name: 'A', kind: 'slime', baseCost: 10, baseIncome: 0.2, growth: 1.12, start: 1 },
  { id: 'b', name: 'B', kind: 'dragon', baseCost: 110, baseIncome: 2, growth: 1.12 },
];
const cfg: Config = { startCoins: 15, offlineCapHours: 12, offlineEfficiency: 1 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

// cost grows geometrically, bulk cost equals the sum of unit costs
near(unitCost(ps[0], 0), 10);
near(unitCost(ps[0], 2), 10 * 1.12 ** 2);
let sum = 0;
for (let i = 3; i < 13; i++) sum += unitCost(ps[0], i);
near(bulkCost(ps[0], 3, 10), sum);

// maxAffordable is the largest k with bulkCost <= coins
for (const coins of [0, 9.99, 10, 11.2, 500, 1e6, 3.7e12]) {
  const k = maxAffordable(ps[0], 1, coins);
  assert.ok(k === 0 || bulkCost(ps[0], 1, k) <= coins, `k=${k} too big for ${coins}`);
  assert.ok(bulkCost(ps[0], 1, k + 1) > coins, `k=${k} too small for ${coins}`);
}

// buying spends coins, adds units, and refuses what it cannot afford
const s = newState(ps, cfg, 0);
assert.equal(s.coins, 15);
assert.equal(s.owned.a, 1);
assert.equal(buy(ps, s, 'a', 1), 1);
near(s.coins, 15 - unitCost(ps[0], 1));
assert.equal(buy(ps, s, 'b', 1), 0);
assert.equal(s.owned.b, 0);

// milestones double income; income sums over producers
assert.equal(milestoneMult(24), 1);
assert.equal(milestoneMult(25), 2);
assert.equal(milestoneMult(100), 8);
s.owned.a = 25;
near(totalIncome(ps, s), 25 * 0.2 * 2);

// offline: capped, efficiency applied, negative time earns nothing
near(offlineGain(2, 3600_000, cfg), 7200);
near(offlineGain(2, 100 * 3600_000, cfg), 2 * 12 * 3600);
assert.equal(offlineGain(2, -5000, cfg), 0);
near(offlineGain(2, 3600_000, { ...cfg, offlineEfficiency: 0.5 }), 3600);

// formatting
assert.equal(fmt(999.9), '999');
assert.equal(fmt(1234), '1.23K');
assert.equal(fmt(12.4e6), '12.4M');
assert.equal(fmt(3.4e9), '3.40B');
assert.equal(fmtDuration(3725000), '1h 2m');

// saves: corrupt or missing text starts fresh; old saves gain new producers
const fresh = () => newState(ps, cfg, 5);
assert.equal(parseSave(null, fresh).coins, 15);
assert.equal(parseSave('{not json', fresh).coins, 15);
const old = parseSave(JSON.stringify({ v: 1, t: 1, coins: 99, lifetime: 99, owned: { a: 7 } }), fresh);
assert.equal(old.coins, 99);
assert.equal(old.owned.a, 7);
assert.equal(old.owned.b, 0);

// ---- land and crops ----
const cs: Crop[] = [
  { id: 'daisy', name: 'Daisy', kind: 'flower', seedCost: 5, growSec: 20, yield: 8, xp: 2 },
  { id: 'pumpkin', name: 'Pumpkin', kind: 'fruit', seedCost: 700, growSec: 80, yield: 1500, xp: 20 },
];
assert.equal(plotCost(0), 50);
assert.equal(plotCost(1), 75);
assert.equal(plotCost(2), 113);

const g = newState(ps, cfg, 0);
g.coins = 60;
assert.equal(buyPlot(g, 0), true); // 50 coins
assert.equal(g.plots.length, 1);
near(g.coins, 10);
assert.equal(buyPlot(g, 0), false); // next costs 75
assert.equal(plant(g, cs, 0, 'pumpkin', 0), false); // cannot afford the seed
assert.equal(plant(g, cs, 5, 'daisy', 0), false); // no such plot
assert.equal(plant(g, cs, 0, 'daisy', 1000), true);
near(g.coins, 5);
assert.equal(plant(g, cs, 0, 'daisy', 2000), false); // same crop again does nothing

// growth, ripeness, tap bonus (only when ripe)
const p0 = g.plots[0], daisy = cs[0];
near(progress(p0, daisy, 1000 + 10_000), 0.5);
assert.equal(isRipe(p0, daisy, 1000 + 19_999), false);
assert.equal(tapHarvest(p0, daisy, 1000 + 19_999), 0);
assert.equal(isRipe(p0, daisy, 1000 + 20_000), true);
near(tapHarvest(p0, daisy, 1000 + 21_000), 8 * TAP_BONUS);
assert.equal(p0.plantedAt, 22_000); // replanted at the tap

// automatic harvest: nothing before a full cycle (grow 20 s + 10 s), one coin batch per whole cycle after
p0.plantedAt = 0;
assert.deepEqual(autoHarvest(p0, daisy, 29_999, cfg), { coins: 0, cycles: 0 });
assert.deepEqual(autoHarvest(p0, daisy, 30_000, cfg), { coins: 8, cycles: 1 });
assert.equal(p0.plantedAt, 30_000);
const away = autoHarvest(p0, daisy, 30_000 + 5 * 30_000 + 4_000, cfg); // 5 whole cycles while away
near(away.coins, 5 * 8);
assert.equal(away.cycles, 5);
assert.equal(p0.plantedAt, 30_000 + 5 * 30_000);
// offline cap: 100 h away pays at most 12 h of cycles, and the plot still resyncs
p0.plantedAt = 0;
const capped = autoHarvest(p0, daisy, 100 * 3600_000, cfg);
near(capped.coins, Math.floor((12 * 3600_000) / 30_000) * 8);
assert.equal(capped.cycles, Math.floor((12 * 3600_000) / 30_000));
assert.ok(p0.plantedAt > 99 * 3600_000);
// clock moved back: nothing earned, plot resyncs
p0.plantedAt = 50_000;
assert.deepEqual(autoHarvest(p0, daisy, 10_000, cfg), { coins: 0, cycles: 0 });
assert.equal(p0.plantedAt, 10_000);

near(cropRate(daisy), 8 / 30);
near(plotsRate(cs, g), 8 / 30);

// ---- ranch level, xp, reputation ----
assert.equal(xpForLevel(1), 40);
assert.equal(xpForLevel(2), 54);
assert.deepEqual(levelOf(0), { level: 1, into: 0, need: 40 });
assert.deepEqual(levelOf(39), { level: 1, into: 39, need: 40 });
assert.deepEqual(levelOf(40), { level: 2, into: 0, need: 54 });
assert.equal(levelOf(40 + 54).level, 3);
assert.equal(levelOf(1e15).level, 50);
assert.equal(levelOf(1e15).need, 0);
const lv = newState(ps, cfg, 0);
assert.equal(addXp(lv, 39), 0);
assert.equal(lv.rep, 0);
assert.equal(addXp(lv, 1), 1); // 40 xp: level 2, one reputation
assert.equal(lv.rep, 1);
assert.equal(addXp(lv, 54 + 73), 2); // two levels at once pay two reputation
assert.equal(lv.rep, 3);

const unlocks = { crops: { daisy: 1, pumpkin: 6 }, producers: {}, features: {}, plots: { base: 4, perLevel: 1 } };
assert.equal(isUnlocked(unlocks.crops, 'pumpkin', 5), false);
assert.equal(isUnlocked(unlocks.crops, 'pumpkin', 6), true);
assert.equal(isUnlocked(unlocks.crops, 'mystery', 1), true); // unlisted means available
assert.equal(plotCap(unlocks, 1), 4);
assert.equal(plotCap(unlocks, 5), 8);
assert.equal(plotCap(unlocks, 40), 12);

// harvest bookkeeping: stats, tap counter, xp
const st = newState(ps, cfg, 0);
assert.equal(recordHarvest(st, cs[0], 0, false), 0);
recordHarvest(st, cs[0], 3, false); // daisy, flower, 2 xp each
recordHarvest(st, cs[1], 1, true); // pumpkin, fruit, tapped, 20 xp
assert.deepEqual(st.stats.harvests, { daisy: 3, pumpkin: 1 });
assert.equal(st.stats.harvestsFlower, 3);
assert.equal(st.stats.harvestsFruit, 1);
assert.equal(st.stats.tapHarvests, 1);
assert.equal(st.xp, 26);
// plant and plot purchases are counted; a level cap on plots is respected
const sp = newState(ps, cfg, 0);
sp.coins = 500;
assert.equal(buyPlot(sp, 0, 1), true);
assert.equal(buyPlot(sp, 0, 1), false); // cap of 1 plot
assert.equal(sp.stats.plotsBought, 1);
assert.equal(plant(sp, cs, 0, 'daisy', 0), true);
assert.equal(sp.stats.planted, 1);

// ---- goals ----
const tpls: GoalTpl[] = [
  { id: 'harvest_any', kind: 'delta', stat: 'harvestsTotal', text: 'Harvest {n} crops', n0: 5, perLevel: 1.5 },
  { id: 'own_plots', kind: 'level', stat: 'plots', text: 'Own {n} plots', n0: 2, perLevel: 0.7 },
  { id: 'own_creatures', kind: 'level', stat: 'creaturesTotal', text: 'Own {n} creatures', n0: 5, perLevel: 3 },
  { id: 'night', kind: 'delta', stat: 'nightsSeen', text: 'Watch a night', n0: 1, minLevel: 2 },
];
assert.equal(textOf({ tpl: 'harvest_any', target: 1, base: 0, coins: 0, rep: 0, xp: 0, done: false }, [{ ...tpls[0], text: 'Plant {n} new crop(s)' }]), 'Plant 1 new crop');
assert.equal(textOf({ tpl: 'harvest_any', target: 5, base: 0, coins: 0, rep: 0, xp: 0, done: false }, [{ ...tpls[0], text: 'Plant {n} new crop(s)' }]), 'Plant 5 new crops');
assert.equal(targetFor(tpls[0], 1), 5);
assert.equal(targetFor(tpls[0], 5), 11); // 5 + 1.5 * 4
const gs = newState(ps, cfg, 0);
ensureGoals(gs, tpls, 10);
assert.equal(gs.goals.length, 3);
assert.equal(new Set(gs.goals.map((g) => g.tpl)).size, 3); // three different goals
assert.ok(!gs.goals.some((g) => g.tpl === 'night')); // locked until level 2
assert.ok(gs.goals.every((g) => g.coins >= 900 && g.rep === 1 && !g.done)); // 90 s of income at 10 per second
// the same seed gives the same goals
const gs2 = newState(ps, cfg, 0);
ensureGoals(gs2, tpls, 10);
assert.deepEqual(gs2.goals, gs.goals);
// progress counts only what happened after the goal appeared, and finishing is remembered
const hg = gs.goals.findIndex((g) => g.tpl === 'harvest_any');
gs.stats.harvests.daisy = 40; // harvests before the goal does not matter if the goal was made after; make the goal now
gs.goals[hg] = { tpl: 'harvest_any', target: 5, base: 40, coins: 100, rep: 1, xp: 10, done: false };
assert.equal(progressOf(gs.goals[hg], tpls, gs), 0);
gs.stats.harvests.daisy = 44;
assert.equal(progressOf(gs.goals[hg], tpls, gs), 4);
assert.deepEqual(tickGoals(gs, tpls), []);
gs.stats.harvests.daisy = 46;
assert.equal(progressOf(gs.goals[hg], tpls, gs), 5); // capped at the target
assert.deepEqual(tickGoals(gs, tpls), [hg]);
assert.deepEqual(tickGoals(gs, tpls), []); // only reported once
assert.equal(claimGoal(gs, tpls, (hg + 1) % 3, 10), null); // not finished: nothing paid
const coinsBefore = gs.coins, repBefore = gs.rep, xpBefore = gs.xp;
const paid = claimGoal(gs, tpls, hg, 10)!;
assert.equal(paid.coins, 100);
assert.equal(gs.coins, coinsBefore + 100);
assert.equal(gs.rep, repBefore + 1 + paid.levels);
assert.equal(gs.xp, xpBefore + 10);
assert.equal(gs.goals.length, 3);
assert.equal(gs.goals[hg].done, false); // a fresh goal took its place
assert.notEqual(gs.goals[hg].tpl, 'harvest_any'); // and it is a different one
// an "own N" goal never starts already satisfied
const og = newState(ps, cfg, 0);
og.plots = [{ crop: null, plantedAt: 0 }, { crop: null, plantedAt: 0 }, { crop: null, plantedAt: 0 }];
const g2 = newGoal([tpls[1]], og, 10, []);
assert.ok(g2.target > 3);

// "reach N" goals are skipped once the player is far past them
const rich = newState(ps, cfg, 0);
rich.plots = Array.from({ length: 8 }, () => ({ crop: null, plantedAt: 0 }));
for (let k = 0; k < 20; k++) assert.notEqual(newGoal([tpls[1], tpls[0]], rich, 10, []).tpl, 'own_plots'); // 8 plots owned, natural target 2

// ---- saves keep working as new fields arrive ----
const oldSave = JSON.stringify({ v: 1, t: 1, coins: 7, lifetime: 7, owned: { a: 2 }, plots: [{ crop: 'daisy', plantedAt: 5 }] });
const loaded = parseSave(oldSave, fresh);
assert.equal(loaded.coins, 7);
assert.equal(loaded.owned.b, 0);
assert.equal(loaded.plots.length, 1);
assert.equal(loaded.xp, 0); // fields added later come from the defaults
assert.deepEqual(loaded.goals, []);
assert.equal(loaded.stats.tapHarvests, 0);
const partial = parseSave(JSON.stringify({ v: 1, t: 1, coins: 7, stats: { tapHarvests: 9 } }), fresh);
assert.equal(partial.stats.tapHarvests, 9);
assert.equal(partial.stats.planted, 0); // nested defaults are filled in too
assert.deepEqual(partial.stats.harvests, {});

// ---- creature book ----
const species: Species[] = [
  { id: 'a', name: 'A', builder: 'slime', art: 'slime', rarity: 1, producer: 'a', habitat: '', blurb: '' },
  { id: 'b', name: 'B', builder: 'dragon', art: 'dragon', rarity: 1, producer: 'b', habitat: '', blurb: '' },
  { id: 'bred', name: 'Bred', builder: 'dragon', art: 'dragon2', rarity: 2, habitat: '', blurb: '' },
];
const bk = newState(ps, cfg, 0);
assert.deepEqual(syncOwned(bk, species, 7), ['a']); // owns one of a, none of b
assert.equal(bk.discovered.a, 7);
assert.deepEqual(syncOwned(bk, species, 8), []); // already known
bk.owned.b = 1;
assert.deepEqual(syncOwned(bk, species, 9), ['b']);
assert.equal(discover(bk, 'bred', 10), true);
assert.equal(discover(bk, 'bred', 11), false);
assert.equal(isDiscovered(bk, 'bred'), true);
assert.equal(bk.discovered.bred, 10); // the first time is kept

// ---- achievements ----
const defs: Achievement[] = [
  { id: 'h1', name: 'First', desc: '', stat: 'harvestsTotal', atLeast: 1, icon: 'flower' },
  { id: 'kinds', name: 'Kinds', desc: '', stat: 'cropKinds', atLeast: 2, icon: 'sprout' },
  { id: 'rich', name: 'Rich', desc: '', stat: 'lifetime', atLeast: 1000, icon: 'coin' },
  { id: 'all', name: 'All', desc: '', stat: 'discoveredAll', atLeast: 1, icon: 'crown' },
  { id: 'streak', name: 'Streak', desc: '', stat: 'streak', atLeast: 3, icon: 'sun' },
];
const ac = newState(ps, cfg, 0);
assert.deepEqual(checkAchievements(ac, defs, 3, 1), []);
ac.stats.harvests = { daisy: 2 };
assert.deepEqual(checkAchievements(ac, defs, 3, 2).map((a) => a.id), ['h1']);
assert.deepEqual(checkAchievements(ac, defs, 3, 3), []); // only awarded once
assert.equal(ac.achieved.h1, 2);
ac.stats.harvests = { daisy: 2, pumpkin: 1 };
ac.lifetime = 5000;
ac.daily.streak = 3;
ac.discovered = { x: 1, y: 1, z: 1 };
assert.deepEqual(checkAchievements(ac, defs, 3, 4).map((a) => a.id).sort(), ['all', 'kinds', 'rich', 'streak']);
assert.equal(achievementStat(ac, 'discoveredAll', 0), 0); // no species at all is not "complete"

// ---- daily gift ----
assert.equal(dayKey(new Date(2026, 9, 2)), '2026-10-2');
assert.equal(dayBefore('2026-10-2'), '2026-10-1');
assert.equal(dayBefore('2026-10-1'), '2026-9-30'); // month boundary
assert.equal(dayBefore('2026-1-1'), '2025-12-31'); // year boundary
const dl = newState(ps, cfg, 0);
assert.equal(isDue(dl, '2026-10-2'), true);
assert.equal(nextStreak(dl, '2026-10-2'), 1); // first ever
const d1 = claimDaily(dl, 10, '2026-10-2')!;
assert.equal(d1.streak, 1);
assert.equal(d1.coins, 3000); // 10 per second for 300 seconds
assert.equal(claimDaily(dl, 10, '2026-10-2'), null); // once a day
assert.equal(isDue(dl, '2026-10-3'), true);
assert.equal(claimDaily(dl, 10, '2026-10-3')!.streak, 2); // consecutive
assert.equal(claimDaily(dl, 10, '2026-10-4')!.streak, 3);
assert.equal(giftCoins(10, 3), Math.round(3000 * 1.5));
assert.equal(giftCoins(10, 99), giftCoins(10, 7)); // capped at day 7
assert.equal(giftCoins(0, 1), 50); // never nothing
assert.equal(nextStreak(dl, '2026-10-9'), 2); // missed days: one step back, not zero
const dz = newState(ps, cfg, 0);
dz.daily = { last: '2026-9-1', streak: 1 };
assert.equal(nextStreak(dz, '2026-10-9'), 1); // never below one

// ---- guided first minutes ----
const tu = newState(ps, cfg, 0);
assert.equal(currentStep(tu), 0);
assert.equal(alreadyPlaying(tu), false);
tu.plots.push({ crop: null, plantedAt: 0 });
assert.equal(currentStep(tu), 1);
assert.equal(alreadyPlaying(tu), true); // a save with a plot skips the tutorial
tu.stats.planted = 1;
assert.equal(currentStep(tu), 2);
tu.stats.harvests = { daisy: 1 };
assert.equal(currentStep(tu), 3);
tu.stats.creaturesBought = 1;
assert.equal(currentStep(tu), 4);
tu.tutorial.goalsOpened = true;
assert.equal(currentStep(tu), STEPS.length);

// ---- breeding ----
const sp3: Species[] = [
  { id: 'dragon', name: 'Dragon', builder: 'dragon', art: 'dragon', rarity: 1, producer: 'drake', habitat: '', blurb: '' },
  { id: 'slime', name: 'Slime', builder: 'slime', art: 'slime', rarity: 1, producer: 'slime', habitat: '', blurb: '' },
  { id: 'frost', name: 'Frost', builder: 'dragon', art: 'dragon2', rarity: 2, habitat: '', blurb: '' },
  { id: 'moss', name: 'Moss', builder: 'dragon', art: 'dragon3', rarity: 3, habitat: '', blurb: '' },
];
const bcfg: BreedCfg = {
  eggSecondsPerRarity: 60, variantChance: 0.25,
  recipes: [{ a: 'dragon', b: 'slime', child: 'frost' }],
  variants: { dragon: ['frost', 'moss'] },
};
const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]; };
// recipes work in either order; same species gives a baby or, by chance, a variant; unrelated pairs give a baby like a parent
assert.equal(outcome(bcfg, 'dragon', 'slime', seq(0.99)), 'frost');
assert.equal(outcome(bcfg, 'slime', 'dragon', seq(0.99)), 'frost');
assert.equal(outcome(bcfg, 'dragon', 'dragon', seq(0.9)), 'dragon'); // above the variant chance
assert.equal(outcome(bcfg, 'dragon', 'dragon', seq(0.1, 0.0)), 'frost'); // under the chance, first variant
assert.equal(outcome(bcfg, 'dragon', 'dragon', seq(0.1, 0.99)), 'moss'); // second variant
assert.equal(outcome(bcfg, 'slime', 'slime', seq(0.01)), 'slime'); // slimes have no variants here
assert.equal(outcome(bcfg, 'frost', 'moss', seq(0.2)), 'frost'); // unrelated: one of the parents
assert.equal(outcome(bcfg, 'frost', 'moss', seq(0.7)), 'moss');
assert.deepEqual(partners(bcfg, 'dragon'), ['slime']);
assert.deepEqual(partners(bcfg, 'moss'), []);
// who can be paired: both owned, two of a kind for the same species
const bs = newState(ps, cfg, 0);
bs.owned = { drake: 1, slime: 1 };
assert.equal(canPair(bs, sp3, 'dragon', 'slime'), true);
assert.equal(canPair(bs, sp3, 'dragon', 'dragon'), false); // only one dragon
bs.owned.drake = 2;
assert.equal(canPair(bs, sp3, 'dragon', 'dragon'), true);
assert.equal(canPair(bs, sp3, 'dragon', 'frost'), false); // none of frost
assert.equal(canPair(bs, sp3, 'dragon', 'nothing'), false);
assert.equal(ownedCount(bs, sp3, 'dragon'), 2); // bought species are counted under their shop producer
// the egg: one at a time, child fixed at pairing, time scales with the child's rarity
const egg = startEgg(bs, bcfg, sp3, 'dragon', 'slime', 1000, seq(0.99))!;
assert.equal(egg.child, 'frost');
assert.equal(egg.readyAt, 1000 + 60 * 2 * 1000); // frost has rarity 2
assert.equal(startEgg(bs, bcfg, sp3, 'dragon', 'slime', 1000, seq(0.99)), null); // the barn holds one egg
assert.equal(eggLeftMs(egg, 1000), 120_000);
assert.equal(eggLeftMs(egg, 1000 + 130_000), 0);
// hatching: not before it is ready, then one more of the child and a Book discovery (new once)
assert.equal(hatch(bs, sp3, 0, 1000 + 119_999), null);
assert.equal(bs.eggs.length, 1);
const out = hatch(bs, sp3, 0, 1000 + 120_000)!;
assert.deepEqual(out, { child: 'frost', isNew: true });
assert.equal(bs.owned.frost, 1); // a bred species is counted under its own id
assert.equal(bs.eggs.length, 0);
assert.equal(isDiscovered(bs, 'frost'), true);
startEgg(bs, bcfg, sp3, 'dragon', 'slime', 5000, seq(0.99));
assert.deepEqual(hatch(bs, sp3, 0, 5000 + 120_000), { child: 'frost', isNew: false }); // already in the Book
assert.equal(bs.owned.frost, 2);
assert.equal(hatch(bs, sp3, 0, 9e9), null); // no egg left

console.log('economy ok');
