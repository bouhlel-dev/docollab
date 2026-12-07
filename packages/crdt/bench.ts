import { performance } from 'node:perf_hooks';
import { Logoot, Rga } from './src/index.ts';

interface BenchResult {
  name: string;
  ops: number;
  ms: number;
  opsPerSec: number;
  finalTextLength: number;
  rgaNodes?: number;
  rgaTombstones?: number;
  logootNodes?: number;
  logootDeleted?: number;
  logootMaxDepth?: number;
}

function bench(name: string, ops: number, fn: () => Omit<BenchResult, 'name' | 'ops' | 'ms' | 'opsPerSec'>): BenchResult {
  const start = performance.now();
  const rest = fn();
  const ms = performance.now() - start;
  return {
    name,
    ops,
    ms: Number(ms.toFixed(2)),
    opsPerSec: Math.round((ops / ms) * 1000),
    ...rest,
  };
}

function run(): BenchResult[] {
  const results: BenchResult[] = [];
  const sizes = [1000, 5000];

  for (const n of sizes) {
    results.push(bench(`RGA sequential insert (${n})`, n, () => {
      const doc = new Rga<string>('a');
      for (let i = 0; i < n; i++) doc.insert(i, String.fromCharCode(97 + (i % 26)));
      return { finalTextLength: doc.text().length, rgaNodes: doc.nodeCount(), rgaTombstones: doc.tombstoneCount() };
    }));

    results.push(bench(`Logoot sequential insert (${n})`, n, () => {
      const doc = new Logoot<string>('a');
      for (let i = 0; i < n; i++) doc.insert(i, String.fromCharCode(97 + (i % 26)));
      return { finalTextLength: doc.text().length, logootNodes: doc.nodeCount(), logootDeleted: doc.deletedCount(), logootMaxDepth: doc.maxIdentDepth() };
    }));
  }

  results.push(bench('RGA concurrent merge (2 replicas x 500)', 1000, () => {
    const a = new Rga<string>('a');
    const b = new Rga<string>('b');
    for (let i = 0; i < 500; i++) { a.insert(a.toArray().length, 'a'); b.insert(b.toArray().length, 'b'); }
    a.mergeFrom(b);
    b.mergeFrom(a);
    return { finalTextLength: a.text().length, rgaNodes: a.nodeCount(), rgaTombstones: a.tombstoneCount() };
  }));

  results.push(bench('Logoot concurrent merge (2 replicas x 500)', 1000, () => {
    const a = new Logoot<string>('a');
    const b = new Logoot<string>('b');
    for (let i = 0; i < 500; i++) { a.insert(a.toArray().length, 'a'); b.insert(b.toArray().length, 'b'); }
    a.mergeFrom(b);
    b.mergeFrom(a);
    return { finalTextLength: a.text().length, logootNodes: a.nodeCount(), logootDeleted: a.deletedCount(), logootMaxDepth: a.maxIdentDepth() };
  }));

  results.push(bench('RGA delete-heavy (1000 insert, 500 delete)', 1500, () => {
    const doc = new Rga<string>('a');
    for (let i = 0; i < 1000; i++) doc.insert(i, 'x');
    for (let i = 0; i < 500; i++) doc.delete(0);
    return { finalTextLength: doc.text().length, rgaNodes: doc.nodeCount(), rgaTombstones: doc.tombstoneCount() };
  }));

  results.push(bench('Logoot delete-heavy (1000 insert, 500 delete)', 1500, () => {
    const doc = new Logoot<string>('a');
    for (let i = 0; i < 1000; i++) doc.insert(i, 'x');
    for (let i = 0; i < 500; i++) doc.delete(0);
    return { finalTextLength: doc.text().length, logootNodes: doc.nodeCount(), logootDeleted: doc.deletedCount(), logootMaxDepth: doc.maxIdentDepth() };
  }));

  return results;
}

const results = run();
console.table(results);
console.log(JSON.stringify(results, null, 2));
