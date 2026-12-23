# 02 — Pedagogy & Explanation Pattern

This document codifies **how difficult math concepts are explained so effortlessly** that Class 5 students understand them intuitively on the first try. Every future chapter must follow this exact pedagogical grammar.

---

## 1. The 5-Stage Teaching Loop

Across almost every topic (`Page3`, `Page4`, `Page5`, `Page6`, `Page7`, `Page8`, `Page9`, `Page10`, `Page11`, `Page12`, `Page13`, `Page17`, `Page18`, `Page19`, `Page20`, `Page24`), the learning flow follows 5 tight stages:

### Stage 1: Story / Curiosity Hook (`intro`)
- **What the screen shows:** Only a waving 3D mascot (`Mascot3D mood="wave"`), 1 bold headline with 1–2 blue-highlighted keywords, 1 short friendly subtitle (max 15–20 words), and 1 primary CTA button (`Let's Start` / `Let's Play` / `Start Game`).
- **Why:** Eliminates overwhelm. Students never face instructions + grids + buttons all at once.
- **Examples:**
  - *Page 1:* Historical travel story slides with typewriter reveal ("Long ago, people walked on foot... Today we travel thousands of kilometres!").
  - *Page 9:* Relatable misconception hook: *"Tony said `9,990` is greater than `49,014` because `9 > 4`. Is Tony right or wrong?"*
  - *Page 24:* Narrative mystery: *"Watch how a clever caretaker tricks the King into counting 20 horses even when horses are missing!"*

### Stage 2: Concrete → Pictorial → Abstract (CPA) Visual Model
Before asking students to compute abstractly, **show the concept physically on screen**:
- **Concrete/Visual Objects (`Page4`, `Page5`):** Show `1` cube → `10` rod → `100` flat → `1,000` isometric cube → `10,000` token bundle. Let students click `×10` to *watch* each block grow ten times bigger.
- **Spatial & Physical Analogies:**
  - *Adding 1,000s (`Page3`):* Climbing stairs up to 9,000 → breaking the 9,999 ceiling → unwrapping a gift box labeled **"Ten Thousand"** → typing `10,000` on a keypad.
  - *Ascending / Descending (`Page8`):* Walking **up** a rising meadow slope vs walking **down** steps, synced with a live pin on a `0 – 80,000` number line.
  - *Rounding (`Page11`, `Page12`):* Hungry Sezy hopping to the *closer carrot* (counting jumps!), then dragging a car over a *smooth hill* where `< 5` rolls left and `≥ 5` rolls right over the peak.
  - *Place Value Multiplication (`Page17`):* Interactive sliders (`pages × words/page`, `classrooms × students × books`) so students *watch* a 4-digit number cross into a 5-digit number in real time.

