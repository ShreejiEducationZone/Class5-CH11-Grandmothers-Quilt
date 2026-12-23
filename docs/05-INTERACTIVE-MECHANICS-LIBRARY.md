# 05 — Interactive Mechanics Library

This chapter reverse-engineers all **11 reusable interactive game engines** built across Chapter 1 so future chapters can reuse battle-tested UX patterns instead of reinventing mechanics from scratch.

---

## Mechanic 1: Unified Pointer Drag-and-Drop + Tap Fallback
**Used in:** `Page6` (Planks), `Page7WordBuilder` (Word Tiles), `Page8` (Mountain Trail), `Page10` (Digit Swap), `Page20` (Magic 9), `Page22` (6-Card Sorter).

### Why Not HTML5 `draggable="true"`?
HTML5 Drag API breaks on touchscreens, iPads, and classroom interactive smartboards, and locks ghost styling. Instead, **always build pointer-event drag with a `< 6px` tap fallback**:

### Exact Implementation Pattern
```tsx
interface ActiveDrag {
  itemId: string;
  sourceSlot: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

// 1. On draggable item:
//    - Add `data-no-tap="true"` so useDoubleTapHandler ignores it
//    - Set `style={{ touchAction: 'none' }}` to prevent browser scroll hijacking
//    - onPointerDown: e.preventDefault(); setActiveDrag({ ...initial, hasMoved: false })

// 2. Global window listeners in useEffect([activeDrag]):
//    - pointermove: if Math.hypot(dx, dy) > 6 -> hasMoved = true; run hitTest(e.clientX, e.clientY) using slotRefs[i].getBoundingClientRect() with generous padding (pad = 10..16px)
//    - pointerup:
//        if (hasMoved) -> drop into hitSlot (or swap if target occupied, or return to tray if dropped outside)
//        else -> FALLBACK TO TAP: select item on 1st tap, place/swap on 2nd tap (or place into firstEmpty slot)!

// 3. Render floating fixed portal ghost when activeDrag?.hasMoved:
//    position: 'fixed', left: activeDrag.currentX, top: activeDrag.currentY, transform: 'translate(-50%, -50%)', zIndex: 9999, pointerEvents: 'none'
```
- **Why this rocks:** Works smoothly with mouse drag, smartboard finger drag, AND 2-tap clicking for accessibility.

---

## Mechanic 2: Interactive SVG Number Lines (3 Flavors)
**Used in:** `Page8`, `Page9`, `Page11`, `Page13`, `Page14`.

| Flavor | Reference | Mechanics |
| :--- | :--- | :--- |
| **Live Locator Pin Line** | `Page8` (`0–80,000`) | Hovering/dragging any tray or slot card lights up a dashed vertical line + circle + value pill at its exact coordinate (`((val - min) / (max - min)) * span + leftX`). |
| **Tap-to-Reveal Tick Blanks** | `Page9` (4 lines) | 10 ticks with dashed `?` boxes below. Tapping reveals numbers; once all boxes open, animated comparison pins (`compareA` vs `compareB`) drop from above the line. |
| **Animated Hop-Arc Line** | `Page11` (30 rounds) & `Page13` | `11` evenly spaced ticks (bold major ends + midpoint + lighter minor ticks), blue dashed pin for `startNum`, plus quadratic SVG hop arcs (`M x1 y Q midX y-46 x2 y`) with pill badges (`+2`, `+10`, `-200`). |
| **Hover-Sync Multi-Line** | `Page14` (`BareNumberLine`) | Hovering MCQ option card `A` highlights matching points on 1–4 stacked bare SVG number lines in blue/rose/emerald! |

---

## Mechanic 3: Raised-Cosine Physics Car Hill (`Page12`)
**Used in:** `Page12` (12 Rounding Table questions).
- **Smooth Hill Equation (zero sharp corners, level at valleys `u=0,1` and peak `u=0.5`):**
  ```ts
  const s = Math.sin(Math.PI * clamp(u, 0, 1));
  const x = HILL_LEFT_X + HILL_SPAN_X * u;
  const y = HILL_BASE_Y - HILL_HEIGHT * s * s;
  const angleDeg = (Math.atan((-HILL_HEIGHT * Math.PI * Math.sin(2 * Math.PI * u)) / HILL_SPAN_X) * 180) / Math.PI;
  ```
