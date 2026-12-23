import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, Equal, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  OpenIntroCanvas,
  QuestionHeader,
  SlideMeta,
  StepDots,
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'Q4 Patch Mats' },
  { id: 3, label: 'Trisha · Think & Discuss' },
];

const DEFAULT_CUSTOM_CELLS: string[] = [
  '1-0', '1-1', '1-2',
  '2-0', '2-1', '2-2',
  '3-0', '3-1', '3-2',
];

interface BoundaryEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
}

function buildRectBoundaryEdges(
  startCol: number,
  startRow: number,
  w: number,
  h: number
): BoundaryEdge[] {
  const edges: BoundaryEdge[] = [];
  for (let c = 0; c < w; c++) {
    const x1 = startCol + c;
    const y1 = startRow;
    const x2 = x1 + 1;
    const y2 = y1;
    edges.push({ x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 });
  }
  for (let r = 0; r < h; r++) {
    const x1 = startCol + w;
    const y1 = startRow + r;
    const x2 = x1;
    const y2 = y1 + 1;
    edges.push({ x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 });
  }
  for (let c = w - 1; c >= 0; c--) {
    const x1 = startCol + c + 1;
    const y1 = startRow + h;
    const x2 = startCol + c;
    const y2 = y1;
    edges.push({ x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 });
  }
  for (let r = h - 1; r >= 0; r--) {
    const x1 = startCol;
    const y1 = startRow + r + 1;
    const x2 = x1;
    const y2 = startRow + r;
    edges.push({ x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 });
  }
  return edges;
}

function buildCellsOuterEdges(
  cellKeys: string[],
  offsetCol: number,
  offsetRow: number
): BoundaryEdge[] {
  if (cellKeys.length === 0) return [];
  const set = new Set(cellKeys);
  const directed: BoundaryEdge[] = [];

  for (const key of cellKeys) {
    const [rStr, cStr] = key.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    const x = offsetCol + c;
    const y = offsetRow + r;

    if (!set.has(`${r - 1}-${c}`)) {
      directed.push({ x1: x, y1: y, x2: x + 1, y2: y, mx: x + 0.5, my: y });
    }
    if (!set.has(`${r}-${c + 1}`)) {
      directed.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1, mx: x + 1, my: y + 0.5 });
    }
    if (!set.has(`${r + 1}-${c}`)) {
      directed.push({ x1: x + 1, y1: y + 1, x2: x, y2: y + 1, mx: x + 0.5, my: y + 1 });
    }
    if (!set.has(`${r}-${c - 1}`)) {
      directed.push({ x1: x, y1: y + 1, x2: x, y2: y, mx: x, my: y + 0.5 });
    }
  }

  const remaining = [...directed];
  const ordered: BoundaryEdge[] = [];
  while (remaining.length > 0) {
    let startIdx = 0;
    for (let i = 1; i < remaining.length; i++) {
      if (
        remaining[i].y1 < remaining[startIdx].y1 ||
        (remaining[i].y1 === remaining[startIdx].y1 && remaining[i].x1 < remaining[startIdx].x1)
      ) {
        startIdx = i;
      }
    }
    let current = remaining.splice(startIdx, 1)[0];
    ordered.push(current);
    while (true) {
      const nextIdx = remaining.findIndex(
        (e) => e.x1 === current.x2 && e.y1 === current.y2
      );
      if (nextIdx === -1) break;
      current = remaining.splice(nextIdx, 1)[0];
      ordered.push(current);
    }
  }
  return ordered;
}

