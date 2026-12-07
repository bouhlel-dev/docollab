export type SiteId = string;

export interface SequenceCrdt<T> {
  readonly kind: 'rga' | 'logoot';
  readonly siteId: SiteId;
  insert(index: number, value: T): void;
  delete(index: number): void;
  /** Visible values in order. */
  toArray(): T[];
  text(): string;
}

type RgaId = { site: SiteId; seq: number } | null;

interface RgaNode<T> {
  id: { site: SiteId; seq: number };
  left: RgaId;
  value: T;
  tombstone: boolean;
}

function idEq(a: RgaId, b: RgaId): boolean {
  if (a === null || b === null) return a === b;
  return a.site === b.site && a.seq === b.seq;
}

function idKey(id: { site: SiteId; seq: number }): string {
  return `${id.site}:${id.seq}`;
}

/**
 * RGA-like sequence CRDT.
 * - Inserts reference a left origin and are ordered deterministically among siblings.
 * - Deletes are tombstones (kept for causality), so memory grows with history.
 * - Good locality for sequential typing; simple and used as the basis of many editors.
 */
export class Rga<T> implements SequenceCrdt<T> {
  readonly kind = 'rga' as const;
  readonly siteId: SiteId;
  private clock = 0;
  private nodes: RgaNode<T>[] = [];

  constructor(siteId: SiteId) {
    this.siteId = siteId;
  }

  insert(index: number, value: T): void {
    const left = this.visibleIdAt(index - 1);
    this.clock += 1;
    const node: RgaNode<T> = {
      id: { site: this.siteId, seq: this.clock },
      left,
      value,
      tombstone: false,
    };
    this.integrate(node);
  }

  delete(index: number): void {
    const node = this.visibleNodeAt(index);
    if (node) node.tombstone = true;
  }

  toArray(): T[] {
    return this.nodes.filter((n) => !n.tombstone).map((n) => n.value);
  }

  text(): string {
    return this.toArray().join('');
  }

  /** Apply a remote insert (idempotent). */
  applyInsert(node: RgaNode<T>): void {
    if (this.nodes.some((n) => idEq(n.id, node.id))) return;
    this.clock = Math.max(this.clock, node.id.seq);
    this.integrate({ ...node });
  }

  /** Apply a remote delete/tombstone. */
  applyDelete(id: { site: SiteId; seq: number }): void {
    const node = this.nodes.find((n) => idEq(n.id, id));
    if (node) node.tombstone = true;
  }

  /** Serialize operations for replication. */
  operations(): { inserts: RgaNode<T>[]; deletes: Array<{ site: SiteId; seq: number }> } {
    return {
      inserts: this.nodes.map((n) => ({ ...n, id: { ...n.id }, left: n.left ? { ...n.left } : null })),
      deletes: this.nodes.filter((n) => n.tombstone).map((n) => ({ ...n.id })),
    };
  }

  mergeFrom(other: Rga<T>): void {
    for (const node of other.operations().inserts) this.applyInsert(node);
    for (const id of other.operations().deletes) this.applyDelete(id);
  }

  nodeCount(): number {
    return this.nodes.length;
  }

  tombstoneCount(): number {
    return this.nodes.filter((n) => n.tombstone).length;
  }

  private integrate(node: RgaNode<T>): void {
    // Find left origin position.
    let index = 0;
    if (node.left !== null) {
      const leftIndex = this.nodes.findIndex((n) => idEq(n.id, node.left));
      index = leftIndex === -1 ? this.nodes.length : leftIndex + 1;
    }

    // Skip over nodes that have the same left origin but a larger id (they win).
    while (index < this.nodes.length) {
      const current = this.nodes[index]!;
      if (!idEq(current.left, node.left)) break;
      if (compareId(current.id, node.id) > 0) {
        index += 1;
        continue;
      }
      // Same left origin and current.id < node.id => node goes before current.
      break;
    }

    // Also ensure we don't move past children of nodes we've skipped.
    // Standard RGA: scan forward while existing node's id is greater OR existing node
    // is a transitive descendant of a winning sibling. The simple sibling-scan above
    // is sufficient when we also skip descendants whose left origins appear after left.
    // For correctness in concurrent interleaving, advance past descendants of skipped siblings.
    this.nodes.splice(index, 0, node);
    this.fixOrder();
  }