- **Physics Feel:**
  - Dragging `<g>` along the hill (`setPointerCapture`) updates `carU` and spins wheels proportionally (`wheelDeg += delta * 720`).
  - Picking the correct side smoothly animates via `requestAnimationFrame` cubic ease-in-out to `u = 0.03` or `0.97`.
  - Picking the wrong side drives partway (`0.24` or `0.76`) and **rolls back** to `startU`!

---

## Mechanic 4: Arcade Place-Value Token Machine (`Page5`)
**Used in:** `Page5` (25 rounds teaching 5-digit decomposition).
- 5 color-coded token columns (`TTh` `10,000`, `Th` `1,000`, `H` `100`, `T` `10`, `O` `1`) with `+` / `-` buttons.
- Clicking `+` spawns a **flying token chip** animating from button → slot counter.
- Live mechanical **scrolling digit reels** snap vertically with spring physics as digits `0..9` change.
- Live expanded equation strip below updates in real time (`40,000 + 3,000 + 0 + 50 + 2 = 43,052`).

---

## Mechanic 5: Word-Tile & Custom Keypad Builders (`Page3`, `Page7`, `Page7WordBuilder`)
- **Train Coach Word Builder (`Page7`) & Word Tray (`Page7WordBuilder`):** Categorizes English number words into clean color-coded pockets (**Ones** `one..nine`, **Teens** `eleven..nineteen`, **Tens** `twenty..ninety`, **Place Words** `Thousand`, `Hundred`). Clicking or dragging tiles builds coaches on a locomotive or slots in order.
- **Engine Numeric Keypad (`Page7`, `Page3`):** Custom on-screen keypad (`0..9`, `,`, `Backspace`, `Clear`) built directly into the train engine or staircase card so touch/smartboard users never have to summon an awkward OS keyboard!

---

## Mechanic 6: Interactive Comma Placement Box (`CommaPlacementBox.tsx`, `Page4`)
**Component:** `src/components/ui/CommaPlacementBox.tsx`
- Renders each digit of a number in a large slate box with **clickable comma-gap buttons between every digit pair**.
- Supports **2 modes**:
  - `mode="indian"` (places `,` after thousands & lakhs)
  - `mode="international"` (every 3 digits)
- **Visual Signifiers:** Hovering a gap previews a translucent comma; active gaps render a bold raised blue comma pill; on check, correctly placed commas turn green while missing/wrong gaps highlight rose/amber.

---

## Mechanic 7: Tap-to-Reveal `?` Equation & Multi-Blank Regrouping (`Page22`, `Page23`)
- **Single-Tap `?` Reveal (`Page22 Q1–Q3`, `Page11`, `Page13`):** Dashed amber pill buttons (`bg-amber-50 border-dashed border-amber-500`) flip smoothly to solid emerald (`bg-emerald-50 border-emerald-500`) on click.
- **Multi-Blank Regrouping (`Page23 Q8`):** Displays flexible equivalent forms (e.g., `983 = [?] Tens + [?] Ones` or `5,038 = [?] Hundreds + 38 Ones`) with an active amber-ringed blank selector and live balance indicator (`Live Sum: 983 / 983`).

---

## Mechanic 8: Stateful Logic Puzzles with History & Auto-Solve (`Page18`, `Page24`)
- **River Crossing (`Page18`):** Full snapshot undo stack (`history[]`), dynamic `checkHazard(positions, boatSide)` validator, context-sensitive `dynamicClue` inspecting live positions, animated rowing boat (`x: 210 ↔ 590`, oar rotation), and a **7-step Auto-Solve Demo** (`SOLUTION_STEPS` with 2-second paced timers).
- **King's Horses Chopat (`Page24`):** 4×4 perimeter grid (`12` border rooms enclosing a `2×2` Royal Darbar courtyard), `CORNER_INDICES = {0, 3, 6, 9}`, live wall counter pills (`Top: 5/5`, `Right: 5/5`, `Bottom: 5/5`, `Left: 5/5`) that glow blue when hovering a room affecting those two walls, plus an animated **horse-by-horse SVG arrow inspection sweep** highlighting corners with `★ 2× Count!`.

