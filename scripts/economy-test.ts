// Run by `npm test` (node strips the types). Fails loudly if the economy maths or save parsing breaks.
import assert from 'node:assert/strict';
import { buy, bulkCost, maxAffordable, milestoneMult, newState, offlineGain, totalIncome, unitCost, type Config, type Producer } from '../src/game/economy.ts';
import { fmt, fmtDuration } from '../src/game/format.ts';
import { parseSave } from '../src/game/save.ts';

const ps: Producer[] = [
  { id: 'a', name: 'A', kind: 'slime', stop: 'S', baseCost: 10, baseIncome: 0.2, growth: 1.12, start: 1 },
  { id: 'b', name: 'B', kind: 'dragon', stop: 'S', baseCost: 110, baseIncome: 2, growth: 1.12 },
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

console.log('economy ok');
