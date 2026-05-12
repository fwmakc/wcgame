# WarCraft 2 RTS Prototype — Game Design

## Architecture
- **Map**: 48x48 tile grid, 32px tiles
- **Terrain**: grass, water, forest, gold mine, rock
- **Units**: Peasant (gather), Footman (melee), Archer (ranged)
- **Buildings**: Town Hall (peasants), Barracks (military), Farm (food cap)
- **Pathfinding**: A* on tile grid
- **AI**: Rule-based opponent (gather, build, train, attack)
- **Rendering**: Canvas 2D, top-down, camera with WASD scroll

## Unit Stats

| Unit | HP | ATK | Range | Speed | Gold | Wood | Train Time |
|------|----|-----|-------|-------|------|------|------------|
| Peasant | 30 | 2 | 1.3 | 1.5 | 400 | 0 | 180 |
| Footman | 60 | 8 | 1.3 | 2.0 | 200 | 0 | 120 |
| Archer | 40 | 6 | 5.5 | 1.8 | 250 | 50 | 150 |

## Building Stats

| Building | HP | Size | Gold | Wood | Produces | Food |
|----------|-----|------|------|------|----------|------|
| Town Hall | 500 | 3x3 | - | - | Peasant | 0 |
| Barracks | 400 | 3x3 | 500 | 200 | Footman, Archer | 0 |
| Farm | 200 | 2x2 | 200 | 200 | - | 4 |

## Controls
- WASD / Arrow keys: scroll camera
- Left click: select unit/building
- Left drag: box select
- Right click: move / attack / gather (context-sensitive)
- Escape: cancel build mode

## Resources
- **Gold** — from gold mines (infinite, 100 per trip)
- **Wood** — from forests (depletes, 80 per trip, tree removed)
- **Food** — from Farms, limits max units

## Win/Lose
- Win: destroy enemy Town Hall
- Lose: your Town Hall destroyed

## Ideas / TODO
- [ ] Fog of war
- [ ] Unit group hotkeys (Ctrl+1-9)
- [ ] More unit types (Knight, Catapult, Mage)
- [ ] More buildings (Lumber Mill, Blacksmith, Tower)
- [ ] Unit upgrade system
- [ ] Sound effects
- [ ] Better map generation (guaranteed paths between starts)
- [ ] Multiple difficulty levels
- [ ] Save/Load game (localStorage)
- [ ] Multiplayer (WebRTC)
- [ ] Attack animations / projectiles for archers
- [ ] Rally points for buildings
- [ ] Right-click repeat gathering (auto-loop)