---

## Mechanic 9: Turn-Based Optimal AI Opponent (`Page19`)
**Used in:** `Page19` (Pile of Pebbles — 2-pile Nim game).
- **Interactive Stack Mechanics:** Hovering any pebble highlights *that pebble and all pebbles stacked above it* with a floating `Pick N` pill.
- **AI Strategy Engine:**
  - When `piles.A !== piles.B`: AI takes `Math.abs(piles.A - piles.B)` from the larger pile to equalize them (guaranteed winning state!).
  - When `piles.A === piles.B`: AI picks randomly (`1..min(3, avail)`), giving the student a guaranteed win if the student mirrors the AI!
- Includes `"You 1st" / "Sezy 1st"` toggle, pile size presets (`1, 2, 3, 7`), `"How to Play"` modal, and `"Auto"` Sanju-vs-Mira scripted demo.

---

## Mechanic 10: Parameter Sliders & Embedded Teddy Calculator (`Page16`, `Page17`)
- **`TeddyCalculator` (`Page16`):** Custom SVG/CSS bear-shaped calculator with 3D pressed buttons (`border-b-[3px] active:translate-y-0.5`), emerald LCD screen, expression history line, `AC`, backspace, `+ − × ÷ =`, and `resetKey` auto-clear when advancing questions.
- **Multiplier Explorer Sliders (`Page17`):** Paired `-` / `+` stepper buttons + `<input type="range">` controls updating multiplication results live with dynamic `4-digit` vs `5-digit` threshold color transitions (`amber` → `emerald` → `indigo`).

---

## Mechanic 11: Fullscreen Cinematic Story & Animated Terrain Tracks (`Page1`, `Page15`)
- **Fullscreen Photo Intro (`Page1`, `Page15`):** `object-cover` photo + `bg-gradient-to-t from-black/95 via-black/50 to-transparent` gradient + typewriter text reveal (`35ms/char`) with blinking cursor. Tap once to complete typing immediately; tap again to enter interactive slide.
- **Terrain-Adaptive SVG Tracks (`Page15`):** 8 speed levels (`4 km` foot → `12 km` bullock cart → `15 km` bike → `60 km` bus → `90 km` train → `800 km` plane → `1,200 km` jet → `40,000 km` spacecraft) each render custom parallax backgrounds (desert dunes, town road, highway, curved rail tracks, volumetric clouds, starry space) + live animated `1-Hour Clock` (`strokeDashoffset: 88 → 0`) + ease-out `km` odometer counter.

---

## Mechanic 12: Radial Vertex Tessellation & Gap-Sector Engine (Ch7 `Page5`, `Page6`)
**Used in:** `Page5` (Pentagons, Triangles, Squares, Hexagons), `Page6` (Octagons).
- **Exact Polygon-Around-Vertex Math (`buildVertexPolygonPoints`):** Traces exterior turning angles (`stepTurn = 360 / sides`) around shared anchor `(cx, cy)` starting from `-90 + i * interiorAngle`.
- **Visual Failure Proof:**
  - Remaining empty wedge renders via `describeSector(cx, cy, r, -90 + coveredDeg, 270)` in translucent rose (`#FEE2E2`) so struggling learners *see* the gap before counting degrees.
  - Clicking `+ Try Extra Tile` spawns a dashed red colliding tile (`opacity: 0.58`) overlapping Tile #1 when `total > 360°` (proving why 4th pentagon, 5th square, and 3rd octagon fail).

---

