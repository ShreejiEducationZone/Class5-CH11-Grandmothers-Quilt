# 03 — Gamification & Attention Engine

Why does a student's focus stay locked from **Page 1 to Page 24** without drifting? Because the codebase treats **every math concept as a mini-game loop with sensory payoff**, never a static worksheet.

---

## 1. The 6 Core Attention-Locking Pillars

### Pillar 1: Constant Format Variety (No Two Pages Feel Identical)
Look at how consecutive pages switch interaction paradigms to reset curiosity:
- `Page 2`: Glossy floating number balls (`?` reveal)
- `Page 3`: Interactive staircase builder + breaking step physics + unwrapped 3D gift box + digit keypad
- `Page 4`: `×10` isometric Base-10 SVG blocks + interactive comma toggle (`CommaPlacementBox`)
- `Page 5`: Arcade Token Machine with flying `+value` chips + mechanical spinning odometer reels
- `Page 6`: Suspension bridge plank builder across a river + Sezy walking across
- `Page 7`: Locomotive "Number Express" train with detachable coaches + engine keypad + driving departure animation
- `Page 8`: Mountain trail ascending/descending hiker + live `0–80,000` number line locator pin
- `Page 10`: 1-swap tactile digit card puzzle
- `Page 11`: Hungry Sezy hopping with dashed parabolic arcs toward carrots
- `Page 12`: Drag-physics blue car rolling up/down a curved green hill with rotating wheels
- `Page 15`: Fullscreen animated terrain worlds (desert, town road, highway, rails, clouds, outer space)
- `Page 16`: Embedded **Teddy Bear Calculator** beside word problems
- `Page 18`: Boat crossing animated river with lion/sheep/grass hazard alerts
- `Page 19`: 2-pile stacked stone Nim battle against Sezy AI
- `Page 24`: Royal Rosewood 4×4 Chopat courtyard with live wall arrows & horse-by-horse king counting

### Pillar 2: Story-Driven Failure (Making Mistakes Fun to Trigger)
In this applet, getting something wrong triggers an entertaining mini-event rather than a cold red `X`:
- **Breaking Stair (`Page3`):** Picking the wrong next step causes the stair tile to crack and Sezy to wobble/fall down (`sad` mood), instantly motivating kids to retry.
- **Hill Rollback (`Page12`):** Picking the wrong rounded number nudges the car partway up the wrong slope (`nudgeU = 0.24 / 0.76`) before gravity pulls it back to `startU`!
- **Exhausted Long Walk (`Page11`):** Clicking the farther carrot forces Sezy to hop *all the way* across the longer distance with red dashed arcs, ending with `"Phew! 80 jumps is further!"` — the student *viscerally feels* why the other carrot is nearest.
- **Hungry Animal Alert (`Page18`):** Rowing away while leaving `Lion + Sheep` or `Sheep + Grass` triggers a frosted modal: *"Watch Out! The Lion ate the Sheep while you were away!"* with instant `Undo Last Trip`.
- **Smart AI Mirror (`Page19`):** If you go first against Sezy in Nim, Sezy cheerfully mirrors you and takes the last stone (`"Sezy Won This Round!"`), then dares you: *"Try clicking 'Sezy 1st' and copying Sezy instead — you will win every time!"*

### Pillar 3: Micro-Dopamine & Visual Payoff Loops
Every single solved step delivers an immediate, multi-layered visual reward:
1. **Character Reaction:** Sezy immediately switches from `curious` → `happy` (on intermediate steps) → `dance` (with glowing star sparkles on completion).
2. **Motion/Physics Completion:**
   - Bridge planks lock emerald and Sezy sprints across (`Page6`).
   - Train blows rising white steam puffs, wheels spin, and the entire train drives off-screen right (`Page7`).
   - Green SVG ellipse animates its stroke (`pathLength: 0 → 1`) around matching numbers (`Page13`).
   - Carrots flip to `"eaten"` state when Sezy arrives (`Page11`).
   - Corner stars pop `★ 2× Count!` badges as the King's wall arrows sweep around the Chopat board (`Page24`).
3. **Interactive `?` Reveals (`Page9`, `Page11`, `Page13`, `Page22`):** Even after solving a visual round, kids get to tap dashed amber `?` boxes (`"___ is the nearest Ten of ___"`) to turn them emerald, converting visual intuition into written math fluency.

### Pillar 4: Zero-Friction Trial & Error
- **Unlimited Attempts:** No timers that lock you out, no "3 lives lost" penalties. (Even `MascotContext`'s `40s` face timer is purely pacing awareness for class MCQs, never punitive.)
- **One-Tap Undo & Clear:** Every builder/puzzle has a lightweight `Undo`, `Clear`, or tap-slot-to-remove interaction.
- **Dual Input (Drag OR Tap):** Students on trackpads or shaky touchscreens never fail due to motor dexterity because every drag-and-drop mechanic (`Page6`, `Page7WordBuilder`, `Page8`, `Page10`, `Page20`, `Page22`) seamlessly falls back to **Tap-to-Select → Tap-to-Place** when pointer travel is `<= 6px`.

### Pillar 5: Visible Micro-Progress Dots (`1..20` / `1..30`)
Long practice sections (`Page4` has 20–25 rounds, `Page5` has 25, `Page6` has 17, `Page8` has 20, `Page10` has 20, `Page11` has 30, `Page12` has 12, `Page22` has 20, `Page23` has 20) **never hide progress behind a single endless counter**:
- A compact top bar displays clickable numbered square pills (`1, 2, 3...`) or progress dots.
- **Color states:**
  - `Current`: Solid `bg-blue-600 text-white` (wider pill `w-5` or highlighted square)
  - `Solved`: `bg-emerald-50 border-emerald-300 text-emerald-700`
  - `Pending`: `bg-white border-slate-200 text-slate-500`
- **Psychological effect:** Seeing squares turn emerald one by one creates a collectible "stamp card" drive while letting teachers jump straight to tricky challenges (e.g., `#17` or `#25`).

### Pillar 6: Progressive Difficulty Ladders
Each multi-round game carefully ramps difficulty across predictable bands:
- **Band 1 (Warm-up):** Single concept, clean digits, 2–3 digits (e.g. `42`, `360`, `1,200`).
- **Band 2 (4-Digit Consolidation):** Full `1,000–9,999` range.
- **Band 3 (Boundary & Zero Traps):** Numbers containing internal zeros (`4,009`, `4,090`, `40,050`) and decade/thousand crossings (`49,997 → 50,002` in `Page6`, `7,030` vs `6,999` in `Page13`).
- **Band 4 (5-Digit Mastery):** Full `10,000–99,999` synthesis mixing all place values.

---

## 2. Pacing Rules to Keep Attention High

1. **Keep Intro Under 5 Seconds:** An intro screen must never have more than 1 heading, 1 short sentence, and 1 button (or auto-typing slide).
2. **Typewriter Effect for Reading Hooks (`Page1`, `Page12`, `Page15`):** Reveals long sentences at `24–35ms/char` with a blinking blue cursor (`animate-pulse`), holding eyes on the prompt—and tapping anywhere completes the typing immediately so impatient learners aren't blocked.
3. **Never Trap Behind Animation:** Keep transition durations crisp (`0.22s–0.3s` stage transitions, `180–280ms` hop steps, `540ms` car roll). Animations should feel snappy and responsive, never sluggish.
4. **Always Show Live Progress Feedback:** Even before hitting "Check Answer", give subtle live cues (token sum, current swapped number, number line dot, remaining waiting horses).
