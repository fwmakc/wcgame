# AGENTS.md

## Project: WarCraft 2-style RTS Prototype

## Build & Run
- Edit `src/game.ts` -> run `node build.js` -> open `dist/index.html` in browser
- `dist/index.html` — single-file game (HTML+CSS+JS inlined), auto-generated

## Project Files
- `src/main.ts` — entry point, game loop, init
- `src/style.css` — styles
- `src/index.html` — HTML template (uses `${CSS}` and `${JS}` placeholders)
- `src/types/` — shared type definitions (common, unit, building, map)
- `src/constants/` — game data (units, buildings, config)
- `src/core/` — pure logic (pathfind, entities, combat)
- `src/map/` — map generation and tile utils
- `src/state/` — game state management
- `src/input/` — mouse and keyboard handlers
- `src/render/` — all Canvas drawing (terrain, buildings, units, ui, minimap)
- `src/ai/` — AI opponent strategy
- `dist/index.html` — built game (do not edit directly)
- `docs/GAME.md` — game design, architecture, controls, status, ideas
- `docs/BUGS.md` — known bugs tracker
- `docs/LOG.md` — dev changelog

## Commands
- Build: `node build.js`
- Type check: `npx tsc --noEmit`
- Lint: none

## Code Style & Architecture Guidelines

### File Organization
- Data-Oriented Programming: data (types, interfaces) separate from behavior (functions)
- Group by domain into folders, not flat files
- Every domain folder has its own `types.ts` and function modules

```
src/
├── types/           # shared type definitions
│   ├── index.ts     # re-exports
│   ├── common.ts    # Point, TileCoord, Resources, etc.
│   ├── unit.ts      # Unit, UnitState, UnitDef, CarryType
│   ├── building.ts  # Building, BuildingDef
│   └── map.ts       # TileType, MapData
├── constants/       # game data (read-only defs, configs)
│   ├── index.ts
│   ├── units.ts     # UDEF
│   ├── buildings.ts # BDEF
│   └── game.ts      # T, MW, MH, speeds, etc.
├── core/            # pure logic, no DOM
│   ├── pathfind.ts
│   ├── combat.ts
│   ├── resources.ts
│   └── entities.ts  # spawn, place, find nearest
├── map/             # map generation
│   ├── generate.ts
│   └── utils.ts     # tileBlocked, inBounds
├── ai/              # AI opponent
│   ├── strategy.ts
│   └── actions.ts
├── render/          # all drawing (Canvas)
│   ├── terrain.ts
│   ├── buildings.ts
│   ├── units.ts
│   ├── ui.ts
│   └── minimap.ts
├── input/           # mouse, keyboard, minimap
│   ├── mouse.ts
│   ├── keyboard.ts
│   └── commands.ts  # cmdMove, cmdAttack, cmdGather, cmdReturn
├── state/           # game state management
│   └── game-state.ts
├── main.ts          # entry point, game loop, init
└── index.ts         # barrel re-export
```

### TypeScript Rules
- `strict: true` — no `any`, no implicit casts, no non-null assertions unless absolutely necessary
- Use `enum` for tile types, unit types, building types (not magic numbers)
- Use `interface` for data shapes, `type` for unions and aliases
- All function parameters and return types must be explicit
- Prefer `readonly` for data that shouldn't mutate (defs, config)
- Use `as const` for constant objects
- Prefer immutability patterns — return new objects over mutation where practical

### Naming
- `PascalCase` for interfaces, types, classes, enums
- `camelCase` for functions, variables, properties
- `UPPER_SNAKE` for true constants
- Descriptive names — no single-letter vars except loop counters (`i`, `j`)
- Boolean vars prefixed with `is`, `has`, `can`

### Functions
- Pure functions where possible (no side effects, no global state mutation)
- Keep functions under 40 lines; extract helpers
- No nested ternaries — use `if/else` or early returns
- Avoid deep nesting (>3 levels) — guard clauses, extract functions

### Game Architecture
- Game state should be a single object (not scattered globals)
- Separate update logic from rendering (update -> render pipeline)
- Events/commands as data, not scattered switch statements
- Entity-Component approach where practical (unit has components, not giant Unit interface)

### Import/Export
- Use ES module syntax (`import`/`export`)
- Re-export from barrel files (`src/index.ts`) for clean imports
- No circular dependencies

### When adding new features
1. Define types first in `types.ts`
2. Add constants/defs if needed in `constants.ts`
3. Implement logic in domain module
4. Wire into game loop or event handlers
5. Run `npx tsc --noEmit` to verify
6. Run `node build.js` to rebuild