## Mechanic 13: Tactile Weave Looms & Symmetric Dot-Grid Matrices (Ch7 `Page1`–`Page4`, `Page7`)
- **Paper-Prep Failure Physics (`Page1`):** Lets students test *"Cut ALL the way"* (ribbons break apart) vs *"Leave 3 cm gap"* before starting the weave.
- **Occlusion Shadow Loom (`Page2`, `Page3`):** Vertical strips render behind/above horizontal strips based on `'over' | 'under'` arrays expanded from `(do not repeat)` starters + `(repeat)` blocks, paired with a zero-typing token-chip rule builder (`Q4`).
- **4-Way Symmetry Painter (`Page4`):** Clicking cell `(r, c)` mirrors across `[r, N-1-c]`, `[N-1-r, c]`, and `[N-1-r, N-1-c]` with starter-cell locks and ghost-guide toggles.
- **Mathematically Seamless Dot-Grid Lattices (`Page6`, `Page7`):**
  - *Trihexagonal Kagome (`Page6`):* Flat-top hexagons spaced at `v1=(2R,0)`, `v2=(R, R√3)` with outward equilateral triangles.
  - *Integer-Grid Cairo Snub Square (`Page7`):* `2×1` tilted squares (`side = √5`) + `(√5, √5, 2)` isosceles triangles tiled on `E1=(3,3)`, `E2=(3,-3)`, proving visually via an SVG Side Ruler why `2.24, 2.24, 2.0` triangles are **not** equilateral!

---

## Mechanic 14: Animated Paper-Folding & Cut-Apart Angle Verifiers (Ch7 `Page8`, `Page9`)
**Used in:** `Page8` (Isosceles, Equilateral, Scalene), `Page9` (Kite, Parallelogram, Rectangle).
- **Center-Crease Fold (`scaleX: 1 → -1` around `transformOrigin: '170px 150px'`):** Visually demonstrates congruent base angles overlapping in **Isosceles** triangles (`2 equal angles`), all 3 corners matching in **Equilateral** triangles, and corner misses in **Scalene** triangles (`30°-60°-90°`).
- **Adjacent vs Opposite Side Highlighter (`Page9`):** Animates splitting/snapping 2 congruent right triangles along their hypotenuse (mirror flip → **Kite** vs 180° flip → **Rectangle**) or leg (**Parallelogram**), then illuminates matching side pairs and right-angle square markers.

---

## Mechanic 15: Dynamic Circle Chord & Layered Stained-Glass Mandala (`Page14`, `Page15`)
- **Parametric Diameter Quad (`Page14`):** Computes endpoints `(±r cos θ, ±r sin θ)` on diameter slider (`25°..155°`) so students watch opposite sides remain equal and all 4 corner angles hold `90°` (`Thales's theorem`), proving only Rectangles/Squares form!
- **24-Pin String Art & Clipped Mandala (`Page15`):** Renders `1 → 11 → 2 → 12 ... → 24` colored string chords incrementally (`Step 1` → `Step 2` → `Step 3` → `Full 24-Chord Circle`), paired with SVG `<clipPath>` petal overlaps coloring outer petals, side ovals, ring lobes, and central core separately.

---

## Mechanic 16: Isometric Voxel X-Ray & Live Logic-Clue Validator (`Page16`, `Page17`)
- **Painter's-Algorithm 3D Voxel Cube (`IsoVoxelCube`, `Page16`):** Switches seamlessly between `Solid`, `Hollow Frame`, and `X-Ray Removed` modes across `3×3×3`, `4×4×4`, and `5×5×5`, plus a `Slice Top Layer` toggle revealing Nisha's hidden `0`-face center cube (`8 + 12 + 6 + 1 = 27`).
- **Live Clue Evaluator (`Page17`):** Runs pure predicate checks (`pending | pass | fail`) across all 5 clues on Tanu's 7-slot array as shapes are placed, giving immediate visual cause-and-effect feedback.

---

## Mechanic 17: Drag-to-Rotate 3D SVG Platonic Solids & Straw/Clay Builder (`Page18`)
- **Pure 3D Projected SVG Polyhedra (`InteractivePolySVG`):** Generates exact golden-ratio vertices for Icosahedron (`12v, 20f, 30e`), Dodecahedron (`20v, 12f, 30e` via normalized face centroids), Tetrahedron, Cube, and Octahedron with pointer-drag 3D rotation, hidden dashed back edges, clickable edge-counting markers, vertex ring highlights, and a thick straw-and-clay rendering mode.

