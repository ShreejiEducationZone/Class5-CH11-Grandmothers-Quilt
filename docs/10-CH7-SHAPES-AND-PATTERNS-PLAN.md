# 10 — Chapter 7 Master Plan: Shapes and Patterns (`ch7.pdf`, Pages 1–12)

> **Reference Archive:** Chapter 1 (`Page1.tsx`–`Page24.tsx`) is safely preserved in `src/components/ch1_reference/` so we can match every pattern, spring animation, Sezy mood, and smartboard interaction verbatim.  
> **Workflow Rule:** Build **one NCERT PDF page at a time**, starting with **PDF Page 1** (`Page1.tsx` + `Page2.tsx`), optimizing every visual for low-IQ / struggling visual learners first.

---

## 1. Full Chapter 7 PDF Decomposition Roadmap (Pages 1–12 → 18 Interactive App Pages — COMPLETE)

| NCERT PDF Page | Textbook Concept | Planned App Pages | Interactive Metaphor & Game Mechanic |
| :--- | :--- | :--- | :--- |
| **PDF p.1** *(BUILT)* | **Weaving Mats** (3 woven baskets + steps `a–h`: fold `30×20 cm` sheet, cut slits with `3 cm` gap, weave strips `1 under, 1 over` vs `1 over, 1 under`) | **`Page1`**: *Basket & Paper Loom Prep*<br>**`Page2`**: *Weave Your Paper Mat* | • `Page1`: Sezy greeting → Basket Pattern Detective (zoom & compare 3 basket weaves) → Interactive **Fold-Cut-Unfold Paper Loom Lab** (scissors + 3 cm safety stopper + warning if cut too far!).<br>• `Page2`: **Over vs Under X-Ray Visualizer** → Tactile 6-slit Paper Strip Weaving Simulator (tap crossings or `Under`/`Over` buttons row by row, wrong Row 2 shows loose un-locked strips, final `Fold Ends` framing + rule recap). |
| **PDF p.2** *(BUILT)* | Advanced weave rules (`2 over, 1 under`, 4-row offset weave) + Let Us Try **Dot-Grid Diamond** | **`Page3`**, **`Page4`** | Interactive Multi-Rule Mat Loom (`Q2–Q4` with `(do not repeat)` badges + chip decoder) + Symmetric 4-Way Mirror Dot-Grid Matrix Painter (`Let Us Try`). |
| **PDF p.3** *(BUILT)* | **Tiling & Tessellation** (Regular pentagon gap vs equilateral triangles `6`, squares `4`, hexagons `3`) | **`Page5`** | Click-to-snap regular polygons around a glowing center vertex (`360°` angle wheel fills/leaves visible red wedge gap on pentagons + 5th square overlap trap). |
| **PDF p.4–5** *(BUILT)* | Multi-shape tessellations (Hexagon+Triangle, Octagon gap, Octagon+Square, Square+Triangle, Rhombus `4` triangles) | **`Page6`**, **`Page7`** | Kagome isometric lattice + octagon collision lab (`Page6`), Octagon+Square vertex lab + Square+Isosceles side-ruler proof + Rhombus 4-triangle slicer + Cutout explorer (`Page7`). |
| **PDF p.5–7** *(BUILT)* | Triangles (`Isosceles`, `Equilateral`, `Scalene`) & Quadrilaterals (`Kite`, `Parallelogram`, `Rectangle`) from 2 triangles | **`Page8`**, **`Page9`** | Animated paper-folding angle comparer + Equilateral cut-in-half Scalene proof (`Page8`), Kite adjacent-sides & Parallelogram vs Rectangle highlighter (`Page9`). |
| **PDF p.8** *(BUILT)* | Dot-grid drawing (`Q6`), `3` & `4` triangle shape forge (`Q7–Q8`), & **7-Piece Tangram** | **`Page10`**, **`Page11`** | Click-to-connect `18×9` grid validator (2 kites + 2 parallelograms) + `3`/`4`-triangle polygon forge (`Page10`) + 7-Piece Tangram cutout inspector & 4-target multi-solution silhouette snapper (`Page11`). |
| **PDF p.9** *(BUILT)* | **Which Shape Am I?** (7 property riddles) & **Origami Kite** (`a–d`) | **`Page12`**, **`Page13`** | Multi-match property checklist cards supporting shared shape properties (`Page12`) + 4-step animated origami folding kite & hidden shape spotter (`Page13`). |
| **PDF p.10** *(BUILT)* | **Play with Circles** (2 diameters → always Rectangle!) & **24-Point String Art + Petal Design** | **`Page14`**, **`Page15`** | Rotate two circle diameters dynamically (`25°–155°` + `90°` Square preset with live right-angle checks) (`Page14`) + 24-pin clickable chord loom & layered stained-glass flower mandala (`Page15`). |
| **PDF p.11** *(BUILT)* | **Cube Connections** (`Net matching Q1`, `Removed cubes from 3×3/4×4/5×5 Q2`, `Nisha's 27 painted cubes Q3`) + **Tanu's 7-Shape Puzzle** | **`Page16`**, **`Page17`** | Cross net symbol matcher + 3D isometric X-Ray voxel cube peeler (`7`, `32`, `81` removed & `8+12+6+1` red-painted faces) (`Page16`) + Live 5-clue green validator board (`Page17`). |
| **PDF p.12** *(BUILT)* | **Icosahedron & Dodecahedron** (`20/12 faces`, `5/3 at vertex`, `30 edges`, other Platonic solids) + **Straw & Clay 3-D Shapes** | **`Page18`** | Drag-to-rotate 3D SVG Platonic polyhedra with click-to-mark edges (prevents double counting!), vertex face-ring highlight, all 5 textbook Qs, & interactive Straw-and-Clay builder (`Octahedron`, `Tetrahedron`, `Dodecahedron`). |

