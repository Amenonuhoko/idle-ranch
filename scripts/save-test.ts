// Run by `npm test` (node strips the types). M002 save survival: criteria 1 to 5, against a fake store.
import assert from 'node:assert/strict';
import { newState, type Config, type Producer, type State } from '../src/game/economy.ts';
import { BACKUP_KEY, exportCode, importCode, KEY, load, parseSave, REPLACED_KEY, save } from '../src/game/save.ts';

const ps: Producer[] = [{ id: 'a', name: 'A', kind: 'slime', baseCost: 10, baseIncome: 0.2, growth: 1.12, start: 1 }];
const cfg: Config = { startCoins: 15, offlineCapHours: 12, offlineEfficiency: 1 };
const fresh = (): State => newState(ps, cfg, 1000);
/** A state no fresh game can equal: its coin count is the marker. */
const stateWith = (coins: number): State => ({ ...fresh(), coins, lifetime: coins * 2 });
const plain = (s: State) => JSON.parse(JSON.stringify(s)); // what a save round trip returns

/** Map-backed fake; `writes` counts setItem calls so "writes nothing" is checkable. */
function fakeStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { m, writes: 0, getItem: (k: string) => m.get(k) ?? null, setItem(k: string, v: string) { this.writes++; m.set(k, v); } };
}
const brokenStore = { getItem: () => null, setItem: () => { throw new Error('quota'); } };

// 1. save() reports whether the write worked
{
  const st = fakeStore();
  assert.equal(save(stateWith(111), st), true);
  assert.deepEqual(JSON.parse(st.m.get(KEY)!), plain(stateWith(111)));
  assert.equal(save(stateWith(111), brokenStore), false);
  console.log('save: true on success, false when setItem throws');
}

// 2. load(): main, then backup, then fresh
{
  const raw = JSON.stringify(stateWith(222));
  const st = fakeStore({ [KEY]: raw });
  assert.deepEqual(load(fresh, st), plain(stateWith(222)));
  assert.equal(st.m.get(BACKUP_KEY), raw, 'valid main is copied to the backup key');

  const bak = JSON.stringify(stateWith(333));
  const st2 = fakeStore({ [KEY]: '{not json', [BACKUP_KEY]: bak });
  const got = load(fresh, st2);
  assert.equal(got.coins, 333, 'corrupt main + valid backup returns the backup');
  assert.notEqual(got.coins, fresh().coins);
  assert.equal(st2.m.get(BACKUP_KEY), bak, 'a corrupt main never overwrites the backup');

  const st3 = fakeStore({ [KEY]: '{not json', [BACKUP_KEY]: 'also bad' });
  assert.deepEqual(load(fresh, st3), fresh(), 'both corrupt: fresh game');
  assert.deepEqual(load(fresh, fakeStore()), fresh(), 'nothing stored: fresh game');
  console.log('load: main ok + backup copied, backup used when main is corrupt, fresh when both are');
}

// 3. export / import round trip and whitespace tolerance
{
  const s = stateWith(444);
  const code = exportCode(s);
  assert.ok(code.startsWith('IR1:'));
  const st = fakeStore();
  assert.deepEqual(importCode(code, fresh, st), plain(s));
  assert.equal(JSON.parse(st.m.get(KEY)!).coins, 444, 'import wrote the new save under KEY');

  const wrapped = code.match(/.{1,20}/g)!.join('\n'); // line breaks inside
  const spaced = code.slice(0, 10) + ' ' + code.slice(10, 30) + '  ' + code.slice(30); // spaces inside
  for (const variant of [`  ${code}  `, `\n${code}\r\n`, '\t' + code + ' \n', wrapped, `  ${wrapped}\n`, spaced]) {
    assert.deepEqual(importCode(variant, fresh, fakeStore()), plain(s), JSON.stringify(variant.slice(0, 30)));
  }
  console.log('code: IR1: prefix, round trip equal, whitespace around and inside tolerated');
}

// 4. bad codes return null and write nothing
{
  const good = exportCode(stateWith(555));
  const wrongV = 'IR1:' + Buffer.from(JSON.stringify({ ...stateWith(555), v: 2 })).toString('base64');
  const bad: Record<string, string> = {
    empty: '',
    blank: '   \n ',
    garbage: 'hello world, not a code',
    'prefix only': 'IR1:',
    'prefix + junk': 'IR1:!!!not base64!!!',
    'no prefix': good.slice(4),
    truncated: good.slice(0, Math.floor(good.length / 2)),
    'wrong version': wrongV,
    'json but not a save: {}': 'IR1:' + Buffer.from('{}').toString('base64'),
    'json but not a save: {"v":1}': 'IR1:' + Buffer.from('{"v":1}').toString('base64'),
  };
  for (const [name, code] of Object.entries(bad)) {
    const st = fakeStore({ [KEY]: JSON.stringify(stateWith(9)) });
    assert.equal(importCode(code, fresh, st), null, name);
    assert.equal(st.writes, 0, `${name}: wrote something`);
    assert.equal(JSON.parse(st.m.get(KEY)!).coins, 9, `${name}: main save changed`);
    assert.equal(st.m.has(REPLACED_KEY), false, `${name}: replaced key written`);
  }
  console.log(`import: ${Object.keys(bad).length} bad codes return null and write nothing`);
}

// 5. a good import keeps the replaced save
{
  const oldRaw = JSON.stringify(stateWith(666));
  const st = fakeStore({ [KEY]: oldRaw });
  const got = importCode(exportCode(stateWith(777)), fresh, st);
  assert.equal(got?.coins, 777);
  assert.equal(JSON.parse(st.m.get(KEY)!).coins, 777, 'new save under KEY');
  assert.equal(st.m.get(REPLACED_KEY), oldRaw, 'previous main save kept verbatim under REPLACED_KEY');
  console.log('import: new save under KEY, old raw text under REPLACED_KEY');
}

// 6. a second import does not destroy the first replaced save
{
  const rawR = JSON.stringify(stateWith(801));
  const st = fakeStore({ [KEY]: rawR });
  importCode(exportCode(stateWith(802)), fresh, st); // A over R
  const rawA = st.m.get(KEY)!;
  importCode(exportCode(stateWith(803)), fresh, st); // B over A
  assert.equal(st.m.get(KEY) && JSON.parse(st.m.get(KEY)!).coins, 803);
  assert.equal(st.m.get(REPLACED_KEY), rawA, 'REPLACED_KEY holds the save B replaced');
  const older = [...st.m].filter(([k]) => k.startsWith(REPLACED_KEY + '-')).map(([, v]) => v);
  assert.ok(older.includes(rawR), 'the first replaced save survives under REPLACED_KEY-*');
  console.log('import: second import keeps the first replaced save under REPLACED_KEY-*');
}

// 7. an own "__proto__" key in a save must not touch the prototype
{
  const evil = '{"v":1,"coins":5,"t":1,"__proto__":{"hacked":true}}';
  const clean = (s: State, what: string) => {
    assert.equal((s as unknown as { hacked?: unknown }).hacked, undefined, `${what}: hacked leaked`);
    assert.equal(Object.getPrototypeOf(s), Object.prototype, `${what}: prototype changed`);
  };
  clean(parseSave(evil, fresh), 'parseSave');
  const got = importCode('IR1:' + Buffer.from(evil).toString('base64'), fresh, fakeStore());
  assert.ok(got, 'import of the proto code should still work');
  clean(got, 'importCode');
  console.log('proto: __proto__ key does not change the prototype (parseSave, importCode)');
}

console.log('save-test OK');
