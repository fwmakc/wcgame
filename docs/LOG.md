# Dev Log

## Session 1 — 2026-05-03

### Created
- `index.html` — single-file game (HTML+CSS+JS inlined)
- `game.js` — source code (24KB)
- `AGENTS.md` — project docs

### Features implemented
- Map generation (grass, water river, forests, gold mines)
- 3 unit types: Peasant, Footman, Archer
- 3 building types: Town Hall, Barracks, Farm
- A* pathfinding on tile grid
- Resource gathering (gold from mines, wood from forests)
- Unit training from buildings
- Building placement (select peasant -> build button -> click map)
- Combat (melee + ranged)
- Box selection + click selection
- Minimap
- Simple AI opponent (gathers, builds barracks/farms, trains units, attacks)
- Win/lose condition (destroy enemy Town Hall)

### Bugs fixed
- CORS error: `file://` blocked external `game.js` -> inlined JS into HTML
- Null reference in `initGame`: added fallback positions + null checks for Town Hall placement
- Null reference on attack targets: added guard for dead/removed entities
