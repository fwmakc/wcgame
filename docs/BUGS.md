# Known Bugs

## Active

### River blocks starting area
- **Severity**: High
- **Desc**: River generation can sometimes cut through player or AI starting zone, making Town Hall placement fail
- **Repro**: Random, depends on seed
- **Fix idea**: Force river away from start zones (y < 10 and y > 38)

### Units stack on same tile
- **Severity**: Low
- **Desc**: Multiple units can occupy the same tile position
- **Fix idea**: Improve separation force or add tile reservation system

### AI doesn't rebuild destroyed buildings
- **Severity**: Medium
- **Desc**: If AI buildings are destroyed, it never replaces them
- **Fix idea**: Add rebuild checks to updateAI()

### AI only trains Footmen
- **Severity**: Low
- **Desc**: AI never trains Archers from Barracks
- **Fix idea**: Add random unit type selection in AI training logic

### moveAlongPath ignores map changes
- **Severity**: Medium
- **Desc**: While a unit moves along its A* path, the map can change (tree chopped, building placed, tile depleted). The unit blindly follows the old path through now-blocked tiles. This can cause units to walk through walls, forests, gold mines, or newly placed buildings.
- **Repro**: Send a peasant to gather wood, then build a building on its path before it arrives
- **Fix ideas**:
  1. **Abort on blocked waypoint** — in `moveAlongPath`, check if the next waypoint tile is blocked. If so, clear path → idle. Simple but units may get stuck mid-route.
  2. **Repath on blocked waypoint** — if next waypoint is blocked, recalculate path from current position to original destination. More robust but costs A* per frame for blocked units.
  3. **Periodic path validation** — every N frames, re-check that the remaining path is still valid. Cheaper than full repath but has latency.

### Separation only affects stopped units
- **Severity**: Low
- **Desc**: `separation()` skips units with an active path (`hasActivePath`). When multiple units arrive at the same destination simultaneously, they stack on the same tile because they were all moving when they should have been separating.
- **Fix idea**: Apply separation to all units, or add a post-movement collision resolution pass

## Fixed

### ~CORS error on file:// protocol~
- Game.js couldn't load from file:// due to browser security
- **Fix**: Inlined JS into index.html

### ~Null reference in initGame~
- `Cannot read properties of null (reading 'tx')` when Town Hall placement fails
- **Fix**: Added fallback positions + early return with error message

### ~Null reference on attack targets~
- Dead/removed entities could leave dangling target references
- **Fix**: Added null/HP checks before accessing target properties