export const Page7: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2: Mats (tap-to-count patches)
  const [matStep, setMatStep] = useState<number>(0);
  const [countedMatA, setCountedMatA] = useState<string[]>([]);
  const [countedMatB, setCountedMatB] = useState<string[]>([]);
  const [matAAns, setMatAAns] = useState<number | null>(null);
  const [matBAns, setMatBAns] = useState<number | null>(null);
  const [morePatchesAns, setMorePatchesAns] = useState<'a' | 'b' | 'same' | null>(null);

  // Slide 3: Trisha's Think & Discuss (3 steps: 0 = Trisha's 2 rectangles, 1 = Break her rule, 2 = Final answer)
  const [trishaStep, setTrishaStep] = useState<number>(0);

  // Step 0 animation for Trisha's two textbook rectangles (3×2 and 4×3)
  const [s0SimMode, setS0SimMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [s0IsRunning, setS0IsRunning] = useState<boolean>(false);
  const [s0AreaTick, setS0AreaTick] = useState<number>(0);
  const [s0PerimTick, setS0PerimTick] = useState<number>(0);
  const [s0AreaDone, setS0AreaDone] = useState<boolean>(false);
  const [s0PerimDone, setS0PerimDone] = useState<boolean>(false);
  const [trishaExampleAns, setTrishaExampleAns] = useState<'grew' | 'same' | 'shrank' | null>(null);

  // Step 1 interactive click-a-cube lab (6×1 strip vs user-clicked cubes on 6×4 grid)
  const [customCells, setCustomCells] = useState<string[]>(DEFAULT_CUSTOM_CELLS);
  const [simMode, setSimMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [areaTick, setAreaTick] = useState<number>(0);
  const [perimTick, setPerimTick] = useState<number>(0);
  const [step1AreaMeasured, setStep1AreaMeasured] = useState<boolean>(false);
  const [step1PerimMeasured, setStep1PerimMeasured] = useState<boolean>(false);
  const [trishaBreakAns, setTrishaBreakAns] = useState<'grew' | 'smaller' | 'same' | null>(null);

  // Step 2 final conclusion
  const [trishaVerdict, setTrishaVerdict] = useState<'always' | 'not-always' | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const matStepDone = [matAAns === 8, matBAns === 9, morePatchesAns === 'b'];
  const matsDone = matStepDone.every(Boolean);
  const trishaStepDone = [
    trishaExampleAns === 'grew',
    trishaBreakAns === 'smaller',
    trishaVerdict === 'not-always',
  ];
  const trishaDone = trishaStepDone.every(Boolean);
  const completedSlides = [
    ...(matsDone ? [2] : []),
    ...(trishaDone ? [3] : []),
  ];

  // Step 1 computed outer edges & metrics for user's clicked cubes (offsetCol = 8, offsetRow = 1)
  const baseArea = 6;
  const basePerim = 14;
  const sortedCustomCells = [...customCells].sort((a, b) => {
    const [r1, c1] = a.split('-').map(Number);
    const [r2, c2] = b.split('-').map(Number);
    return r1 !== r2 ? r1 - r2 : c1 - c2;
  });
  const baseEdges = buildRectBoundaryEdges(1, 2, 6, 1);
  const customEdges = buildCellsOuterEdges(sortedCustomCells, 8, 1);
  const customArea = sortedCustomCells.length;
  const customPerim = customEdges.length;

  const triggerVibrate = useCallback((key: string, msg: string) => {
    setWrongMsg(msg);
    setShakeKey(null);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    window.requestAnimationFrame(() => {
      setShakeKey(key);
      shakeTimerRef.current = window.setTimeout(() => setShakeKey(null), 420);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (matsDone && trishaDone) markCompleted('page-7');
  }, [matsDone, trishaDone, markCompleted]);

  // Step 0 Area / Perimeter animation for Trisha's 3×2 and 4×3 rectangles
  useEffect(() => {
    if (!s0IsRunning || s0SimMode === 'idle') return;
    if (s0SimMode === 'area') {
      if (s0AreaTick >= 12) {
        setS0IsRunning(false);
        setS0AreaDone(true);
        return;
      }
      const timer = window.setTimeout(() => setS0AreaTick((t) => t + 1), 110);
      return () => window.clearTimeout(timer);
    }
    if (s0SimMode === 'perimeter') {
      if (s0PerimTick >= 14) {
        setS0IsRunning(false);
        setS0PerimDone(true);
        return;
      }
      const timer = window.setTimeout(() => setS0PerimTick((t) => t + 1), 95);
      return () => window.clearTimeout(timer);
    }
  }, [s0IsRunning, s0SimMode, s0AreaTick, s0PerimTick]);

  // Step 1 Area / Perimeter animations for 6×1 vs user-clicked shape
  useEffect(() => {
    if (!isSimRunning || simMode === 'idle') return;
    if (simMode === 'area') {
      const maxArea = Math.max(baseArea, customArea);
      if (areaTick >= maxArea) {
        setIsSimRunning(false);
        setStep1AreaMeasured(true);
        return;
      }
      const timer = window.setTimeout(() => setAreaTick((t) => t + 1), 100);
      return () => window.clearTimeout(timer);
    }
    if (simMode === 'perimeter') {
      const maxPerim = Math.max(basePerim, customPerim);
      if (perimTick >= maxPerim) {
        setIsSimRunning(false);
        setStep1PerimMeasured(true);
        return;
      }
      const timer = window.setTimeout(() => setPerimTick((t) => t + 1), 95);
      return () => window.clearTimeout(timer);
    }
  }, [isSimRunning, simMode, areaTick, perimTick, customArea, customPerim]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setMatAAns(8);
      setMatBAns(9);
      setMorePatchesAns('b');
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setS0IsRunning(false);
      setS0SimMode('perimeter');
      setS0AreaTick(12);
      setS0PerimTick(14);
      setS0AreaDone(true);
      setS0PerimDone(true);
      setTrishaExampleAns('grew');

      setCustomCells(DEFAULT_CUSTOM_CELLS);
      setIsSimRunning(false);
      setSimMode('perimeter');
      setAreaTick(9);
      setPerimTick(14);
      setStep1AreaMeasured(true);
      setStep1PerimMeasured(true);
      setTrishaBreakAns('smaller');

      setTrishaVerdict('not-always');
      setTrishaStep(2);
      setWrongMsg('');
    }
  }, [revealAnswers, slide]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setS0IsRunning(false);
    setIsSimRunning(false);
  }, []);

  const resetStep0Sim = () => {
    setS0SimMode('idle');
    setS0IsRunning(false);
    setS0AreaTick(0);
    setS0PerimTick(0);
  };

  const resetSlide3Sim = () => {
    setSimMode('idle');
    setIsSimRunning(false);
    setAreaTick(0);
    setPerimTick(0);
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setShakeKey(null);
    setRevealAnswers(false);
    if (slide === 1) {
      setMatStep(0);
      setCountedMatA([]);
      setCountedMatB([]);
      setMatAAns(null);
      setMatBAns(null);
      setMorePatchesAns(null);
      setTrishaStep(0);
      resetStep0Sim();
      setS0AreaDone(false);
      setS0PerimDone(false);
      setTrishaExampleAns(null);
      setCustomCells(DEFAULT_CUSTOM_CELLS);
      resetSlide3Sim();
      setStep1AreaMeasured(false);
      setStep1PerimMeasured(false);
      setTrishaBreakAns(null);
      setTrishaVerdict(null);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setMatStep(0);
      setCountedMatA([]);
      setCountedMatB([]);
      setMatAAns(null);
      setMatBAns(null);
      setMorePatchesAns(null);
    } else if (slide === 3) {
      setTrishaStep(0);
      resetStep0Sim();
      setS0AreaDone(false);
      setS0PerimDone(false);
      setTrishaExampleAns(null);
      setCustomCells(DEFAULT_CUSTOM_CELLS);
      resetSlide3Sim();
      setStep1AreaMeasured(false);
      setStep1PerimMeasured(false);
      setTrishaBreakAns(null);
      setTrishaVerdict(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) goToSlide(2);
    else if (slide === 2) {
      if (matStep < 2) {
        setMatStep((s) => s + 1);
        setWrongMsg('');
      } else {
        goToSlide(3);
      }
    } else if (slide === 3 && trishaStep < 2) {
      setS0IsRunning(false);
      setIsSimRunning(false);
      setTrishaStep((s) => s + 1);
      setWrongMsg('');
    } else {
      markCompleted('page-7');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && matStep > 0) {
      setMatStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide === 3 && trishaStep > 0) {
      setS0IsRunning(false);
      setIsSimRunning(false);
      setTrishaStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const startS0Area = () => {
    setWrongMsg('');
    setS0SimMode('area');
    setS0AreaTick(0);
    setS0IsRunning(true);
  };

  const startS0Perim = () => {
    setWrongMsg('');
    setS0SimMode('perimeter');
    setS0PerimTick(0);
    setS0IsRunning(true);
  };

  const startAreaAnimation = () => {
    setWrongMsg('');
    setSimMode('area');
    setAreaTick(0);
    setIsSimRunning(true);
  };

  const startPerimeterAnimation = () => {
    setWrongMsg('');
    setSimMode('perimeter');
    setPerimTick(0);
    setIsSimRunning(true);
  };

  const toggleCustomCell = (key: string) => {
    setWrongMsg('');
    setSimMode('idle');
    setIsSimRunning(false);
    setAreaTick(0);
    setPerimTick(0);
    setCustomCells((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Step 0 boundary edges on 11×5 grid (Rect 1: 3×2 at col=1, row=1; Rect 2: 4×3 at col=6, row=1)
  const s0Rect1Edges = buildRectBoundaryEdges(1, 1, 3, 2);
  const s0Rect2Edges = buildRectBoundaryEdges(6, 1, 4, 3);

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel={slide === 3 ? 'Think & Discuss' : 'Let Us Do'}
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `Q4 · Step ${matStep + 1}`
            : `Trisha · Step ${trishaStep + 1}`
        }
        subtitle={
          slide === 1
            ? "Square-Patch Mats & Trisha's Claim"
            : slide === 2
            ? 'Tap patches on Mat (a) and Mat (b) to count'
            : trishaStep === 0
            ? "Trisha's two rectangles"
            : trishaStep === 1
            ? 'Click cubes & trace perimeter dots'
            : 'Compare all cases & decide'
        }
        slides={SLIDES}
        currentSlide={slide}
        visitedSlides={visitedSlides}
        completedSlides={completedSlides}
        onSelectSlide={goToSlide}
        showClue={showClue}
        onToggleClue={() => {
          setShowAnswer(false);
          setShowClue((c) => !c);
        }}
        showAnswer={showAnswer}
        onToggleAnswer={() => {
          setShowClue(false);
          setShowAnswer((a) => !a);
        }}
        onReset={handleReset}
        clueText={
          slide === 2
            ? 'Tap every square inside Mat (a) and Mat (b) to count 1, 2, 3...'
            : trishaStep === 0
            ? 'Tap Perimeter to see the side dots on Trisha’s 3 × 2 (10 dots) and 4 × 3 (14 dots) rectangles!'
            : trishaStep === 1
            ? 'Click cubes on the right grid to add or remove squares, then tap Perimeter to count the side dots!'
            : 'Remember: 6 × 1 → 3 × 3 increased Area (6 → 9) while Perimeter shrank (14 → 12).'
        }
        answerText={
          slide === 2
            ? 'Mat (a) = 8 patches · Mat (b) = 9 patches · Different number — Mat (b) needs 1 more patch!'
            : trishaStep === 0
            ? 'Area grew (6 → 12) and Perimeter also grew (10 → 14).'
            : trishaStep === 1
            ? '6 × 1 has 14 side dots (Area 6). A 3 × 3 square has 9 cubes (bigger Area) but only 12 side dots (smaller Perimeter)!'
            : 'No, not always true! Making Area bigger can make Perimeter bigger (3×2 → 4×3), keep it the same (6×1 → 4×3), or make it smaller (6×1 → 3×3).'
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 210 150" className="w-56 h-auto" aria-hidden="true">
              <rect x="14" y="34" width="84" height="42" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
              <text x="56" y="98" textAnchor="middle" fontSize="14" fontWeight="700" fill="#78350F">Mat (a)</text>
              <rect x="120" y="20" width="66" height="66" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
              <text x="153" y="106" textAnchor="middle" fontSize="14" fontWeight="700" fill="#78350F">Mat (b)</text>
            </svg>
          }
          headline={
            <>
              Square-Patch Mats &amp; <span className="text-amber-700">Trisha&apos;s Claim</span>
            </>
          }
          body="Tap square patches to count how many cover Mat (a) and Mat (b), then test Trisha's idea: does bigger area always give a bigger perimeter?"
        />
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            4. The following mats are made of square patches of equal size. How many square patches will be required to cover each mat? Would both mats require an equal or different number of patches?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            <div className="col-span-6 flex flex-col items-center gap-3">
              <div className="w-full max-w-[460px] flex items-center justify-between text-sm font-semibold tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-900">
                    Mat (a): {countedMatA.length} counted
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900">
                    Mat (b): {countedMatB.length} counted
                  </span>
                </div>
                {(countedMatA.length > 0 || countedMatB.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCountedMatA([]);
                      setCountedMatB([]);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="w-full flex items-center justify-around gap-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="text-base font-bold text-slate-900">Mat (a)</div>
                  <svg viewBox="0 0 180 100" className="w-52 h-auto" aria-label="Mat a square patches">
                    {Array.from({ length: 2 }).map((_, r) =>
                      Array.from({ length: 4 }).map((__, c) => {
                        const k = `${r}-${c}`;
                        const idx = countedMatA.indexOf(k);
                        const isCounted = idx !== -1;
                        return (
                          <g
                            key={`a-${k}`}
                            onClick={() =>
                              setCountedMatA((prev) =>
                                prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]
                              )
                            }
                            className="cursor-pointer"
                          >
                            <rect
                              x={10 + c * 40}
                              y={10 + r * 40}
                              width="40"
                              height="40"
                              fill={isCounted ? '#FB923C' : '#FEF3C7'}
                              stroke="#92400E"
                              strokeWidth="2"
                            />
                            {isCounted && (
                              <text
                                x={30 + c * 40}
                                y={35 + r * 40}
                                textAnchor="middle"
                                fontSize="16"
                                fontWeight="700"
                                fill="#FFFFFF"
                                className="pointer-events-none"
                              >
                                {idx + 1}
                              </text>
                            )}
                          </g>
                        );
                      })
                    )}
                  </svg>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="text-base font-bold text-slate-900">Mat (b)</div>
                  <svg viewBox="0 0 140 140" className="w-40 h-auto" aria-label="Mat b square patches">
                    {Array.from({ length: 3 }).map((_, r) =>
                      Array.from({ length: 3 }).map((__, c) => {
                        const k = `${r}-${c}`;
                        const idx = countedMatB.indexOf(k);
                        const isCounted = idx !== -1;
                        return (
                          <g
                            key={`b-${k}`}
                            onClick={() =>
                              setCountedMatB((prev) =>
                                prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]
                              )
                            }
                            className="cursor-pointer"
                          >
                            <rect
                              x={10 + c * 40}
                              y={10 + r * 40}
                              width="40"
                              height="40"
                              fill={isCounted ? '#F59E0B' : '#FDE68A'}
                              stroke="#92400E"
                              strokeWidth="2"
                            />
                            {isCounted && (
                              <text
                                x={30 + c * 40}
                                y={35 + r * 40}
                                textAnchor="middle"
                                fontSize="16"
                                fontWeight="700"
                                fill="#FFFFFF"
                                className="pointer-events-none"
                              >
                                {idx + 1}
                              </text>
                            )}
                          </g>
                        );
                      })
                    )}
                  </svg>
                </div>
              </div>
            </div>

            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              {matStep === 0 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    1. How many square patches cover Mat (a)?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[6, 8, 12].map((n) => {
                      const isRight = matAAns === n && n === 8;
                      const isWrong = matAAns === n && n !== 8;
                      const isShaking = shakeKey === `ma-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setMatAAns(n);
                            if (n === 8) setWrongMsg('');
                            else
                              triggerVibrate(
                                `ma-${n}`,
                                'Tap the squares in Mat (a) to count: 4 columns × 2 rows = 8 patches!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n} patches
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matStep === 1 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    2. How many square patches cover Mat (b)?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[8, 9, 12].map((n) => {
                      const isRight = matBAns === n && n === 9;
                      const isWrong = matBAns === n && n !== 9;
                      const isShaking = shakeKey === `mb-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setMatBAns(n);
                            if (n === 9) setWrongMsg('');
                            else
                              triggerVibrate(
                                `mb-${n}`,
                                'Tap the squares in Mat (b) to count: 3 columns × 3 rows = 9 patches!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n} patches
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matStep === 2 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    3. Do both mats need an equal or different number of patches?
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { id: 'same' as const, label: 'Equal number of patches' },
                      { id: 'a' as const, label: 'Different — Mat (a) needs more' },
                      { id: 'b' as const, label: 'Different — Mat (b) needs more' },
                    ].map((opt) => {
                      const isRight = morePatchesAns === opt.id && opt.id === 'b';
                      const isWrong = morePatchesAns === opt.id && opt.id !== 'b';
                      const isShaking = shakeKey === `mp-${opt.id}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setMorePatchesAns(opt.id);
                            if (opt.id === 'b') setWrongMsg('');
                            else
                              triggerVibrate(
                                `mp-${opt.id}`,
                                'Mat (b) needs 9 patches while Mat (a) needs 8!'
                              );
                          }}
                          className={`w-full min-h-[58px] px-4 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={matStep}
            total={3}
            completedFlags={matStepDone}
            onSelect={(i) => {
              setMatStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          {trishaStep === 0 ? (
            <>
              <QuestionHeader>
                Trisha makes these two rectangles. She says, &ldquo;I increased the area of my rectangle, and the perimeter increased.&rdquo; Do you think this is always true?
              </QuestionHeader>

              <div
                data-no-tap="true"
                className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
              >
                {/* Left 7 cols: Clean 11×5 grid with side dots when tracing Perimeter */}
                <div className="col-span-7 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={startS0Area}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                          s0SimMode === 'area'
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                        }`}
                      >
                        Area
                      </button>
                      <button
                        type="button"
                        onClick={startS0Perim}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                          s0SimMode === 'perimeter'
                            ? 'bg-amber-500 text-slate-950 border-amber-600'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                        }`}
                      >
                        Perimeter
                      </button>
                      {s0SimMode !== 'idle' && (
                        <button
                          type="button"
                          onClick={resetStep0Sim}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer ml-1"
                        >
                          <RotateCcw size={13} />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>

                    <div className="text-xs font-medium text-slate-600 tabular-nums">
                      Rect 1:{' '}
                      <strong className="text-slate-900">
                        {s0SimMode === 'area'
                          ? `A ${Math.min(s0AreaTick, 6)}`
                          : s0SimMode === 'perimeter'
                          ? `P ${Math.min(s0PerimTick, 10)}`
                          : 'A 6 · P 10'}
                      </strong>{' '}
                      <span className="text-slate-300 mx-1">|</span>
                      Rect 2:{' '}
                      <strong className="text-emerald-800">
                        {s0SimMode === 'area'
                          ? `A ${s0AreaTick}`
                          : s0SimMode === 'perimeter'
                          ? `P ${s0PerimTick}`
                          : 'A 12 · P 14'}
                      </strong>
                    </div>
                  </div>

                  {/* Proportional 11×5 1 cm² grid showing 3×2 → 4×3 */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-3">
                    <svg
                      viewBox="0 0 480 248"
                      className="w-full h-auto"
                      aria-label="Trisha's two rectangles 3 by 2 and 4 by 3 on a 1 cm square grid"
                    >
                      {Array.from({ length: 5 }).map((_, r) =>
                        Array.from({ length: 11 }).map((__, c) => (
                          <rect
                            key={`s0bg-${r}-${c}`}
                            x={20 + c * 40}
                            y={24 + r * 40}
                            width="40"
                            height="40"
                            fill="#FFFFFF"
                            stroke="#E2E8F0"
                            strokeWidth="1"
                          />
                        ))
                      )}

                      {/* Rectangle 1 (3 × 2 at col 1..3, row 1..2) */}
                      <text
                        x={20 + 2.5 * 40}
                        y={24 + 1 * 40 - 11}
                        textAnchor="middle"
                        fontSize="13"
                        fontWeight="700"
                        fill="#1E40AF"
                      >
                        3 × 2
                      </text>
                      {Array.from({ length: 2 }).map((_, r) =>
                        Array.from({ length: 3 }).map((__, c) => {
                          const idx = r * 3 + c + 1;
                          const lit = s0SimMode === 'area' && s0AreaTick >= idx;
                          return (
                            <g key={`r1-${r}-${c}`}>
                              <rect
                                x={20 + (1 + c) * 40}
                                y={24 + (1 + r) * 40}
                                width="40"
                                height="40"
                                fill={lit ? '#2563EB' : '#DBEAFE'}
                                stroke="#1D4ED8"
                                strokeWidth="1.6"
                              />
                              {lit && (
                                <text
                                  x={20 + (1 + c) * 40 + 20}
                                  y={24 + (1 + r) * 40 + 25}
                                  textAnchor="middle"
                                  fontSize="14"
                                  fontWeight="700"
                                  fill="#FFFFFF"
                                >
                                  {idx}
                                </text>
                              )}
                            </g>
                          );
                        })
                      )}

                      {/* Arrow between Rectangle 1 and Rectangle 2 */}
                      <path
                        d="M 192 104 L 228 104 M 220 96 L 228 104 L 220 112"
                        fill="none"
                        stroke="#64748B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Rectangle 2 (4 × 3 at col 6..9, row 1..3) */}
                      <text
                        x={20 + 8 * 40}
                        y={24 + 1 * 40 - 11}
                        textAnchor="middle"
                        fontSize="13"
                        fontWeight="700"
                        fill="#065F46"
                      >
                        4 × 3
                      </text>
                      {Array.from({ length: 3 }).map((_, r) =>
                        Array.from({ length: 4 }).map((__, c) => {
                          const idx = r * 4 + c + 1;
                          const lit = s0SimMode === 'area' && s0AreaTick >= idx;
                          return (
                            <g key={`r2-${r}-${c}`}>
                              <rect
                                x={20 + (6 + c) * 40}
                                y={24 + (1 + r) * 40}
                                width="40"
                                height="40"
                                fill={lit ? '#059669' : '#A7F3D0'}
                                stroke="#047857"
                                strokeWidth="1.6"
                              />
                              {lit && (
                                <text
                                  x={20 + (6 + c) * 40 + 20}
                                  y={24 + (1 + r) * 40 + 25}
                                  textAnchor="middle"
                                  fontSize="14"
                                  fontWeight="700"
                                  fill="#FFFFFF"
                                >
                                  {idx}
                                </text>
                              )}
                            </g>
                          );
                        })
                      )}

                      {/* Perimeter trace + per-side dots on Rect 1 */}
                      {s0SimMode === 'perimeter' &&
                        s0Rect1Edges.slice(0, s0PerimTick).map((e, i) => (
                          <g key={`s0e1-${i}`}>
                            <line
                              x1={20 + e.x1 * 40}
                              y1={24 + e.y1 * 40}
                              x2={20 + e.x2 * 40}
                              y2={24 + e.y2 * 40}
                              stroke="#D97706"
                              strokeWidth="4"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={20 + e.mx * 40}
                              cy={24 + e.my * 40}
                              r="4.2"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                          </g>
                        ))}
                      {s0SimMode === 'perimeter' &&
                        s0PerimTick > 0 &&
                        s0PerimTick <= s0Rect1Edges.length && (
                          <circle
                            cx={20 + s0Rect1Edges[s0PerimTick - 1].x2 * 40}
                            cy={24 + s0Rect1Edges[s0PerimTick - 1].y2 * 40}
                            r="5"
                            fill="#92400E"
                          />
                        )}

                      {/* Perimeter trace + per-side dots on Rect 2 */}
                      {s0SimMode === 'perimeter' &&
                        s0Rect2Edges.slice(0, s0PerimTick).map((e, i) => (
                          <g key={`s0e2-${i}`}>
                            <line
                              x1={20 + e.x1 * 40}
                              y1={24 + e.y1 * 40}
                              x2={20 + e.x2 * 40}
                              y2={24 + e.y2 * 40}
                              stroke="#D97706"
                              strokeWidth="4"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={20 + e.mx * 40}
                              cy={24 + e.my * 40}
                              r="4.2"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                          </g>
                        ))}
                      {s0SimMode === 'perimeter' &&
                        s0PerimTick > 0 &&
                        s0PerimTick <= s0Rect2Edges.length && (
                          <circle
                            cx={20 + s0Rect2Edges[s0PerimTick - 1].x2 * 40}
                            cy={24 + s0Rect2Edges[s0PerimTick - 1].y2 * 40}
                            r="5"
                            fill="#92400E"
                          />
                        )}
                    </svg>
                  </div>
                </div>

                {/* Right 5 cols: Focused question without extra cards */}
                <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-6">
                  <div className="text-xl font-bold text-slate-900 leading-snug">
                    In Trisha&apos;s two rectangles, Area grew (<span className="tabular-nums">6 → 12</span>). What happened to the Perimeter?
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { id: 'grew' as const, label: 'It also increased (10 → 14)' },
                      { id: 'same' as const, label: 'It stayed the same (10)' },
                      { id: 'shrank' as const, label: 'It got smaller (10 → 8)' },
                    ].map((opt) => {
                      const isRight = trishaExampleAns === opt.id && opt.id === 'grew';
                      const isWrong = trishaExampleAns === opt.id && opt.id !== 'grew';
                      const isShaking = shakeKey === `s0-${opt.id}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTrishaExampleAns(opt.id);
                            if (opt.id === 'grew') {
                              setS0AreaDone(true);
                              setS0PerimDone(true);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `s0-${opt.id}`,
                                'Tap Perimeter and count the side dots: 3 × 2 has 10 dots, 4 × 3 has 14 dots!'
                              );
                            }
                          }}
                          className={`w-full min-h-[54px] px-4 rounded-xl border text-left font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : trishaStep === 1 ? (
            <>
              <QuestionHeader>
                Trisha makes these two rectangles. She says, &ldquo;I increased the area of my rectangle, and the perimeter increased.&rdquo; Do you think this is always true?
              </QuestionHeader>

              <div
                data-no-tap="true"
                className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
              >
                {/* Left 7 cols: Direct click-to-toggle cube grid + Per-side dot perimeter tracer */}
                <div className="col-span-7 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={startAreaAnimation}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                          simMode === 'area'
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                        }`}
                      >
                        Area
                      </button>
                      <button
                        type="button"
                        onClick={startPerimeterAnimation}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                          simMode === 'perimeter'
                            ? 'bg-amber-500 text-slate-950 border-amber-600'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                        }`}
                      >
                        Perimeter
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCells([]);
                          resetSlide3Sim();
                          setWrongMsg('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer ml-1"
                      >
                        Clear cubes
                      </button>
                      {customCells.join(',') !== DEFAULT_CUSTOM_CELLS.join(',') && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomCells(DEFAULT_CUSTOM_CELLS);
                            resetSlide3Sim();
                            setWrongMsg('');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer ml-1"
                        >
                          <RotateCcw size={12} />
                          <span>3 × 3</span>
                        </button>
                      )}
                    </div>

                    <div className="text-xs font-medium text-slate-600 tabular-nums">
                      Strip 6×1:{' '}
                      <strong className="text-slate-900">A {baseArea} · P {basePerim}</strong>
                      <span className="text-slate-300 mx-1.5">|</span>
                      Yours:{' '}
                      <strong
                        className={
                          customArea > baseArea && customPerim < basePerim
                            ? 'text-rose-700'
                            : 'text-emerald-800'
                        }
                      >
                        A {simMode === 'area' && isSimRunning ? Math.min(areaTick, customArea) : customArea} · P{' '}
                        {simMode === 'perimeter' && isSimRunning
                          ? Math.min(perimTick, customPerim)
                          : customPerim}
                      </strong>
                    </div>
                  </div>

                  {/* Interactive 15×6 Grid (CELL = 34): Left 6×1 strip + Right 6×4 clickable cubes */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
                    <svg
                      viewBox="0 0 534 238"
                      className="w-full h-auto"
                      aria-label="1 cm square grid with clickable cubes and perimeter dots"
                    >
                      {Array.from({ length: 6 }).map((_, r) =>
                        Array.from({ length: 15 }).map((__, c) => {
                          const inInteractiveZone = r >= 1 && r <= 4 && c >= 8 && c <= 13;
                          const localKey = `${r - 1}-${c - 8}`;
                          const isSelected = inInteractiveZone && customCells.includes(localKey);
                          const countIdx = isSelected ? sortedCustomCells.indexOf(localKey) + 1 : 0;
                          const activeArea =
                            simMode === 'area' && isSelected && areaTick >= countIdx;

                          return (
                            <g
                              key={`cell-${r}-${c}`}
                              onClick={
                                inInteractiveZone ? () => toggleCustomCell(localKey) : undefined
                              }
                              className={inInteractiveZone ? 'cursor-pointer' : undefined}
                            >
                              <rect
                                x={12 + c * 34}
                                y={18 + r * 34}
                                width="34"
                                height="34"
                                fill={
                                  activeArea
                                    ? '#059669'
                                    : isSelected
                                    ? '#A7F3D0'
                                    : inInteractiveZone
                                    ? '#F8FAFC'
                                    : '#FFFFFF'
                                }
                                stroke={
                                  isSelected
                                    ? '#047857'
                                    : inInteractiveZone
                                    ? '#CBD5E1'
                                    : '#E2E8F0'
                                }
                                strokeWidth={isSelected ? '1.6' : '1'}
                              />
                              {activeArea && (
                                <text
                                  x={12 + c * 34 + 17}
                                  y={18 + r * 34 + 22}
                                  textAnchor="middle"
                                  fontSize="13"
                                  fontWeight="700"
                                  fill="#FFFFFF"
                                  className="pointer-events-none"
                                >
                                  {countIdx}
                                </text>
                              )}
                            </g>
                          );
                        })
                      )}

                      {/* Reference Strip Label + Cubes (6 × 1 at col 1..6, row 2) */}
                      <text
                        x={12 + 4 * 34}
                        y={18 + 2 * 34 - 10}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill="#1E40AF"
                      >
                        6 × 1
                      </text>
                      {Array.from({ length: 6 }).map((_, c) => {
                        const idx = c + 1;
                        const activeCount = simMode === 'area' && areaTick >= idx;
                        return (
                          <g key={`base-${c}`}>
                            <rect
                              x={12 + (1 + c) * 34}
                              y={18 + 2 * 34}
                              width="34"
                              height="34"
                              fill={activeCount ? '#2563EB' : '#DBEAFE'}
                              stroke="#1D4ED8"
                              strokeWidth="1.6"
                            />
                            {activeCount && (
                              <text
                                x={12 + (1 + c) * 34 + 17}
                                y={18 + 2 * 34 + 22}
                                textAnchor="middle"
                                fontSize="13"
                                fontWeight="700"
                                fill="#FFFFFF"
                              >
                                {idx}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Right Interactive Zone Label */}
                      <text
                        x={12 + 11 * 34}
                        y={18 + 1 * 34 - 6}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill="#065F46"
                      >
                        Click cubes ({customArea})
                      </text>

                      {/* Perimeter Trace + Per-Side Dots on 6 × 1 */}
                      {simMode === 'perimeter' &&
                        baseEdges.slice(0, perimTick).map((e, i) => (
                          <g key={`be-${i}`}>
                            <line
                              x1={12 + e.x1 * 34}
                              y1={18 + e.y1 * 34}
                              x2={12 + e.x2 * 34}
                              y2={18 + e.y2 * 34}
                              stroke="#D97706"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={12 + e.mx * 34}
                              cy={18 + e.my * 34}
                              r="4"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="1.4"
                            />
                          </g>
                        ))}
                      {simMode === 'perimeter' &&
                        perimTick > 0 &&
                        perimTick <= baseEdges.length && (
                          <circle
                            cx={12 + baseEdges[perimTick - 1].x2 * 34}
                            cy={18 + baseEdges[perimTick - 1].y2 * 34}
                            r="4.6"
                            fill="#92400E"
                          />
                        )}

                      {/* Perimeter Trace + Per-Side Dots on User's Clicked Shape */}
                      {simMode === 'perimeter' &&
                        customEdges.slice(0, perimTick).map((e, i) => (
                          <g key={`ce-${i}`}>
                            <line
                              x1={12 + e.x1 * 34}
                              y1={18 + e.y1 * 34}
                              x2={12 + e.x2 * 34}
                              y2={18 + e.y2 * 34}
                              stroke="#D97706"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={12 + e.mx * 34}
                              cy={18 + e.my * 34}
                              r="4"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="1.4"
                            />
                          </g>
                        ))}
                      {simMode === 'perimeter' &&
                        perimTick > 0 &&
                        perimTick <= customEdges.length && (
                          <circle
                            cx={12 + customEdges[perimTick - 1].x2 * 34}
                            cy={18 + customEdges[perimTick - 1].y2 * 34}
                            r="4.6"
                            fill="#92400E"
                          />
                        )}
                    </svg>
                  </div>
                </div>

                {/* Right 5 cols: Focused question only — no clutter */}
                <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-6">
                  <div className="text-xl font-bold text-slate-900 leading-snug">
                    Compare <span className="tabular-nums">6 × 1</span> (Area <span className="tabular-nums">6</span>, Border <span className="tabular-nums">14</span>) with <span className="tabular-nums">3 × 3</span> (Area <span className="tabular-nums">9</span>). What happened to the Perimeter?
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { id: 'grew' as const, label: 'Perimeter got bigger (> 14)' },
                      { id: 'same' as const, label: 'Perimeter stayed 14' },
                      { id: 'smaller' as const, label: 'Perimeter got smaller (14 → 12)' },
                    ].map((opt) => {
                      const isRight = trishaBreakAns === opt.id && opt.id === 'smaller';
                      const isWrong = trishaBreakAns === opt.id && opt.id !== 'smaller';
                      const isShaking = shakeKey === `s1-${opt.id}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTrishaBreakAns(opt.id);
                            if (opt.id === 'smaller') {
                              setCustomCells(DEFAULT_CUSTOM_CELLS);
                              setStep1AreaMeasured(true);
                              setStep1PerimMeasured(true);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `s1-${opt.id}`,
                                'Tap Perimeter with 3 × 3 cubes: 6 × 1 has 14 side dots, while 3 × 3 only has 12 side dots!'
                              );
                            }
                          }}
                          className={`w-full min-h-[52px] px-4 rounded-xl border text-left font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <QuestionHeader>
                Trisha makes these two rectangles. She says, &ldquo;I increased the area of my rectangle, and the perimeter increased.&rdquo; Do you think this is always true?
              </QuestionHeader>

              <div
                data-no-tap="true"
                className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
              >
                {/* Left 7 cols: Three clean visual proof rows (no extra footer text) */}
                <div className="col-span-7 flex flex-col gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 tabular-nums">
                    <div className="flex items-center gap-3.5">
                      <svg viewBox="0 0 130 56" className="w-28 h-auto shrink-0" aria-hidden="true">
                        {Array.from({ length: 2 }).map((_, r) =>
                          Array.from({ length: 3 }).map((__, c) => (
                            <rect
                              key={`c1a-${r}-${c}`}
                              x={4 + c * 14}
                              y={14 + r * 14}
                              width="14"
                              height="14"
                              fill="#DBEAFE"
                              stroke="#1D4ED8"
                              strokeWidth="1.2"
                            />
                          ))
                        )}
                        <path d="M 52 28 L 62 28" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
                        {Array.from({ length: 3 }).map((_, r) =>
                          Array.from({ length: 4 }).map((__, c) => (
                            <rect
                              key={`c1b-${r}-${c}`}
                              x={68 + c * 14}
                              y={7 + r * 14}
                              width="14"
                              height="14"
                              fill="#A7F3D0"
                              stroke="#047857"
                              strokeWidth="1.2"
                            />
                          ))
                        )}
                      </svg>
                      <div>
                        <div className="text-sm font-bold text-slate-900">3 × 2 → 4 × 3</div>
                        <div className="text-xs text-slate-600">Area: 6 → 12 · Perimeter: 10 → 14</div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <TrendingUp size={15} />
                      <span>Grew</span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 tabular-nums">
                    <div className="flex items-center gap-3.5">
                      <svg viewBox="0 0 162 56" className="w-32 h-auto shrink-0" aria-hidden="true">
                        {Array.from({ length: 6 }).map((_, c) => (
                          <rect
                            key={`c2a-${c}`}
                            x={4 + c * 12}
                            y={22}
                            width="12"
                            height="12"
                            fill="#DBEAFE"
                            stroke="#1D4ED8"
                            strokeWidth="1.2"
                          />
                        ))}
                        <path d="M 82 28 L 92 28" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
                        {Array.from({ length: 3 }).map((_, r) =>
                          Array.from({ length: 4 }).map((__, c) => (
                            <rect
                              key={`c2b-${r}-${c}`}
                              x={98 + c * 14}
                              y={7 + r * 14}
                              width="14"
                              height="14"
                              fill="#FEF3C7"
                              stroke="#B45309"
                              strokeWidth="1.2"
                            />
                          ))
                        )}
                      </svg>
                      <div>
                        <div className="text-sm font-bold text-slate-900">6 × 1 → 4 × 3</div>
                        <div className="text-xs text-slate-600">Area: 6 → 12 · Perimeter: 14 → 14</div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                      <Equal size={15} />
                      <span>Same</span>
                    </div>
                  </div>

                  <div className="bg-rose-50/70 border border-rose-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 tabular-nums">
                    <div className="flex items-center gap-3.5">
                      <svg viewBox="0 0 162 56" className="w-32 h-auto shrink-0" aria-hidden="true">
                        {Array.from({ length: 6 }).map((_, c) => (
                          <rect
                            key={`c3a-${c}`}
                            x={4 + c * 12}
                            y={22}
                            width="12"
                            height="12"
                            fill="#DBEAFE"
                            stroke="#1D4ED8"
                            strokeWidth="1.2"
                          />
                        ))}
                        <path d="M 82 28 L 92 28" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
                        {Array.from({ length: 3 }).map((_, r) =>
                          Array.from({ length: 3 }).map((__, c) => (
                            <rect
                              key={`c3b-${r}-${c}`}
                              x={104 + c * 14}
                              y={7 + r * 14}
                              width="14"
                              height="14"
                              fill="#FECDD3"
                              stroke="#BE123C"
                              strokeWidth="1.2"
                            />
                          ))
                        )}
                      </svg>
                      <div>
                        <div className="text-sm font-bold text-slate-900">6 × 1 → 3 × 3</div>
                        <div className="text-xs text-slate-700">Area: 6 → 9 · Perimeter: 14 → 12</div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                      <TrendingDown size={15} />
                      <span>Shrank</span>
                    </div>
                  </div>
                </div>

                {/* Right 5 cols: Final NCERT Conclusion */}
                <div className="col-span-5 flex flex-col justify-center gap-3.5 border-l border-slate-200 pl-6">
                  <div className="text-xl font-bold text-slate-900 leading-snug">
                    If Area increases, does Perimeter ALWAYS increase?
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTrishaVerdict('always');
                      triggerVibrate(
                        'trisha-always',
                        'Look at 6 × 1 → 3 × 3: Area grew (6 → 9), yet Perimeter shrank (14 → 12)!'
                      );
                    }}
                    className={`w-full min-h-[56px] px-4 rounded-xl border text-left font-semibold text-base cursor-pointer transition-colors ${
                      shakeKey === 'trisha-always' ? 'animate-vibrate ' : ''
                    }${
                      trishaVerdict === 'always'
                        ? 'bg-rose-100 border-rose-500 text-rose-900'
                        : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                    }`}
                  >
                    Yes, always true
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrishaVerdict('not-always');
                      setTrishaExampleAns('grew');
                      setTrishaBreakAns('smaller');
                      setWrongMsg('');
                    }}
                    className={`w-full min-h-[56px] px-4 rounded-xl border text-left font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                      trishaVerdict === 'not-always'
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                    }`}
                  >
                    <span>No, not always! Perimeter can stay same or shrink</span>
                    {trishaVerdict === 'not-always' && <CheckCircle2 size={18} />}
                  </button>
                </div>
              </div>
            </>
          )}

          <StepDots
            current={trishaStep}
            total={3}
            completedFlags={trishaStepDone}
            onSelect={(i) => {
              setS0IsRunning(false);
              setIsSimRunning(false);
              setTrishaStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : (slide === 2 && matsDone) || (slide === 3 && trishaDone)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && matsDone) || (slide === 3 && trishaDone)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'Start Activity to compare Mats (a) and (b).'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? matsDone
              ? 'Mat (b) holds 9 patches vs Mat (a) 8 patches! Continue to Trisha’s Think & Discuss.'
              : 'Tap the patches inside Mat (a) and Mat (b) to count them.'
            : trishaStep === 0
            ? trishaExampleAns === 'grew'
              ? 'Yes! Area grew (6 → 12) and Perimeter grew (10 → 14).'
              : 'Tap Area or Perimeter to count Trisha’s two rectangles.'
            : trishaStep === 1
            ? trishaBreakAns === 'smaller'
              ? 'Right! 3 × 3 has 9 cubes (bigger Area) but only 12 side dots (smaller Perimeter).'
              : 'Click cubes on the grid and tap Perimeter to count the side dots!'
            : trishaDone
            ? 'Exactly! Bigger area does NOT always mean bigger perimeter.'
            : 'Compare all three cases and choose your answer.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 2 && matStep < 2
            ? 'Next Step'
            : slide === 2
            ? 'Next Part'
            : trishaStep < 2
            ? 'Next Step'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
