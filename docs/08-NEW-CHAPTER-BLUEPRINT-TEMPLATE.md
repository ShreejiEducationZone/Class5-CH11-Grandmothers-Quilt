# 08 — New Chapter Blueprint Template & QA Rubric

Follow this step-by-step template whenever building **Chapter 2, Chapter 3, or any future NCERT chapter** so it reproduces the exact quality, explanation clarity, gamification, and smooth performance of Chapter 1.

---

## Step 1: Chapter Planning Spec (Fill Before Coding)

> **Before starting:** Read [`09-PDF-TO-GAME-CONVERSION-PLAYBOOK.md`](./09-PDF-TO-GAME-CONVERSION-PLAYBOOK.md) so every PDF page follows the 8 PDF-to-Game Conversion Laws (~1.5 app pages per PDF page, 0 raw typing blanks, 2×–4× difficulty expansion).

1. **Extract Every Exercise & Concept from NCERT PDF:** List every story, "Try These", word problem, table, "Let Us Do", "Let Us Think", and puzzle across all PDF pages.
2. **Slice Into 18–26 Single-Focus Pages:** Split dense PDF pages (1 concept/metaphor per page) and map every slice into `src/types.ts` and `src/data/roadmap.ts`.
3. **Assign Distinct Game Metaphors:** Enforce the **"No Consecutive Same-Format" Rule**—pair each slice with a specific visual mechanic from `05-INTERACTIVE-MECHANICS-LIBRARY.md` (manipulative builder, SVG simulation, pointer drag-and-drop, number line, slider lab, calculator problem, logic board).
4. **Keep Authentic NCERT Anchors First, Then Expand:** Preserve exact textbook numbers/characters as Levels `1..k`, then extend to `12–30` rounds with edge cases.
5. **Plan Diagnostic Wrong-Feedback Copy:** Write explicit, helpful feedback for wrong choices (never just `"Wrong"`).

---

## Step 2: Canonical `PageX.tsx` Starter Skeleton (Copy & Adapt)

Use this verified TypeScript skeleton for any `1040×590` interactive game page:

```tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle2, Eye, Lightbulb, Play, RotateCcw, XCircle } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';

type Stage = 'intro' | 'play' | 'complete';

const BOARD_WIDTH = 1040;
const BOARD_HEIGHT = 590;

export const PageX: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [stage, setStage] = useState<Stage>('intro');
  const [levelIdx, setLevelIdx] = useState<number>(0);
  const [solvedMap, setSolvedMap] = useState<Record<number, boolean>>({});
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [boardScale, setBoardScale] = useState<number>(1);
  const wonAtRef = useRef<number>(0);

  // 1. Toggle corner MascotCompanion off if rendering Mascot3D inside this page
  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  // 2. Proportional canonical board scaling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = rect.width < 520 ? 12 : 24;
      const padY = rect.height < 420 ? 10 : 18;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(160, rect.height - padY);
      setBoardScale(Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [stage]);

  // 3. Teacher Mode "Reveal Answers" support (show ribbon, never auto-spoil builder)
  useEffect(() => {
    if (revealAnswers && stage === 'play') {
      setShowClue(false);
      setShowAnswer(true);
    }
  }, [revealAnswers, stage]);

  // 4. Mark completed on final stage
  useEffect(() => {
    if (stage === 'complete') {
      markCompleted('page-X' as any);
    }
  }, [stage, markCompleted]);

  // 5. Smartboard single-tap / double-tap navigation with post-win guard
  const handleRootTap = useDoubleTapHandler(
    () => {
      if (stage === 'intro') setStage('play');
      else if (stage === 'play' && solvedMap[levelIdx]) {
        if (Date.now() - wonAtRef.current < 800) return;
        // advance level or setStage('complete')
      } else if (stage === 'complete') {
        nextTopic();
      }
    },
    () => {
      if (stage === 'complete') setStage('play');
      else if (stage === 'play') {
        if (levelIdx > 0) setLevelIdx((i) => i - 1);
        else setStage('intro');
      } else if (stage === 'intro') {
        prevTopic();
      }
    }
  );

  return (
    <div
      ref={viewportRef}
      onClick={handleRootTap}
      className="w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden px-4"
    >
      <AnimatePresence mode="wait">
        {stage === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-4">
              <Mascot3D mood="wave" width={136} height={144} />
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight mb-3 text-balance">
              Explore <span className="text-blue-600">Chapter Concept</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-xl mb-7">
              Friendly one-sentence hook inviting the student to play.
            </p>
            <button
              type="button"
              onClick={() => setStage('play')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer shadow-sm"
            >
              <Play size={17} />
              <span>Let&apos;s Start</span>
            </button>
          </motion.div>
        )}

        {stage === 'play' && (
          <motion.div
            key="play"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 overflow-visible shrink-0"
            style={{ width: BOARD_WIDTH * boardScale, height: BOARD_HEIGHT * boardScale }}
          >
            <div
              style={{
                width: BOARD_WIDTH,
                height: BOARD_HEIGHT,
                transform: `scale(${boardScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3"
            >
              {/* TOP HUD + CLUE/ANSWER RIBBONS + CENTER STAGE + BOTTOM DOCK */}
            </div>
          </motion.div>
        )}

        {stage === 'complete' && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-4"
          >
            <div className="mb-3">
              <Mascot3D mood="dance" width={132} height={140} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-3">
              Concept <span className="text-emerald-600">Mastered</span>!
            </h1>
            {/* Summary grid + Play Again + Next button */}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
```

---

## Step 3: Mandatory Quality Verification Checklist (Before Shipping Any Chapter)

Check every page against these 12 pass/fail criteria:

- [ ] **Splash & Metadata Match:** `index.html` `<title>`, `metadata.json`, `TopNavbar.tsx` breadcrumb, and `SplashScreen.tsx` chapter/class label match the exact NCERT Class & Chapter! *(Note: in Ch 1, `SplashScreen.tsx` still read Class 6 while the rest read Class 5 — always sync all 4 locations!)*
- [ ] **Zero Scroll in Scaled Worlds:** Canonical `1040×590` stages never clip or show scrollbars at `1280×720`, `1024×768`, or `390×844`.
- [ ] **Tap-Safe Interactive Elements:** All non-`<button>` interactive `div`s (trays, tiles, chart cells, clue banners) have `data-no-tap="true"` or `stopPropagation()` so `useDoubleTapHandler` never misfires.
- [ ] **Pointer DnD + Tap Fallback:** Every drag-and-drop puzzle supports **both dragging** (`touchAction: 'none'`) **and 2-tap click-to-place** (`<= 6px` threshold).
- [ ] **Mascot Singularity Check:** Never show two Sezys at once (`setMascotVisible(false)` whenever rendering `<Mascot3D />` directly in a page, and restore `true` in unmount cleanup).
- [ ] **Teacher Mode Connected:** Clicking `TopNavbar` Eye button toggles either solved state (for quizzes/tables) or the emerald `Answer` sky ribbon (for builders/games).
- [ ] **Diagnostic Wrong-Answer Hints:** Wrong answers trigger `x: [0, -6, 6, -4, 4, 0]` shake + `sad` Sezy + specific reason explaining the math error.
- [ ] **Typographic Precision:** All computed numbers, table cells, and equations use `tabular-nums`; paired numbers+units use `whitespace-nowrap`.
- [ ] **Progressive Micro-Stepper:** Multi-question pages (> 3 levels) include compact `1..N` pill buttons with active blue and solved green states.
- [ ] **Visual Recap Victory Screen:** Every `complete` stage summarizes what the student just practiced (table, summary cards, or unlocked rule).
- [ ] **Timer & rAF Cleanup:** All `setTimeout`, `setInterval`, `requestAnimationFrame`, and `stopTimer()` are cleared on unmount and stage transitions.
- [ ] **Zero Console / TypeScript Errors:** Both `tsc --noEmit` and `vite build` pass with zero warnings/errors.
