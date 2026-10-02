// Run by `npm test` (node strips the types). Fails loudly if the economy maths or save parsing breaks.
import assert from 'node:assert/strict';
import { buy, bulkCost, maxAffordable, milestoneMult, newState, offlineGain, totalIncome, unitCost, type Config, type Producer } from '../src/game/economy.ts';
import { autoHarvest, buyPlot, cropRate, isRipe, plant, plotCost, plotsRate, progress, tapHarvest, TAP_BONUS, type Crop } from '../src/game/crops.ts';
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
  { id: 'daisy', name: 'Daisy', kind: 'flower', seedCost: 5, growSec: 20, yield: 8 },
  { id: 'pumpkin', name: 'Pumpkin', kind: 'fruit', seedCost: 700, growSec: 80, yield: 1500 },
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
assert.equal(autoHarvest(p0, daisy, 29_999, cfg), 0);
assert.equal(autoHarvest(p0, daisy, 30_000, cfg), 8);
assert.equal(p0.plantedAt, 30_000);
near(autoHarvest(p0, daisy, 30_000 + 5 * 30_000 + 4_000, cfg), 5 * 8); // 5 whole cycles while away
assert.equal(p0.plantedAt, 30_000 + 5 * 30_000);
// offline cap: 100 h away pays at most 12 h of cycles, and the plot still resyncs
p0.plantedAt = 0;
near(autoHarvest(p0, daisy, 100 * 3600_000, cfg), Math.floor((12 * 3600_000) / 30_000) * 8);
assert.ok(p0.plantedAt > 99 * 3600_000);
// clock moved back: nothing earned, plot resyncs
p0.plantedAt = 50_000;
assert.equal(autoHarvest(p0, daisy, 10_000, cfg), 0);
assert.equal(p0.plantedAt, 10_000);

near(cropRate(daisy), 8 / 30);
near(plotsRate(cs, g), 8 / 30);

console.log('economy ok');