### Stage 3: Guided Tactile Play (`play`)
- **Progressive Micro-Levels:** Start trivially easy, end at full NCERT mastery.
  - *Page 6 (Bridge):* `1..100` → `+1,000` → `+100` → `+10` → tricky `49,997 → 50,002` crossings.
  - *Page 10 (Digit Swap):* 2-digit (`29`) → 3-digit → 4-digit → 5-digit (`30,542`) with `Swaps: 0 / 1`.
  - *Page 11 (Carrots):* 30 rounds smoothly stepping from `Nearest 10s` → `100s` → `1,000s` → `10,000s`.
  - *Page 24 (King's Horses):* Passive animated demo (`18` horses) → guided challenge (`16`) → medium (`12`) → master (`10`).
- **Live Sync Preview:** As students manipulate tiles, tokens, or digits, show the **live mathematical consequence immediately**:
  - `Page5`: Expanded equation updates live (`40,000 + 3,000 + 0 + 50 + 2`) + spinning odometer reels.
  - `Page8`: Hovering or dragging any number card drops a live blue pin on the `0–80,000` number line.
  - `Page23 Q8`: Header displays `Live Sum: 983 / 983` as blanks are filled.

### Stage 4: Diagnostic Micro-Feedback (Never Generic "Wrong!")
Never display just `"Wrong answer"` when a mathematical reason can be shown! Compare how this codebase responds to mistakes:
- **Specific Reason:**
  - *Page 4 Comma Quiz:* *"Option '3 commas' is wrong — 10,000 has 5 digits, so it needs only **1 comma** (`10,000`)."*
  - *Page 5 Token Builder:* Compares the student's current token total (`"You built 40,352"`) directly against target (`"Target is 43,052"`).
  - *Page 11 Carrot Hop:* *"3,180 took 80 jumps from 3,100! Try 3,200 (only 20 jumps)."*
  - *Page 12 Rounding Hill:* *"Look at the Tens digit (7): 7 ≥ 5 rolls forward to 3,200."*
  - *Page 23 Q7 Expanded Form:* Side-by-side comparison boxes (`Your Number: 4,000 + 300 + 5 = 4,305` vs `Expected Number: 4,035`). If sum matches but order is wrong: *"Total matches, check the left-to-right place-value order!"*

### Stage 5: Concept Consolidation & Bridge (`complete`)
- Every page ends with a crisp celebration screen featuring:
  - Dancing Sezy (`Mascot3D mood="dance"`).
  - A **visual summary table/grid** showing everything the student just unlocked (`Page12` completed NCERT rounding table, `Page13` 4-card verdict summary, `Page15` 8-vehicle speed ladder, `Page16` vehicle counts, `Page19` unlocked mirror strategy, `Page21` Magic 9 Golden Rules).
  - `Play Again` button + `Next: <Next Topic>` bridge button.

---

## 2. Scaffolding & Hint Architecture (`Clue`, `Answer`, `Reveal Answers`)

Every challenging exercise includes **3 layers of non-spoiling support**:

### Layer 1: `Clue` Button (Amber Pill/Ribbon)
- Never gives away the final answer directly.
- Points the student to the *decision rule* or *next move*:
  - *Rounding:* `"Check the Hundreds digit (8). Midpoint is 5,500."`
  - *River Crossing (`Page18`):* Dynamic state-aware clue! Inspects where `lion`, `sheep`, `grass`, and `boatSide` currently are and gives the exact next strategic thought.
  - *Pile of Pebbles (`Page19`):* Dynamic Nim clue: `"Make both piles equal! Take 3 pebbles from Pile A so both piles have 4."`

### Layer 2: `Answer` / `Solve` / `Auto` Button (Emerald Ribbon or Step-by-Step Demo)
- **Critical Design Rule (Pages 5, 6, 8, 10, 11, 12):** Clicking `Answer` opens an **emerald reference ribbon** showing the solution *without* auto-filling the student's slots—so students still physically drag/tap the solution to reinforce muscle memory!
- **Demo Mode for Multi-Step Logic (`Page18`, `Page19`, `Page24`):** Logic puzzles include a slow animated **Auto Demo** (`2000ms` or `1650ms` per step) with step-by-step narration so teachers can project and explain the algorithm live to a classroom.

### Layer 3: Global Teacher Mode (`revealAnswers` from `TopNavbar`)
- Every interactive page subscribes to `const { revealAnswers } = useAppContext()`.
- When a teacher clicks the **Eye icon** in `TopNavbar`:
  - In **Quiz/Chart/Table** pages (`Page4`, `Page9`, `Page13`, `Page14`, `Page16`, `Page22`, `Page23`): Immediately reveals the solved state cleanly.
  - In **Manipulative/Builder** pages (`Page5`, `Page6`, `Page8`, `Page10`, `Page11`, `Page12`): Opens the `Answer` sky ribbon so the teacher can show the answer while keeping the board interactive for demonstration!

---

## 3. Copywriting & Micro-Instruction Rules

1. **Headline Formula:** Short sentence (`<= 14 words`) + 1–2 highlighted span keywords in `text-blue-600` or `text-emerald-600`.
2. **One-Line Prompt Subtitle:** Direct action verb: *"Drag a plank into the gap — or tap a plank then tap a gap!"*, *"Tap each `?` box to reveal the number."*
3. **Always Pair Numbers & Concepts With Color:**
   - Question prompt highlights `9,990` in rose and `49,014` in blue → comparison cards & chart rows & number line pins reuse **exact same rose vs blue** colors (`Page9`).
   - Place values always keep consistent colors (`TTh` purple, `Th` lime/emerald, `H` orange/amber, `T` sky/blue, `O` pink/rose) across `Page4`, `Page5`, and `Page7`.
4. **Friendly, Conversational Voice:** Write like an encouraging primary-school teacher ("Spot on!", "Look closely!", "Phew! 80 jumps is further!", "Magic 9!").
5. **Show Worked Example Pill Where Needed:** In textbook worksheet pages (`Page23`), show a subtle emerald pill right above the question: `Example (a): 783 = 700 + 80 + 3`.
