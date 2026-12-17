# Cobalt Astrolabe

Modular HTML5 Canvas + Vanilla JavaScript architecture for the 2D puzzle game **Cobalt Astrolabe**.

## Project Structure

```text
cobalt-astrolobe/
├── index.html                      # Entry HTML, HUD shell, stage container, script manifest
├── styles/
│   └── main.css                    # Desktop-responsive layout and 16:9 stage styling
└── src/
    ├── config/
    │   └── game-config.js          # Shared constants, game states, theme colors, key bindings
    ├── core/
    │   ├── astrolabe-system.js     # Two-ring rotation state, exact alignment, hit-testing
    │   ├── triangulation-system.js # 3/4-star reference geometry and triangulation validation
    │   ├── move-budget-system.js   # Move budget consumption, exact-match refunds & guard
    │   ├── tremor-system.js        # Moving magnetic ore tremors, warnings & solvability guard
    │   ├── audio-system.js         # Web Audio ambient drone & SFX respecting audio settings
    │   ├── game-state.js           # Core simulation state and timing
    │   └── game-app.js             # Central game initialization and requestAnimationFrame loop
    ├── levels/
    │   ├── level-registry.js       # Level definitions, star targets, budgets, tremor params
    │   ├── progression-store.js    # localStorage persistence for unlocks, summaries & settings
    │   └── level-manager.js        # Level selection, lock/unlock progression & summaries
    ├── controls/
    │   └── input-controller.js     # Keyboard & logical-coordinate pointer input normalizer
    ├── rendering/
    │   ├── menu-backdrop.js        # Animated cobalt mine, stars, particles & astrolabe rings
    │   ├── stage-renderer.js       # Underground cobalt mine stage & two-ring astrolabe
    │   └── canvas-renderer.js      # High-DPI responsive HTML5 Canvas renderer
    ├── ui/
    │   └── ui-manager.js           # DOM HUD, sector selector, and overlay manager
    └── main.js                     # DOMContentLoaded bootstrap entry point
```

## Naming Conventions

- **Files & Folders**: `kebab-case` (e.g., `game-app.js`, `canvas-renderer.js`)
- **Classes**: `PascalCase` (e.g., `GameApp`, `LevelManager`)
- **Methods & Variables**: `camelCase` (e.g., `selectLevel()`, `elapsedSeconds`)
- **Constants & State Maps**: `UPPER_SNAKE_CASE` (e.g., `GAME_CONFIG`, `GAME_STATES`)
- **CSS Classes**: BEM-inspired `kebab-case` (e.g., `.hud-bar__metrics`, `.ui-btn--primary`)

## Running Locally

### Option 1: Direct Browser Launch (Zero Setup)
Open `index.html` directly in any modern desktop browser (Chrome, Edge, Firefox). No build step or bundler is required.

### Option 2: Local HTTP Server (Recommended for Development)
Run a static server from the project root:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