  /**
   * Deterministic RGA tree ordering.
   * Children of the same left origin are ordered by descending id. A full
   * depth-first walk from the root produces a unique order independent of
   * merge/delivery order, which is required for convergence.
   */
  private fixOrder(): void {
    const byLeft = new Map<string, RgaNode<T>[]>();
    const rootKey = 'null';
    for (const node of this.nodes) {
      const key = node.left === null ? rootKey : idKey(node.left);
      const list = byLeft.get(key) ?? [];
      list.push(node);
      byLeft.set(key, list);
    }
    for (const list of byLeft.values()) {
      list.sort((a, b) => compareId(b.id, a.id));
    }

    const ordered: RgaNode<T>[] = [];
    const stack: RgaNode<T>[] = [...(byLeft.get(rootKey) ?? [])].reverse();
    const seen = new Set<string>();

    while (stack.length > 0) {
      const node = stack.pop()!;
      const k = idKey(node.id);
      if (seen.has(k)) continue;
      seen.add(k);
      ordered.push(node);
      const children = byLeft.get(k) ?? [];
      // push in reverse so highest-id child is visited first
      for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]!);
    }

    // Fallback: keep any nodes with missing origins (should not happen).
    if (ordered.length !== this.nodes.length) {
      for (const node of this.nodes) {
        if (!seen.has(idKey(node.id))) ordered.push(node);
      }
    }

    this.nodes = ordered;
  }

  private visibleNodeAt(index: number): RgaNode<T> | undefined {
    let seen = -1;
    for (const node of this.nodes) {
      if (node.tombstone) continue;
      seen += 1;
      if (seen === index) return node;
    }
    return undefined;
  }

  private visibleIdAt(index: number): RgaId {
    if (index < 0) return null;
    return this.visibleNodeAt(index)?.id ?? (this.lastVisibleId() ?? null);
  }

  private lastVisibleId(): RgaId {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i]!;
      if (!node.tombstone) return node.id;
    }
    return null;
  }
}

function compareId(
  a: { site: SiteId; seq: number },
  b: { site: SiteId; seq: number },
): number {
  if (a.seq !== b.seq) return a.seq - b.seq;
  if (a.site === b.site) return 0;
  return a.site < b.site ? -1 : 1;
}

// ---------------------------------------------------------------------------
// Logoot
// ---------------------------------------------------------------------------

export type LogootIdent = Array<{ pos: number; site: SiteId }>;

interface LogootNode<T> {
  ident: LogootIdent;
  value: T;
}

function identEq(a: LogootIdent, b: LogootIdent): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.pos !== b[i]!.pos || a[i]!.site !== b[i]!.site) return false;
  }
  return true;
}

function compareIdent(a: LogootIdent, b: LogootIdent): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    const bi = b[i];
    if (!ai) return -1;
    if (!bi) return 1;
    if (ai.pos !== bi.pos) return ai.pos - bi.pos;
    if (ai.site !== bi.site) return ai.site < bi.site ? -1 : 1;
  }
  return 0;
}

const BASE = 1024;

/**
 * Logoot-like sequence CRDT.
 * - Each character gets a dense position identifier between its neighbors.
 * - Ordering is derived from identifiers, so no tombstones are required for ordering.
 * - Deletes remove visible nodes locally but the implementation keeps a tombstone set
 *   of deleted identifiers for idempotent remote deletes.
 * - Can generate long identifiers under heavy interleaving (a known Logoot tradeoff).
 */
export class Logoot<T> implements SequenceCrdt<T> {
  readonly kind = 'logoot' as const;
  readonly siteId: SiteId;
  private clock = 0;
  private nodes: LogootNode<T>[] = [];
  private deleted = new Set<string>();

  constructor(siteId: SiteId) {
    this.siteId = siteId;
  }

  insert(index: number, value: T): void {
    const left = this.identAt(index - 1);
    const right = this.identAt(index);
    this.clock += 1;
    const ident = this.allocBetween(left, right);
    this.applyInsert({ ident, value });
  }

  delete(index: number): void {
    const node = this.visibleNodeAt(index);
    if (!node) return;
    this.deleted.add(this.identKey(node.ident));
    this.nodes = this.nodes.filter((n) => !identEq(n.ident, node.ident));
  }

  toArray(): T[] {
    return this.nodes.map((n) => n.value);
  }

  text(): string {
    return this.toArray().join('');
  }

