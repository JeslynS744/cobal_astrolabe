# Cobalt Astrolabe

**Cobalt Astrolabe** is a 2D astronomical puzzle game set inside deep underground cobalt mines. Operate a precision cobalt-alloy astrolabe, align its concentric altitude rings with hidden celestial star bearings, manage a strict move budget, and complete star-bearing triangulation before dawn seals the observatory shaft.

---

## Game Objective

Align both concentric altitude rings of the cobalt-alloy astrolabe to their target star bearings and confirm celestial triangulation before either:
1. Your **move budget** is exhausted, or
2. The **dawn limit** is reached.

---

## Gameplay Instructions

1. **Enter an Unlocked Level:** Start from the Main Menu (`Play`) and select an unlocked level. **Level 1** is unlocked by default; **Level 2** unlocks upon completing Level 1.
2. **Observe the Star-Bearing Reference:** Check the Star-Bearing Reference panel on the right for the level's reference stars (`3` stars in Level 1, `4` stars in Level 2) and your active ring's current angle.
3. **Select & Rotate Altitude Rings:** Select either the **Outer Ring** or **Inner Ring** and rotate it in fixed `15°` increments. Rotating one ring never alters the other.
4. **Manage Your Move Budget:**
   - Every valid rotation consumes `1` move.
   - Achieving an **exact bearing match** (`0°` error) immediately locks the ring with a glow effect and **refunds `1` step**.
   - Approximate or incorrect positions do not refund moves.
5. **Watch for Magnetic Ore Tremors (Level 2):**
   - Level 2 introduces periodic moving magnetic ore tremors (`Cooldown → 3s Warning → Active Surge`).
   - Tremors shift a targeted ring by `±15°` without consuming your move budget, while safety checks guarantee the puzzle never enters an unsolvable state.
6. **Confirm Triangulation:** Once all altitude rings are locked onto their target bearings, press `Enter` or click **Triangulate Bearings** before dawn reaches `100%`.

---

## Controls

### Keyboard
| Key | Action |
|---|---|
| `W` / `S` or `↑` / `↓` | Switch between Outer and Inner altitude rings |
| `1` / `2` | Directly select Outer Ring (`1`) or Inner Ring (`2`) |
| `A` / `D` or `←` / `→` | Rotate the selected altitude ring counter-clockwise / clockwise (`15°` steps) |
| `Enter` | Confirm / Triangulate star bearings (or enter Play from Main Menu) |
| `Space` / `P` | Pause or resume gameplay (freezes timers and preserves state) |
| `R` | Restart the current level |
| `Esc` | Pause/resume in stage, or return to the previous menu |

### Mouse
| Input | Action |
|---|---|
| **Left Click** on ring or ring list row | Select that altitude ring |
| **Click & Drag** around astrolabe center | Rotate the grabbed altitude ring in `15°` increments |
| **Scroll Wheel** | Step-rotate the hovered (or selected) ring |
| **HUD Buttons** | Toggle Audio Mute, Pause, Reset, Menu, or Triangulate Bearings |

*(Anti-repeat input debouncing prevents held keys or high-resolution trackpad scrolls from accidentally draining moves.)*

---

## Level Descriptions

### Level 1 – Introductory Astrolabe
- **Location:** Upper Cobalt Shaft (`Standard` difficulty)
- **Configuration:** `2` altitude rings, `3` reference stars (`α-Vega`, `β-Altair`, `γ-Deneb`), `12` moves budget, `120s` dawn window, **no active magnetic tremors**.
- **Focus:** Introduces independent ring alignment, exact-match step refunds, progressive first-time hints, and star-bearing triangulation.

### Level 2 – Magnetic Mine Challenge
- **Location:** Deep Magnetic Cobalt Vein (`Challenging` difficulty — unlocks after completing Level 1)
- **Configuration:** `2` altitude rings, `4` reference stars (`β-Rigel`, `α-Sirius`, `α-Capella`, `δ-Mintaka`), stricter `10`-move budget, tighter `90s` dawn window, and **active moving magnetic ore tremors**.
- **Focus:** Tests precise move planning and recovery under timed magnetic tremor warnings and controlled ring interference.

---

## Technologies Used

- **HTML5** & **HTML5 Canvas 2D** (high-DPI scaling & offscreen chassis caching)
- **CSS3** (responsive desktop grid, `16:9` aspect-ratio stage, custom properties)
- **Vanilla JavaScript (ES6+)** with zero external runtime dependencies
- **Web Audio API** (synthesized ambient cavern drone & SFX with mute/volume controls)
- **Browser `localStorage`** (persistent unlocks, completion summaries, and user settings)
- **Node.js `node:assert/strict`** (automated unit, E2E, and persistence test suites)

---

## Project Structure

```text
cobalt-astrolobe/
├── index.html                              # Desktop app shell, HUD, overlays, script manifest
├── styles/
│   └── main.css                            # Responsive 16:9 desktop styling & animations
├── src/
│   ├── config/
│   │   └── game-config.js                  # Constants, game states, bindings, timing & theme
│   ├── core/
│   │   ├── astrolabe-system.js             # Two-ring rotation, hit-testing & exact matching
│   │   ├── triangulation-system.js         # Multi-star geometry & triangulation validation
│   │   ├── move-budget-system.js           # Move deduction, exact-match refunds & locks
│   │   ├── tremor-system.js                # Magnetic tremor lifecycle & solvability guard
│   │   ├── audio-system.js                 # Web Audio ambience, SFX & mute management
│   │   ├── game-state.js                   # State machine & transition conflict guards
│   │   └── game-app.js                     # Central initialization & requestAnimationFrame loop
│   ├── levels/
│   │   ├── level-registry.js               # Level 1 & Level 2 static definitions
│   │   ├── progression-store.js            # localStorage serialization & hydration
│   │   └── level-manager.js                # Unlock progression, summaries & access checks
│   ├── controls/
│   │   └── input-controller.js             # Keyboard & pointer normalization + anti-repeat
│   ├── rendering/
│   │   ├── menu-backdrop.js                # Cobalt cavern & astrolabe landing backdrop
│   │   ├── stage-renderer.js               # Underground mine stage, rings & tremor VFX
│   │   └── canvas-renderer.js              # High-DPI canvas scaler & view router
│   ├── ui/
│   │   └── ui-manager.js                   # DOM HUD, screens, summaries & transitions
│   └── main.js                             # DOMContentLoaded entry point
└── tests/                                  # Automated Node.js test suites
```

---

## Setup & Execution Instructions

### Running the Game Locally
No build step or package installation is required.

1. **Option A — Direct Browser Launch:**
   Open `index.html` directly in any modern desktop browser (Chrome, Edge, Firefox).
2. **Option B — Local HTTP Server (Recommended):**
   From the project root directory, run:
   ```powershell
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.

### Running the Automated Test Suite
Requires Node.js (v18+):
```powershell
Get-ChildItem -Path tests -Filter *.test.js | ForEach-Object { node $_.FullName }
```
