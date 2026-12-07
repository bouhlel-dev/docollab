# CRDT Notes

## Why Yjs

Docollab uses **Yjs** for the real editor because it provides production-ready collaborative types, efficient binary updates, awareness integration, and a mature ecosystem (TipTap/Hocuspocus bindings).

Key properties:
- **Convergence**: replicas that apply the same updates reach the same state.
- **Commutativity/associativity** of update integration (CRDT).
- **Offline-friendly**: local edits are normal CRDT updates; reconnect merges state.

## RGA vs Logoot (comparison package)

`packages/crdt` contains a small educational comparison of two sequence-CRDT styles:

| Aspect | RGA (tombstone sequence) | Logoot (position identifiers) |
|---|---|---|
| Insert identity | element id + left origin | dense positional identifier |
| Delete | tombstone retained | identifier removed (deleted set kept for idempotence) |
| Ordering | deterministic by origin + id | lexicographic by identifier |
| Memory tradeoff | tombstones accumulate | identifiers can grow in depth under interleaving |
| Strength | simple/local sequential edits | no visible tombstones in sequence |

The package includes:
- deterministic tests for concurrent insert convergence, delete convergence, and 3-replica merge;
- deterministic property/fuzz tests with a seeded PRNG that apply random insert/delete/sync operations across 3 and 5 replicas, then assert a single converged text;
- a delete-heavy fuzz workload to exercise tombstones and repeated removals;
- a benchmark harness for sequential typing, concurrent merge, and delete-heavy workloads.

Run the tests and benchmarks:

```powershell
npm run test -w @docollab/crdt
npm run bench -w @docollab/crdt
```

Example output (Windows, Node 20):

```text
RGA sequential insert (1000)              1000 ops    8334 ops/s   depth -
Logoot sequential insert (1000)           1000 ops    5931 ops/s   depth 139
RGA sequential insert (5000)              5000 ops    1467 ops/s   depth -
Logoot sequential insert (5000)           5000 ops     255 ops/s   depth 663
RGA concurrent merge (2 x 500)            1000 ops    4351 ops/s
Logoot concurrent merge (2 x 500)         1000 ops   10759 ops/s   depth 69
RGA delete-heavy (1000 insert/500 delete) 1500 ops   14133 ops/s
Logoot delete-heavy (1000/500)            1500 ops    9681 ops/s   depth 137
```

The RGA implementation keeps one node per inserted character plus a tombstone flag, so delete-heavy workloads retain history. Logoot removes deleted nodes but keeps a deleted-identifier set for idempotent remote deletes; its identifier depth grows under adversarial interleaving. These tradeoffs are the reason Yjs (an optimized YATA-style implementation with binary encoding) is used for the production editor.

## Limitations / next steps

- Measure large-document behavior and compaction strategies.
- Add an end-to-end benchmark that drives Yjs through TipTap/Hocuspocus rather than the standalone comparison types.
- Explore snapshot/GC policies for long-lived documents with heavy deletion.