---

## 2. Deep Research on PDF Page 1 (Making Even a Low-IQ / Struggling Learner Understand Instantly)

Why do students struggle with textbook Page 1 (*"Weaving Mats"*)?
1. **Invisible Physics:** Text says *"cut slits leaving a gap of 3 cm at the top"*. Struggling students ask: *"Why not cut all the way to the edge? What happens if I do?"*
2. **Spatial Confusion (`Over` vs `Under`):** Reading words like `1 under, 1 over` vs `1 over, 1 under` feels abstract until you physically see **which piece hides behind which** (occlusion + cast shadow!).
3. **Why Alternating Rows Matter:** Students ask *"Why can't Row 2 also start with Under?"* Without seeing the strips fail to lock together, it feels like an arbitrary rule.

### How `Page1.tsx` & `Page2.tsx` Solve Every Barrier:
- **Zero-Reading Visual Hooks (`Page1`):**
  1. **Intro:** Sezy waves beside tactile woven patterns (`"Let's explore Shapes and Patterns!"`).
  2. **Basket Detective:** Interactive 3-basket explorer (Checkerboard Bamboo, Wide Basketweave, Diagonal Twill). Clicking any basket opens an X-Ray zoom showing **Over vs Under** weave blocks!
  3. **Hands-On Paper Prep Simulator (NCERT Steps `a–d`):** Instead of reading 4 bullet points, the student taps:
     - **Step (a):** Pick `30 cm × 20 cm` coloured paper (`Purple` / `Teal` / `Coral`).
     - **Step (b):** **Fold in Half** along the longer side (animated 3D fold!).
     - **Step (c):** Interactive **Safety Gap Choice**: Try **"Cut ALL the way ❌"** (animated paper splits into useless falling ribbons! Instant *Aha!*) vs **"Leave 3 cm Border & Cut Slits ✅"** (animated scissors slice `6` crisp vertical slits!).
     - **Step (d):** **Unfold Loom** → unveils the solid uncut top & bottom frame with `6` flexible vertical weaving strips!
- **Tactile Weaving Simulator (`Page2`):**
  1. **30-Second Visual Warm-up (`learn` stage — inspired by Ch1 `Page2` & `Page20`):** Single horizontal yellow strip crossing 1 purple vertical slit. Huge clickable **`OVER` (Strip on Top)** vs **`UNDER` (Strip Behind)** switch with crisp drop-shadows and "X-Ray peek". Student sees *immediately* what `Over` and `Under` look like!
  2. **Playable 6-Row Mat Loom (`play` stage — NCERT Steps `e–h`):**
     - `6` vertical purple slits × `6` horizontal rows (alternating **Warm Yellow** & **Sky Blue** strips from step `(e)`).
     - Live color-coded chips (`U` / `O`) above the active strip show where you are along the row.
     - Clicking **any slit crossing** (or tapping the big **`1 UNDER`** / **`1 OVER`** tactile buttons at the bottom!) weaves the next crossing in order with a smooth snap + shadow update!
     - **Playful Failure Physics:** If a student taps the wrong weave (`OVER` instead of `UNDER`, OR tries starting Row 2 with `UNDER` like Row 1), the strip shakes gently (`x: [0, -6, 6, -4, 4, 0]`), Sezy turns `sad`, and a crystal-clear **spatial clue** explains *why* (e.g., *"Wait! Row 1 started UNDER, so Row 2 must start OVER to lock the strips together!"*).
     - Quick **Row `1..6` Jump Pills**, `Clue` ribbon, `Answer` ribbon (Teacher Mode compatible), and a final **"Fold Ends & Finish Mat"** celebration revealing the **PDF Page 1 Yellow Pattern Rule Box**!
