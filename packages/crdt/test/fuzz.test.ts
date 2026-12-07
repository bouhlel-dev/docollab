import test from 'node:test';
import assert from 'node:assert/strict';
import { Logoot, Rga } from '../src/index.ts';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: T[]): T {
  return items[Math.floor(rand() * items.length)]!;
}

function randomChar(rand: () => number): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  return alphabet[Math.floor(rand() * alphabet.length)]!;
}

function runFuzz(seed: number, replicas: number, steps: number): void {
  const rand = mulberry32(seed);
  const rgas = Array.from({ length: replicas }, (_, i) => new Rga<string>(`r${i}`));
  const logoots = Array.from({ length: replicas }, (_, i) => new Logoot<string>(`l${i}`));

  for (let step = 0; step < steps; step++) {
    const actor = Math.floor(rand() * replicas);
    const op = rand();
    const rga = rgas[actor]!;
    const logoot = logoots[actor]!;
    const len = rga.toArray().length;

    if (len === 0 || op < 0.6) {
      const index = Math.floor(rand() * (len + 1));
      const ch = randomChar(rand);
      rga.insert(index, ch);
      logoot.insert(index, ch);
    } else {
      const index = Math.floor(rand() * len);
      rga.delete(index);
      logoot.delete(index);
    }

    // occasional sync between random pair
    if (op > 0.75) {
      const other = Math.floor(rand() * replicas);
      rgas[actor]!.mergeFrom(rgas[other]!);
      rgas[other]!.mergeFrom(rgas[actor]!);
      logoots[actor]!.mergeFrom(logoots[other]!);
      logoots[other]!.mergeFrom(logoots[actor]!);
    }
  }

  // full merge to convergence
  for (let i = 0; i < replicas; i++) {
    for (let j = 0; j < replicas; j++) {
      rgas[i]!.mergeFrom(rgas[j]!);
      logoots[i]!.mergeFrom(logoots[j]!);
    }
  }
  // second round to ensure transitive closure
  for (let i = 0; i < replicas; i++) {
    for (let j = 0; j < replicas; j++) {
      rgas[i]!.mergeFrom(rgas[j]!);
      logoots[i]!.mergeFrom(logoots[j]!);
    }
  }

  const rgaTexts = rgas.map((r) => r.text());
  const logootTexts = logoots.map((r) => r.text());
  assert.equal(new Set(rgaTexts).size, 1, `RGA diverged (seed=${seed}): ${JSON.stringify(rgaTexts)}`);
  assert.equal(new Set(logootTexts).size, 1, `Logoot diverged (seed=${seed}): ${JSON.stringify(logootTexts)}`);
}

test('property/fuzz: random ops converge (RGA + Logoot)', () => {
  for (let seed = 1; seed <= 50; seed++) {
    runFuzz(seed, 3, 80);
  }
});

test('property/fuzz: 5 replicas converge', () => {
  for (let seed = 100; seed <= 120; seed++) {
    runFuzz(seed, 5, 60);
  }
});

test('property/fuzz: delete-heavy workload converges', () => {
  const rand = mulberry32(999);
  const replicas = 3;
  const rgas = Array.from({ length: replicas }, (_, i) => new Rga<string>(`r${i}`));
  const logoots = Array.from({ length: replicas }, (_, i) => new Logoot<string>(`l${i}`));
  // seed common text
  for (const [i, ch] of [...'shared text'].entries()) {
    rgas[0]!.insert(i, ch);
    logoots[0]!.insert(i, ch);
  }
  for (let i = 1; i < replicas; i++) {
    rgas[i]!.mergeFrom(rgas[0]!);
    logoots[i]!.mergeFrom(logoots[0]!);
  }
  for (let step = 0; step < 120; step++) {
    const actor = Math.floor(rand() * replicas);
    const len = rgas[actor]!.toArray().length;
    if (len > 0 && rand() < 0.7) {
      const index = Math.floor(rand() * len);
      rgas[actor]!.delete(index);
      logoots[actor]!.delete(index);
    } else {
      const index = Math.floor(rand() * (len + 1));
      const ch = randomChar(rand);
      rgas[actor]!.insert(index, ch);
      logoots[actor]!.insert(index, ch);
    }
    if (rand() > 0.6) {
      const other = Math.floor(rand() * replicas);
      rgas[actor]!.mergeFrom(rgas[other]!);
      logoots[actor]!.mergeFrom(logoots[other]!);
    }
  }
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < replicas; i++) for (let j = 0; j < replicas; j++) {
      rgas[i]!.mergeFrom(rgas[j]!);
      logoots[i]!.mergeFrom(logoots[j]!);
    }
  }
  assert.equal(new Set(rgas.map(r => r.text())).size, 1);
  assert.equal(new Set(logoots.map(r => r.text())).size, 1);
});
