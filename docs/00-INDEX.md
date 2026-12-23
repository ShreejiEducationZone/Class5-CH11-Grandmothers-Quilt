# Educational Applet Blueprint — Playbook Index

> **Purpose:** Complete engineering, pedagogical, gamification, and visual design documentation reverse-engineered from **Class 5 Mathematics Chapter 1: We the Travellers — I**.  
> Use this `/docs` playbook as the **single source of truth** whenever building future NCERT chapters so every chapter achieves **100% identical ("ditto") explanation clarity, tactile gamification, visual polish, and smooth performance**.

---

## Why This Applet Works So Well

Most digital textbooks fail because they put static PDF text on a screen with boring multiple-choice quizzes. This application succeeds because every single page is built as a **focused, zero-scroll, tactile interactive micro-world** led by a procedural 3D clay mascot (**Sezy**):

1. **One Idea Per Viewport:** The student never scrolls through walls of text. Each screen isolates one crisp question, one visual model, and one tactile action.
2. **Concrete → Pictorial → Abstract (CPA):** Concepts like 10,000, place value, rounding, and logic puzzles are taught through physical metaphors *first* (stairs that break, bridges with planks, trains with coaches, cars rolling down a hill, hungry Sezy hopping to carrots, horses in Chopat rooms) before formal symbols appear.
3. **Failure Is Playful, Never Punishing:** Wrong answers never deduct points or show scary "FAIL" screens. Instead, the world reacts playfully (a plank wobbles, a stair cracks, the car rolls back, the lion tries to eat the sheep) and immediately gives a **specific mathematical reason** explaining *why*.
4. **Smartboard + Mouse + Touch Ready:** A unified pointer drag-and-drop system with a `< 6px` tap fallback, plus double-tap-anywhere stage navigation, works identically on interactive classroom smartboards, laptops, tablets, and phones.
5. **Silky Smooth Performance:** Fixed canonical coordinate stages (`1040×590` or `780×590`) scaled via `ResizeObserver` CSS transforms prevent layout thrashing, while procedural WebGL shaders auto-throttle on software-rendered GPUs.

---

## Playbook Documentation Map

| File | What It Covers | When To Read |
| :--- | :--- | :--- |
| **[`01-ARCHITECTURE-AND-PERFORMANCE.md`](./01-ARCHITECTURE-AND-PERFORMANCE.md)** | App shell, contexts (`AppContext`, `MascotContext`), `1040×590` `ResizeObserver` scaling, `useDoubleTapHandler`, WebGL optimization, zero-scroll layout | Before scaffolding any new chapter app or page |
| **[`02-PEDAGOGY-AND-EXPLANATION-PATTERN.md`](./02-PEDAGOGY-AND-EXPLANATION-PATTERN.md)** | The 5-stage learning loop, CPA scaffolding, headline formatting, Teacher Mode (`revealAnswers`), `Clue` vs `Answer` rules, diagnostic error messages | When designing how to explain any hard NCERT topic |
| **[`03-GAMIFICATION-AND-ATTENTION-ENGINE.md`](./03-GAMIFICATION-AND-ATTENTION-ENGINE.md)** | Attention-locking hooks, story-driven failure states, difficulty ladders, micro-rewards, completion celebrations | When turning textbook exercises into addictive mini-games |
| **[`04-MASCOT-3D-SEZY-SYSTEM.md`](./04-MASCOT-3D-SEZY-SYSTEM.md)** | Procedural 3D mascot `Sezy` (`Mascot3D`, `MascotCompanion`), all 9 moods, corner companion vs embedded game actor, curved face timer | Whenever integrating Sezy into intros, hints, or scenes |
| **[`05-INTERACTIVE-MECHANICS-LIBRARY.md`](./05-INTERACTIVE-MECHANICS-LIBRARY.md)** | Implementation recipes for all 11 interactive engines (Pointer DnD + Tap, Number Lines, Hill Physics, Token Machine, Word Builder, Nim AI, Chopat, Calculator, etc.) | When picking and coding the game mechanic for a page |
| **[`06-VISUAL-DESIGN-SYSTEM.md`](./06-VISUAL-DESIGN-SYSTEM.md)** | Graph-paper background (`.bg-graph`), color tokens, typography (`tabular-nums`, `whitespace-nowrap`), Framer Motion springs, HUD/dock anatomy | During UI implementation and styling |
| **[`07-CHAPTER-CATALOG-CH1-REFERENCE.md`](./07-CHAPTER-CATALOG-CH1-REFERENCE.md)** | Complete page-by-page breakdown (`Page1`–`Page24`) of Chapter 1 mapping NCERT topic → metaphor → mechanic → stages | As a reference catalog to pick matching mechanics |
| **[`08-NEW-CHAPTER-BLUEPRINT-TEMPLATE.md`](./08-NEW-CHAPTER-BLUEPRINT-TEMPLATE.md)** | Step-by-step new chapter workflow, chapter spec prompt template, starter `PageX.tsx` code skeleton, and QA verification checklist | Every time you start building a new chapter |
| **[`09-PDF-TO-GAME-CONVERSION-PLAYBOOK.md`](./09-PDF-TO-GAME-CONVERSION-PLAYBOOK.md)** | Exact side-by-side mapping of NCERT Ch 1 PDF (p.1–16) → App (`Page1`–`Page24`), micro-step expansion metrics, and the **8 PDF-to-Game Conversion Laws** | **Read FIRST whenever converting a new NCERT chapter PDF** |

---

## Quick 5-Step Workflow for Building Any Future Chapter

1. **Audit & Convert the NCERT PDF (`09`):** Apply the 8 PDF-to-Game Conversion Laws (`09-PDF-TO-GAME-CONVERSION-PLAYBOOK.md`) to turn the raw chapter PDF into **18–26 bite-sized interactive pages** (~1.5 app pages per PDF page). Register them in `src/data/roadmap.ts` and `src/types.ts`.
2. **Pair Each Topic With a Physical Metaphor (`02` & `05`):** Never make two consecutive pages plain MCQs. Alternate between builders, number lines, physics sims, drag-and-drop sorters, real-world sliders, and strategy puzzles.
3. **Follow the 3-Stage Page Rhythm (`intro` → `play` → `complete`):**
   - `intro`: Clean headline + waving `Mascot3D` + single CTA button (or fullscreen story slide).
   - `play`: Canonical `1040×590` scaled board (or centered max-w-3xl stage) with `Clue`, `Answer` (non-spoiling ribbon), `Reset`, quick level pills (`1..N`), and diagnostic feedback.
   - `complete`: Dancing `Mascot3D` + recap card/table + `Play Again` / `Next` bridge.
4. **Wire Global Hooks (`01`):** Connect `useAppContext()` (`revealAnswers`, `markCompleted`, `nextTopic`, `prevTopic`), `useMascot()` (`setMascotVisible`, `setMascot`, `stopTimer`), and `useDoubleTapHandler` on the page root.
5. **Verify Against the QA Rubric (`08`):** Zero scrollbars inside canonical stages, `tabular-nums` on all math figures, `whitespace-nowrap` on numbers + units, and full Teacher Mode support.