  applyInsert(node: LogootNode<T>): void {
    const key = this.identKey(node.ident);
    if (this.deleted.has(key)) return;
    if (this.nodes.some((n) => identEq(n.ident, node.ident))) return;
    // track clock from site segments
    for (const part of node.ident) {
      if (part.site === this.siteId) this.clock = Math.max(this.clock, part.pos);
    }
    let i = 0;
    while (i < this.nodes.length && compareIdent(this.nodes[i]!.ident, node.ident) < 0) i++;
    this.nodes.splice(i, 0, { ident: node.ident.map((p) => ({ ...p })), value: node.value });
  }

  applyDelete(ident: LogootIdent): void {
    this.deleted.add(this.identKey(ident));
    this.nodes = this.nodes.filter((n) => !identEq(n.ident, ident));
  }

  operations(): { inserts: LogootNode<T>[]; deletes: LogootIdent[] } {
    return {
      inserts: this.nodes.map((n) => ({ ident: n.ident.map((p) => ({ ...p })), value: n.value })),
      deletes: [...this.deleted].map((k) => this.parseIdentKey(k)),
    };
  }

  mergeFrom(other: Logoot<T>): void {
    for (const id of other.deletedKeys()) this.deleted.add(id);
    for (const node of other.operations().inserts) this.applyInsert(node);
    // remove any nodes that are known deleted
    this.nodes = this.nodes.filter((n) => !this.deleted.has(this.identKey(n.ident)));
  }

  nodeCount(): number {
    return this.nodes.length;
  }

  deletedCount(): number {
    return this.deleted.size;
  }

  maxIdentDepth(): number {
    return this.nodes.reduce((m, n) => Math.max(m, n.ident.length), 0);
  }

  private deletedKeys(): string[] {
    return [...this.deleted];
  }

  private visibleNodeAt(index: number): LogootNode<T> | undefined {
    return this.nodes[index];
  }

  private identAt(index: number): LogootIdent | null {
    if (index < 0) return null;
    const node = this.nodes[index];
    return node ? node.ident : null;
  }

  private allocBetween(left: LogootIdent | null, right: LogootIdent | null): LogootIdent {
    const depth = Math.max(left?.length ?? 1, right?.length ?? 1, 1);
    for (let d = 1; d <= depth + 2; d++) {
      const l = this.posAt(left, d, 'left');
      const r = this.posAt(right, d, 'right');
      if (r - l > 1) {
        const pos = l + 1 + Math.floor(Math.random() * Math.min(r - l - 1, BASE));
        const prefix = (left ?? []).slice(0, d - 1).map((p) => ({ ...p }));
        // Ensure prefix is >= left prefix and < right prefix at this depth.
        while (prefix.length < d - 1) prefix.push({ pos: 0, site: '' });
        return [...prefix, { pos, site: this.siteId }];
      }
    }
    // fallback: extend
    const prefix = (left ?? []).map((p) => ({ ...p }));
    prefix.push({ pos: this.clock || 1, site: this.siteId });
    return prefix;
  }

  private posAt(ident: LogootIdent | null, depth: number, side: 'left' | 'right'): number {
    const part = ident?.[depth - 1];
    if (part) return part.pos;
    return side === 'left' ? 0 : BASE;
  }

  private identKey(ident: LogootIdent): string {
    return ident.map((p) => `${p.pos}~${p.site}`).join('.');
  }

  private parseIdentKey(key: string): LogootIdent {
    if (!key) return [];
    return key.split('.').map((part) => {
      const idx = part.indexOf('~');
      return { pos: Number(part.slice(0, idx)), site: part.slice(idx + 1) };
    });
  }
}

export function compareSequences(
  name: string,
  rga: Rga<string>,
  logoot: Logoot<string>,
): {
  name: string;
  rgaText: string;
  logootText: string;
  rgaNodes: number;
  rgaTombstones: number;
  logootNodes: number;
  logootDeleted: number;
  logootMaxDepth: number;
} {
  return {
    name,
    rgaText: rga.text(),
    logootText: logoot.text(),
    rgaNodes: rga.nodeCount(),
    rgaTombstones: rga.tombstoneCount(),
    logootNodes: logoot.nodeCount(),
    logootDeleted: logoot.deletedCount(),
    logootMaxDepth: logoot.maxIdentDepth(),
  };
}
