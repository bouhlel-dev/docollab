# Docollab (Français)

Docollab est un éditeur de texte riche collaboratif en temps réel. Le monorepo TypeScript utilise Yjs + TipTap pour l’édition sans conflit, Fastify + Hocuspocus pour la collaboration, PostgreSQL pour la persistance, Redis pour la montée en charge horizontale et une interface Material Design 3.

## Fonctionnalités

- Édition collaborative en temps réel (CRDT Yjs)
- Présence : avatars, curseurs distants, état saisie/édition/lecture/inactif
- Comptes, rôles propriétaire/éditeur/lecteur, liens de partage
- Historique des versions et restauration
- Hors ligne : miroir IndexedDB + resynchronisation à la reconnexion
- i18n : anglais, français, japonais (sélecteur, persistance, saisie IME sûre)

## Démarrage

```powershell
npm install
npm run db:up
npm run dev:server   # terminal 1
npm run dev:web      # terminal 2
```

- Web : http://localhost:5173
- API : http://localhost:3001
- Santé : http://localhost:3001/healthz
- Métriques : http://localhost:3001/metrics

Comptes de démo :
- `demo@docollab.dev` / `docollab-demo`
- `teammate@docollab.dev` / `docollab-demo`

## Observabilité

```powershell
npm run obs:up
```

- Prometheus : http://localhost:9090
- Grafana : http://localhost:3003 (`admin` / `docollab`)
- Tableau de bord : http://localhost:3003/d/docollab-overview

## Tests et benchmarks

```powershell
npm run test
npm run bench
npm run test:e2e   # serveurs démarrés
```

Le test E2E Playwright couvre la collaboration à 3 navigateurs et les contrôles d’accessibilité axe.

## Docker de production

```powershell
npm run docker:prod   # http://localhost:8080
npm run docker:prod:down
```

## Vérification

```powershell
npm run typecheck
npm run test
npm run build
```

Voir aussi : [Design](docs/DESIGN.md), [CRDT](docs/CRDT.md), [English README](README.md).
