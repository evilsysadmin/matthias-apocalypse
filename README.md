# Matthias: Apocalypse

ShadowOps — original post-apocalyptic RPG inspired by ATOM RPG and classic Fallout. Matthias awakens in a failing shelter. Survive, repair the generator, bargain with a trader and leave for Colony 17.

## Local development

Node 22 recommended.

```sh
npm ci
npm test
npm run dev
npm run build
```

Open the root URL printed by Vite. Touch or click tiles to move. The action panel exposes nearby interactions; time advances through actions. Progress is local and isolated under `matthias-apocalypse:actions:v1`. No backend or account integration yet.

## Source and separation

This is a selective source migration from [Tactical Apocalypse prototype](https://github.com/evilsysadmin/tactical-shadowops/commit/36fa06f2fb409cada943168fc7150e7d94fa33cd) (Tactical base `afae7f9b432c7364c37faf85bd0816bc12a6baf4`). Original history remains there; this repository does not yet contain the complete Tactical source tree or Git history. Navigation and geometry are copied unchanged; the pure furniture footprint helper is extracted from its map-specific dependency. The prototype rules and UI are preserved, with a new root Vite entry and independent package identity. No Tactical cloud-save endpoints, deployment workflows or production assets are included.

## Next slices

1. Integrate the actual Tactical turn simulation and inventory through small adapters, retaining item identity and service history. Validate source dependencies and provenance before importing.
2. Cinematic isometric exploration and real combat transitions.
3. Attributes, perks, branching dialogue and quest state.
4. Colony 17, world travel, persistent companions, factions and scarcity.

No ATOM RPG assets, maps, characters or story are copied. This is a tribute with its own setting and identity.

## CI

Independent read-only test/build workflow. No deployment, secrets or publication. Browser validation remains separate.

## Chapter II — first encounter

Leaving the shelter unlocks an explicit transition into a second map. Approaching a fictional creature starts turn-based combat, using Tactical's original AP costs, movement cost and initiative module (copied unchanged from the pinned source commit above). The encounter adapter is deliberately small: one creature, abstract close-range damage, persistent HP and one-time XP. The full Tactical simulation and inventory are not imported yet. No real-time combat, external assets or new storage namespace.
