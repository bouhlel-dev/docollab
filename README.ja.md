# Docollab（日本語）

Docollab は、リアルタイム共同編集に対応したリッチテキストエディタです。TypeScript モノレポで構成され、競合のない編集に Yjs + TipTap、コラボレーション基盤に Fastify + Hocuspocus、永続化に PostgreSQL、水平スケーリングに Redis、UI に Material Design 3 を使用しています。

## 機能

- リアルタイム共同編集（Yjs CRDT）
- プレゼンス：アバター、リモートカーソル、入力中/編集中/閲覧中/離席の状態
- アカウント、オーナー/編集者/閲覧者ロール、共有リンク
- バージョン履歴と復元
- オフライン対応：IndexedDB ミラー + 再接続時の同期
- i18n：英語・フランス語・日本語（切り替え、永続化、IME 入力に配慮）

## 起動方法

```powershell
npm install
npm run db:up
npm run dev:server   # ターミナル 1
npm run dev:web      # ターミナル 2
```

- Web: http://localhost:5173
- API: http://localhost:3001
- Health: http://localhost:3001/healthz
- Metrics: http://localhost:3001/metrics

デモアカウント:
- `demo@docollab.dev` / `docollab-demo`
- `teammate@docollab.dev` / `docollab-demo`

## 可観測性

```powershell
npm run obs:up
```

- Prometheus: http://localhost:9090
- Grafana: http://localhost:3003（`admin` / `docollab`）
- ダッシュボード: http://localhost:3003/d/docollab-overview

## テストとベンチマーク

```powershell
npm run test
npm run bench
npm run test:e2e   # サーバー起動済み
```

Playwright E2E は 3 クライアントの共同編集と axe アクセシビリティチェックを検証します。

## 本番用 Docker

```powershell
npm run docker:prod   # http://localhost:8080
npm run docker:prod:down
```

## 確認

```powershell
npm run typecheck
npm run test
npm run build
```

関連ドキュメント: [Design](docs/DESIGN.md), [CRDT](docs/CRDT.md), [English README](README.md).
