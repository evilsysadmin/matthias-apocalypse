# Matthias: Apocalypse

ShadowOps — original post-apocalyptic RPG inspired by ATOM RPG and classic Fallout. Matthias awakens in a failing shelter. Survive, repair the generator, bargain with a trader and leave for Colony 17.

## Local quick start (Docker)

Requires Docker Engine and Docker Compose v2. From the repository root:

```sh
docker compose up --build -d --wait
```

Open [http://localhost:4173](http://localhost:4173). The container builds the locked frontend dependencies and serves the production bundle through Vite's **local preview** server (not a public production server). No database, secrets, cloud account or backend are required. The default published port is loopback-only.

```sh
docker compose logs -f apocalypse
docker compose down
# Optional alternate local port:
APOCALYPSE_PORT=4183 docker compose up --build -d --wait
```

For a temporary test on a trusted LAN, explicitly set `APOCALYPSE_BIND=0.0.0.0` and use the Linux machine's LAN IP on your phone. The preview has no authentication; do not expose it to the Internet. Saves live in each browser's localStorage: changing the hostname or port creates a separate save origin. Rebuild the image when the source changes.

## Local development

Node 22 recommended. Vite provides hot reload for direct development; Phaser 3 is available for the eventual game view, but the current prototype renders HTML/CSS and uses plain JavaScript rules and extracted Tactical helpers.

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

Independent read-only test/build workflow plus local Compose build and browser smoke against its running service. No deployment, secrets or publication.

To run the smoke test locally against the Compose service (or a running `npm run preview`):

```sh
npm ci
npx playwright install chromium
npm run smoke
```

The smoke checks all three chapters on desktop and a mobile viewport, including turn combat and save replay. Use `APOCALYPSE_URL` to test a different local origin.

## Chapter II — first encounter

Leaving the shelter unlocks an explicit transition into a second map. Approaching a fictional creature starts turn-based combat, using Tactical's original AP costs, movement cost and initiative module (copied unchanged from the pinned source commit above). The encounter adapter is deliberately small: one creature, abstract close-range damage, persistent HP and one-time XP. The full Tactical simulation and inventory are not imported yet. No real-time combat, external assets or new storage namespace.

## Chapter III — Colonia 17

The authored settlement adds four characters (Vega, Iria, Bruno and Mara),
a persistent quest journal, three mutually exclusive outcomes for the water
regulator, and a finite-stock market and clinic. Technique/Charisma checks
unlock alternative solutions and prices; faction reputation affects future
purchases and treatment. No random quest generation or backend is involved.
Existing Chapter I/II action logs retain the same meaning and can explicitly
enter Colonia after arriving. The default view is now an illustrated Phaser scene; the responsive
HTML/CSS tactical map remains available as an alternative.

The test suite covers all quest outcomes, skill gates, proximity, finite
stock, reward replay and old saves. The Compose browser smoke now reaches
Chapter III and verifies distinct desktop/mobile outcomes and persistence.


## Isometric scene (Phaser)

The default view renders the authored shelter, wasteland and Colonia 17
using a Phaser Canvas scene. Floor and cutaway wall geometry are projected
from the same maps used by the RPG rules; the renderer never changes
navigation or save data. Click/tap the ground or a nearby character, switch
to the original accessible tactical grid, or use the camera button to
focus on Matthias. The visual interpolation is cosmetic, not a second
simulation.

Nine original, AI-generated transparent WebP assets are bundled locally
under `apocalypse/assets/` (Matthias, Iria, Vega, Bruno, Mara, creature,
generator, pump and crate). They are static sprite prototypes with bottom
center anchors; replacement SpriteForge artwork can use the same filenames.
The scene also bundles `terrain.webp`, an original 2×3 material atlas
(concrete, asphalt, soil, gravel, brick and stone, row-major), resized to
384×576 and compressed to WebP. The environment projects the atlas into
isometric floors and cutaway walls, with deterministic wear, ground decals,
and region-specific lighting. The shelter uses industrial concrete, the
wasteland uses dry ground and broken asphalt, and Colonia 17 uses brick,
gravel and reclaimed concrete. A missing atlas falls back to solid materials
without losing isometric interaction. Static ground and walls are cached
per map: moving, talking or taking a combat turn does not rebuild them.
The generator and the water pump have cosmetic state-dependent light pools.

There are no external asset requests or cloned game assets. The art is still
an early static prototype: directional animation, larger authored scenes,
more illustrated props and camera panning remain future work.
Phaser is lazy loaded; if the renderer fails the grid still works.

Projection/camera unit tests and the Compose browser smoke verify the
isometric canvas, movement, NPC click, zoom, switching to the tactical
view, progression and saved-game replay on desktop and a mobile viewport.
The smoke also verifies atlas loading, static-layer reuse, region transitions
and the missing-atlas fallback.
