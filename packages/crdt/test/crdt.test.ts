import test from 'node:test';
import assert from 'node:assert/strict';
import { Logoot, Rga, compareSequences } from '../src/index.ts';

test('RGA converges for concurrent inserts at same position', () => {
  const a = new Rga<string>('a');
  const b = new Rga<string>('b');

  a.insert(0, 'H');
  a.insert(1, 'i');
  b.mergeFrom(a);

  // Concurrent inserts at end
  a.insert(2, '!');
  b.insert(2, '?');

  a.mergeFrom(b);
  b.mergeFrom(a);

  assert.equal(a.text(), b.text());
  assert.match(a.text(), /^Hi[!?]{2}$/);
});

test('Logoot converges for concurrent inserts at same position', () => {
  const a = new Logoot<string>('a');
  const b = new Logoot<string>('b');

  a.insert(0, 'H');
  a.insert(1, 'i');
  b.mergeFrom(a);

  a.insert(2, '!');
  b.insert(2, '?');

  a.mergeFrom(b);
  b.mergeFrom(a);

  assert.equal(a.text(), b.text());
  assert.match(a.text(), /^Hi[!?]{2}$/);
});

test('RGA delete/tombstone convergence', () => {
  const a = new Rga<string>('a');
  const b = new Rga<string>('b');
  for (const [i, ch] of [...'hello'].entries()) a.insert(i, ch);
  b.mergeFrom(a);

  a.delete(1); // hllo
  b.delete(4); // hell
  a.mergeFrom(b);
  b.mergeFrom(a);

  assert.equal(a.text(), 'hll');
  assert.equal(b.text(), 'hll');
  assert.equal(a.tombstoneCount(), 2);
});

test('Logoot delete convergence', () => {
  const a = new Logoot<string>('a');
  const b = new Logoot<string>('b');
  for (const [i, ch] of [...'hello'].entries()) a.insert(i, ch);
  b.mergeFrom(a);

  a.delete(1);
  b.delete(4);
  a.mergeFrom(b);
  b.mergeFrom(a);

  assert.equal(a.text(), 'hll');
  assert.equal(b.text(), 'hll');
  assert.equal(a.deletedCount(), 2);
});

test('three-way convergence (RGA)', () => {
  const a = new Rga<string>('a');
  const b = new Rga<string>('b');
  const c = new Rga<string>('c');
  // seed
  for (const [i, ch] of [...'abc'].entries()) a.insert(i, ch);
  b.mergeFrom(a);
  c.mergeFrom(a);

  a.insert(1, 'A'); // aAbc
  b.insert(3, 'B'); // abcB
  c.delete(0);      // bc

  // full merge
  for (const [x, y] of [[a, b], [b, a], [a, c], [c, a], [b, c], [c, b]] as const) x.mergeFrom(y);

  assert.equal(a.text(), b.text());
  assert.equal(b.text(), c.text());
  assert.equal(a.text().includes('A'), true);
  assert.equal(a.text().includes('B'), true);
  assert.equal(a.text().includes('a'), false);
});

test('three-way convergence (Logoot)', () => {
  const a = new Logoot<string>('a');
  const b = new Logoot<string>('b');
  const c = new Logoot<string>('c');
  for (const [i, ch] of [...'abc'].entries()) a.insert(i, ch);
  b.mergeFrom(a);
  c.mergeFrom(a);

  a.insert(1, 'A');
  b.insert(3, 'B');
  c.delete(0);

  for (const [x, y] of [[a, b], [b, a], [a, c], [c, a], [b, c], [c, b]] as const) x.mergeFrom(y);

  assert.equal(a.text(), b.text());
  assert.equal(b.text(), c.text());
  assert.equal(a.text().includes('A'), true);
  assert.equal(a.text().includes('B'), true);
  assert.equal(a.text().includes('a'), false);
});

test('comparison reports tradeoffs', () => {
  const rga = new Rga<string>('s1');
  const logoot = new Logoot<string>('s1');
  for (const [i, ch] of [...'hello world'].entries()) {
    rga.insert(i, ch);
    logoot.insert(i, ch);
  }
  // delete some chars to show tombstones
  rga.delete(5);
  rga.delete(5);
  logoot.delete(5);
  logoot.delete(5);

  const report = compareSequences('delete-middle', rga, logoot);
  assert.equal(report.rgaText, report.logootText);
  assert.equal(report.rgaText, 'helloorld');
  assert.equal(report.rgaTombstones, 2);
  assert.ok(report.rgaNodes >= report.logootNodes); // RGA keeps tombstones
  assert.ok(report.logootMaxDepth >= 1);
});
