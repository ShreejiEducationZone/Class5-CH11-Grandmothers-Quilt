import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Check, CheckCircle2, Footprints, Grid, RotateCcw } from 'lucide-react';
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
  { id: 2, label: 'Shapes (a)–(f)' },
];

type ShapeId = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';

interface GreenShape {
  id: ShapeId;
  label: string;
  cells: Array<[number, number]>;
  /** Placement offset [rowOffset, colOffset] on unified 19×10 grid */
  offset: [number, number];
  /** Label position [row, col] on unified 19×10 grid */
  badgeAt: [number, number];
}

const GREEN_SHAPES: GreenShape[] = [
  {
    id: 'b',
    label: 'Shape (b)',
    cells: [
      [0, 0], [0, 1],
      [1, 1], [1, 2],
      [2, 1], [2, 2],
      [3, 1], [3, 2],
      [4, 1], [4, 2],
      [5, 1], [5, 2],
    ],
    offset: [1, 1],
    badgeAt: [0.65, 2.0],
  },
  {
    id: 'a',
    label: 'Shape (a)',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5],
    ],
    offset: [1, 5],
    badgeAt: [0.65, 8.0],
  },
  {
    id: 'd',
    label: 'Shape (d)',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3],
      [1, 0], [1, 1], [1, 2], [1, 3],
      [2, 0], [2, 1], [2, 2], [2, 3],
    ],
    offset: [4, 5],
    badgeAt: [3.65, 7.0],
  },
  {
    id: 'c',
    label: 'Shape (c)',
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
      [3, 0], [3, 1], [3, 2],
    ],
    offset: [1, 12],
    badgeAt: [0.65, 13.5],
  },
  {
    id: 'e',
    label: 'Shape (e)',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
    ],
    offset: [6, 10],
    badgeAt: [5.65, 14.0],
  },
  {
    id: 'f',
    label: 'Shape (f)',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
      [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11],
    ],
    offset: [8, 1],
    badgeAt: [7.65, 7.0],
  },
];

// Display order (a)-(f) for controls
const SHAPES_ALPHA: GreenShape[] = ['a', 'b', 'c', 'd', 'e', 'f'].map(
  (id) => GREEN_SHAPES.find((s) => s.id === id)!
);

interface EdgeSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
}

function computePolyStats(cells: Array<[number, number]>) {
  const keySet = new Set(cells.map(([r, c]) => `${r},${c}`));
  const raw: EdgeSeg[] = [];
  for (const [r, c] of cells) {
    if (!keySet.has(`${r - 1},${c}`)) {
      raw.push({ x1: c, y1: r, x2: c + 1, y2: r, mx: c + 0.5, my: r });
    }
    if (!keySet.has(`${r},${c + 1}`)) {
      raw.push({ x1: c + 1, y1: r, x2: c + 1, y2: r + 1, mx: c + 1, my: r + 0.5 });
    }
    if (!keySet.has(`${r + 1},${c}`)) {
      raw.push({ x1: c + 1, y1: r + 1, x2: c, y2: r + 1, mx: c + 0.5, my: r + 1 });
    }
    if (!keySet.has(`${r},${c - 1}`)) {
      raw.push({ x1: c, y1: r + 1, x2: c, y2: r, mx: c, my: r + 0.5 });
    }
  }
  raw.sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1);
  const used = new Array(raw.length).fill(false);
  const edges: EdgeSeg[] = [];
  if (raw.length > 0) {
    used[0] = true;
    edges.push(raw[0]);
    while (edges.length < raw.length) {
      const curr = edges[edges.length - 1];
      const dx = curr.x2 - curr.x1;
      const dy = curr.y2 - curr.y1;
      let bestIdx = -1;
      let bestScore = -999;
      for (let i = 0; i < raw.length; i++) {
        if (used[i]) continue;
        const cand = raw[i];
        if (cand.x1 === curr.x2 && cand.y1 === curr.y2) {
          const cdx = cand.x2 - cand.x1;
          const cdy = cand.y2 - cand.y1;
          const cross = dx * cdy - dy * cdx;
          const dot = dx * cdx + dy * cdy;
          const score = cross !== 0 ? (cross < 0 ? 3 : 1) : dot > 0 ? 2 : 0;
          if (score > bestScore) {
            bestScore = score;
            bestIdx = i;
          }
        }
      }
      if (bestIdx === -1) {
        const nextUnused = used.findIndex((u) => !u);
        if (nextUnused === -1) break;
        bestIdx = nextUnused;
      }
      used[bestIdx] = true;
      edges.push(raw[bestIdx]);
    }
  }
  return { area: cells.length, perimeter: edges.length, edges };
}

const COMPARE_CARDS: Array<{
  id: ShapeId;
  title: string;
  subtitle: string;
  cells: Array<[number, number]>;
  offsetX: number;
  offsetY: number;
  fill: string;
  activeFill: string;
  stroke: string;
}> = [
  {
    id: 'c',
    title: 'Shape (c) · 4 × 3',
    subtitle: 'Compact block',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3],
      [1, 0], [1, 1], [1, 2], [1, 3],
      [2, 0], [2, 1], [2, 2], [2, 3],
    ],
    offsetX: 82,
    offsetY: 18,
    fill: '#DCFCE7',
    activeFill: '#16A34A',
    stroke: '#15803D',
  },
  {
    id: 'a',
    title: 'Shape (a) · 6 × 2',
    subtitle: 'Medium rectangle',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5],
    ],
    offsetX: 66,
    offsetY: 26,
    fill: '#DBEAFE',
    activeFill: '#2563EB',
    stroke: '#1D4ED8',
  },
  {
    id: 'f',
    title: 'Shape (f) · 12 × 1',
    subtitle: 'Long thin strip',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
      [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11],
    ],
    offsetX: 18,
    offsetY: 34,
    fill: '#FEF3C7',
    activeFill: '#D97706',
    stroke: '#B45309',
  },
];

export const Page8: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [qStep, setQStep] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<ShapeId>('a');

  // Interactive Area & Perimeter animations on unified grid
  const [simMode, setSimMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [areaTick, setAreaTick] = useState<number>(0);
  const [walkCount, setWalkCount] = useState<number>(0);
  const [areaMeasured, setAreaMeasured] = useState<Record<string, boolean>>({});
  const [perimMeasured, setPerimMeasured] = useState<Record<string, boolean>>({});

  // Step 0-2 answers
  const [tickedIds, setTickedIds] = useState<Set<ShapeId>>(new Set());
  const [smallestPerimAns, setSmallestPerimAns] = useState<number | null>(null);
  const [largestPerimAns, setLargestPerimAns] = useState<ShapeId | null>(null);

  // Step 3 side-by-side comparison state
  const [compareMode, setCompareMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isCompareRunning, setIsCompareRunning] = useState<boolean>(false);
  const [compareAreaTick, setCompareAreaTick] = useState<number>(0);
  const [comparePerimTick, setComparePerimTick] = useState<number>(0);
  const [compareAreaDone, setCompareAreaDone] = useState<boolean>(false);
  const [comparePerimDone, setComparePerimDone] = useState<boolean>(false);
  const [compareAns, setCompareAns] = useState<'same' | 'diff' | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const expected12 = new Set<ShapeId>(['a', 'b', 'c', 'd', 'f']);
  const tickedCorrectly =
    tickedIds.size === 5 && Array.from(expected12).every((id) => tickedIds.has(id));
  const stepFlags = [
    tickedCorrectly,
    smallestPerimAns === 14,
    largestPerimAns === 'f',
    compareAns === 'diff',
  ];
  const allDone = stepFlags.every(Boolean);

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
    if (allDone) markCompleted('page-8');
  }, [allDone, markCompleted]);

  const activeShape = GREEN_SHAPES.find((s) => s.id === selectedId) || GREEN_SHAPES[1];
  const stats = computePolyStats(activeShape.cells);

  // Unified grid Area / Perimeter animations (Steps 0-2)
  useEffect(() => {
    if (!isSimRunning || simMode === 'idle') return;
    if (simMode === 'area') {
      if (areaTick >= stats.area) {
        setIsSimRunning(false);
        setAreaMeasured((prev) => ({ ...prev, [activeShape.id]: true }));
        return;
      }
      const timer = window.setTimeout(() => setAreaTick((t) => t + 1), 100);
      return () => window.clearTimeout(timer);
    }
    if (simMode === 'perimeter') {
      if (walkCount >= stats.edges.length) {
        setIsSimRunning(false);
        setPerimMeasured((prev) => ({ ...prev, [activeShape.id]: true }));
        return;
      }
      const timer = window.setTimeout(() => setWalkCount((w) => w + 1), 70);
      return () => window.clearTimeout(timer);
    }
  }, [isSimRunning, simMode, areaTick, walkCount, stats.area, stats.edges.length, activeShape.id]);

  // Step 3 side-by-side comparison animations
  useEffect(() => {
    if (!isCompareRunning || compareMode === 'idle') return;
    if (compareMode === 'area') {
      if (compareAreaTick >= 12) {
        setIsCompareRunning(false);
        setCompareAreaDone(true);
        return;
      }
      const timer = window.setTimeout(() => setCompareAreaTick((t) => t + 1), 100);
      return () => window.clearTimeout(timer);
    }
    if (compareMode === 'perimeter') {
      if (comparePerimTick >= 26) {
        setIsCompareRunning(false);
        setComparePerimDone(true);
        return;
      }
      const timer = window.setTimeout(() => setComparePerimTick((t) => t + 1), 65);
      return () => window.clearTimeout(timer);
    }
  }, [isCompareRunning, compareMode, compareAreaTick, comparePerimTick]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setAreaMeasured({ a: true, b: true, c: true, d: true, e: true, f: true });
      setPerimMeasured({ a: true, b: true, c: true, d: true, e: true, f: true });
      setSelectedId('f');
      setSimMode('perimeter');
      setIsSimRunning(false);
      setAreaTick(12);
      setWalkCount(26);
      setTickedIds(new Set(['a', 'b', 'c', 'd', 'f']));
      setSmallestPerimAns(14);
      setLargestPerimAns('f');
      setCompareMode('perimeter');
      setIsCompareRunning(false);
      setCompareAreaTick(12);
      setComparePerimTick(26);
      setCompareAreaDone(true);
      setComparePerimDone(true);
      setCompareAns('diff');
      setWrongMsg('');
    }
  }, [revealAnswers, slide]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setIsSimRunning(false);
    setIsCompareRunning(false);
  }, []);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setShakeKey(null);
    setRevealAnswers(false);
    setQStep(0);
    setSelectedId('a');
    setSimMode('idle');
    setIsSimRunning(false);
    setAreaTick(0);
    setWalkCount(0);
    setAreaMeasured({});
    setPerimMeasured({});
    setTickedIds(new Set());
    setSmallestPerimAns(null);
    setLargestPerimAns(null);
    setCompareMode('idle');
    setIsCompareRunning(false);
    setCompareAreaTick(0);
    setComparePerimTick(0);
    setCompareAreaDone(false);
    setComparePerimDone(false);
    setCompareAns(null);
    if (slide === 1) {
      setVisitedSlides([1]);
    }
  };

  const handleNext = () => {
    if (slide === 1) goToSlide(2);
    else if (qStep < 3) {
      setQStep((s) => s + 1);
      setWrongMsg('');
      setIsSimRunning(false);
      setIsCompareRunning(false);
    } else {
      markCompleted('page-8');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && qStep > 0) {
      setQStep((s) => s - 1);
      setWrongMsg('');
      setIsSimRunning(false);
      setIsCompareRunning(false);
    } else if (slide > 1) {
      goToSlide(1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const selectShape = (id: ShapeId) => {
    setSelectedId(id);
    setIsSimRunning(false);
    setSimMode('idle');
    setAreaTick(0);
    setWalkCount(0);
    setWrongMsg('');
  };

  const startAreaAnim = () => {
    setWrongMsg('');
    setSimMode('area');
    setAreaTick(0);
    setIsSimRunning(true);
  };

  const startPerimAnim = () => {
    setWrongMsg('');
    setSimMode('perimeter');
    setWalkCount(0);
    setIsSimRunning(true);
  };

  const toggleTick = (id: ShapeId) => {
    selectShape(id);
    if (id === 'e') {
      triggerVibrate(
        'tick-e',
        'Press Area on Shape (e) — it only has 8 squares, not 12!'
      );
      return;
    }
    setWrongMsg('');
    setTickedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Explore"
        partLabel={slide === 1 ? 'Intro' : `Q1 · Step ${qStep + 1}`}
        subtitle={
          slide === 1
            ? 'Same Area, Different Perimeters'
            : qStep < 3
            ? 'Click any shape on the grid, then press Area or Perimeter'
            : 'Compare shapes with the same area side-by-side'
        }
        slides={SLIDES}
        currentSlide={slide}
        visitedSlides={visitedSlides}
        completedSlides={allDone ? [2] : []}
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
          qStep === 3
            ? 'Press "Area" to see all three have 12 squares, then press "Perimeter" to see their side dots stretch from 14 to 26!'
            : 'Click any shape (a)–(f) directly on the grid. Press "Area" to count inside squares (1, 2, 3...) and "Perimeter" to trace the side dots.'
        }
        answerText="12 sq cm shapes: (a), (b), (c), (d), (f) · Smallest perimeter: 14 cm (c & d) · Largest perimeter: 26 cm (f)."
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 180 150" className="w-48 h-auto" aria-hidden="true">
              <rect x="20" y="25" width="68" height="51" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
              <text x="54" y="96" textAnchor="middle" fontSize="14" fontWeight="700" fill="#166534">Shape (c)</text>
              <rect x="14" y="112" width="150" height="16" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
              <text x="89" y="144" textAnchor="middle" fontSize="14" fontWeight="700" fill="#166534">Shape (f)</text>
            </svg>
          }
          headline={
            <>
              Same Area, <span className="text-emerald-700">Different Perimeters</span>
            </>
          }
          body="Click shapes (a)–(f) right on the grid, count inside squares with Area, and trace side dots with Perimeter to compare them."
        />
      ) : qStep < 3 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            1. Tick the shapes with the same area. Find the perimeters of these shapes. What do you notice? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* Left 7 cols: Unified Clickable 1 cm² Grid */}
            <div className="col-span-7 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xl font-bold text-slate-900">
                  Shape ({activeShape.id})
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={startAreaAnim}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                      simMode === 'area'
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                  >
                    <Grid size={15} />
                    <span>Area (1, 2, 3...)</span>
                  </button>

                  <button
                    type="button"
                    onClick={startPerimAnim}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                      simMode === 'perimeter'
                        ? 'bg-amber-500 text-slate-950 border-amber-600'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    <Footprints size={15} />
                    <span>Perimeter</span>
                  </button>

                  {simMode !== 'idle' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSimMode('idle');
                        setIsSimRunning(false);
                        setAreaTick(0);
                        setWalkCount(0);
                      }}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer px-1.5"
                    >
                      <RotateCcw size={14} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Unified 19 × 10 Grid containing ALL 6 Shapes (a)-(f) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-2">
                <svg
                  viewBox="0 0 532 280"
                  className="w-full max-h-[325px] mx-auto h-auto"
                  aria-label="Unified 1 cm square grid containing shapes a through f"
                >
                  {Array.from({ length: 10 }).map((_, r) =>
                    Array.from({ length: 19 }).map((__, c) => (
                      <rect
                        key={`bg-${r}-${c}`}
                        x={c * 28}
                        y={r * 28}
                        width="28"
                        height="28"
                        fill="#FFFFFF"
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                    ))
                  )}

                  {GREEN_SHAPES.map((shape) => {
                    const isSelected = shape.id === activeShape.id;
                    const [rOff, cOff] = shape.offset;
                    return (
                      <g
                        key={`shape-${shape.id}`}
                        onClick={() => selectShape(shape.id)}
                        className="cursor-pointer"
                      >
                        <text
                          x={shape.badgeAt[1] * 28}
                          y={shape.badgeAt[0] * 28}
                          textAnchor="middle"
                          fontSize="14"
                          fontWeight="700"
                          fill={isSelected ? '#14532D' : '#475569'}
                          className="pointer-events-none"
                        >
                          ({shape.id})
                        </text>

                        {shape.cells.map(([lr, lc], idx) => {
                          const gr = rOff + lr;
                          const gc = cOff + lc;
                          const sqNum = idx + 1;
                          const isAreaActive =
                            isSelected && simMode === 'area' && areaTick >= sqNum;
                          return (
                            <g key={`c-${shape.id}-${idx}`}>
                              <rect
                                x={gc * 28}
                                y={gr * 28}
                                width="28"
                                height="28"
                                fill={
                                  isAreaActive
                                    ? '#16A34A'
                                    : isSelected
                                    ? '#86EFAC'
                                    : '#DCFCE7'
                                }
                                stroke={isSelected ? '#15803D' : '#86EFAC'}
                                strokeWidth={isSelected ? '1.5' : '1'}
                              />
                              {isAreaActive && (
                                <text
                                  x={gc * 28 + 14}
                                  y={gr * 28 + 19.5}
                                  textAnchor="middle"
                                  fontSize="13.5"
                                  fontWeight="700"
                                  fill="#FFFFFF"
                                  className="pointer-events-none"
                                >
                                  {sqNum}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Perimeter Outer Line Walk + Per-Side Dots */}
                  {simMode === 'perimeter' &&
                    stats.edges.slice(0, walkCount).map((e, idx) => {
                      const [rOff, cOff] = activeShape.offset;
                      return (
                        <g key={`pedge-${idx}`} className="pointer-events-none">
                          <line
                            x1={(cOff + e.x1) * 28}
                            y1={(rOff + e.y1) * 28}
                            x2={(cOff + e.x2) * 28}
                            y2={(rOff + e.y2) * 28}
                            stroke="#D97706"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                          />
                          <circle
                            cx={(cOff + e.mx) * 28}
                            cy={(rOff + e.my) * 28}
                            r="3.6"
                            fill="#B45309"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                        </g>
                      );
                    })}
                  {simMode === 'perimeter' &&
                    walkCount > 0 &&
                    walkCount <= stats.edges.length && (
                      <circle
                        cx={(activeShape.offset[1] + stats.edges[walkCount - 1].x2) * 28}
                        cy={(activeShape.offset[0] + stats.edges[walkCount - 1].y2) * 28}
                        r="4.2"
                        fill="#92400E"
                        className="pointer-events-none"
                      />
                    )}
                </svg>
              </div>

              {/* Live Calculation Readout Strip (Always large & clearly legible while playing) */}
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div
                  className={`flex items-center justify-between px-4 py-2 rounded-xl border transition-colors ${
                    simMode === 'area'
                      ? 'bg-emerald-50 border-emerald-400'
                      : 'bg-white/90 border-slate-200'
                  }`}
                >
                  <span className="text-base font-semibold text-emerald-900">
                    Shape ({activeShape.id}) Area
                  </span>
                  <span className="text-2xl font-bold text-emerald-700">
                    {simMode === 'area'
                      ? `${areaTick} sq cm`
                      : areaMeasured[activeShape.id]
                      ? `${stats.area} sq cm`
                      : '—'}
                  </span>
                </div>

                <div
                  className={`flex items-center justify-between px-4 py-2 rounded-xl border transition-colors ${
                    simMode === 'perimeter'
                      ? 'bg-amber-50 border-amber-400'
                      : 'bg-white/90 border-slate-200'
                  }`}
                >
                  <span className="text-base font-semibold text-amber-900">
                    Shape ({activeShape.id}) Perimeter
                  </span>
                  <span className="text-2xl font-bold text-amber-700">
                    {simMode === 'perimeter'
                      ? `${walkCount} cm`
                      : perimMeasured[activeShape.id]
                      ? `${stats.perimeter} cm`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 cols: Guided Steps 0-2 */}
            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-6">
              {qStep === 0 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    1. Tick all 5 shapes that have the same Area (<span className="tabular-nums">12</span> sq cm):
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SHAPES_ALPHA.map((s) => {
                      const picked = tickedIds.has(s.id);
                      const isShaking = shakeKey === `tick-${s.id}`;
                      return (
                        <button
                          key={`tick-${s.id}`}
                          type="button"
                          onClick={() => toggleTick(s.id)}
                          className={`min-h-[58px] px-3 rounded-xl border font-semibold text-lg cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            picked
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isShaking
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                              picked
                                ? 'bg-white text-emerald-700 border-white'
                                : 'border-slate-400 bg-white'
                            }`}
                          >
                            {picked && <Check size={14} strokeWidth={3} />}
                          </span>
                          <span>({s.id})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {qStep === 1 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    2. Among the <span className="tabular-nums">12</span>-square shapes, what is the smallest Perimeter?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[12, 14, 16].map((p) => {
                      const isRight = smallestPerimAns === p && p === 14;
                      const isWrong = smallestPerimAns === p && p !== 14;
                      const isShaking = shakeKey === `sp-${p}`;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setSmallestPerimAns(p);
                            if (p === 14) setWrongMsg('');
                            else
                              triggerVibrate(
                                `sp-${p}`,
                                'Click (c) or (d) and tap Perimeter — count the 14 side dots!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {p} cm
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {qStep === 2 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    3. Which <span className="tabular-nums">12</span>-square shape has the largest Perimeter?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['a', 'b', 'f'] as const).map((id) => {
                      const isRight = largestPerimAns === id && id === 'f';
                      const isWrong = largestPerimAns === id && id !== 'f';
                      const isShaking = shakeKey === `lp-${id}`;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setLargestPerimAns(id);
                            selectShape(id);
                            if (id === 'f') setWrongMsg('');
                            else
                              triggerVibrate(
                                `lp-${id}`,
                                'Click the long thin strip (f) and tap Perimeter — it stretches to 26 side dots!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-lg cursor-pointer transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          Shape ({id})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={qStep}
            total={4}
            completedFlags={stepFlags}
            onSelect={(i) => {
              setQStep(i);
              setWrongMsg('');
              setIsSimRunning(false);
              setIsCompareRunning(false);
            }}
          />
        </div>
      ) : (
        /* Step 3: Side-by-Side Comparison — Same Area (12), Different Perimeters (14, 16, 26) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            1. Tick the shapes with the same area. Find the perimeters of these shapes. What do you notice? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setWrongMsg('');
                    setCompareMode('area');
                    setCompareAreaTick(0);
                    setIsCompareRunning(true);
                  }}
                  className={`min-h-[42px] inline-flex items-center gap-2 px-5 py-1.5 rounded-full font-semibold text-[15px] cursor-pointer transition-colors border ${
                    compareMode === 'area'
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                  }`}
                >
                  <Grid size={16} />
                  <span>Count Areas</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWrongMsg('');
                    setCompareMode('perimeter');
                    setComparePerimTick(0);
                    setIsCompareRunning(true);
                  }}
                  className={`min-h-[42px] inline-flex items-center gap-2 px-5 py-1.5 rounded-full font-semibold text-[15px] cursor-pointer transition-colors border ${
                    compareMode === 'perimeter'
                      ? 'bg-amber-500 text-slate-950 border-amber-600'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                  }`}
                >
                  <Footprints size={16} />
                  <span>Trace Perimeters</span>
                </button>
            </div>

            <div className="grid grid-cols-3 gap-5 items-stretch">
              {COMPARE_CARDS.map((card) => {
                const st = computePolyStats(card.cells);
                return (
                  <div
                    key={card.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-between gap-2"
                  >
                    <div className="text-center">
                      <div className="text-lg font-bold text-slate-900">{card.title}</div>
                      <div className="text-sm font-medium text-slate-600">{card.subtitle}</div>
                    </div>

                    <svg
                      viewBox="0 0 228 84"
                      className="w-full h-auto"
                      aria-label={`${card.title} comparison card`}
                    >
                      {card.cells.map(([r, c], idx) => {
                        const sqNum = idx + 1;
                        const activeCount =
                          compareMode === 'area' && compareAreaTick >= sqNum;
                        return (
                          <g key={`cc-${idx}`}>
                            <rect
                              x={card.offsetX + c * 16}
                              y={card.offsetY + r * 16}
                              width="16"
                              height="16"
                              fill={activeCount ? card.activeFill : card.fill}
                              stroke={card.stroke}
                              strokeWidth="1.2"
                            />
                            {activeCount && (
                              <text
                                x={card.offsetX + c * 16 + 8}
                                y={card.offsetY + r * 16 + 11.8}
                                textAnchor="middle"
                                fontSize="10.5"
                                fontWeight="700"
                                fill="#FFFFFF"
                              >
                                {sqNum}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {compareMode === 'perimeter' &&
                        st.edges.slice(0, comparePerimTick).map((e, i) => (
                          <g key={`cedge-${i}`}>
                            <line
                              x1={card.offsetX + e.x1 * 16}
                              y1={card.offsetY + e.y1 * 16}
                              x2={card.offsetX + e.x2 * 16}
                              y2={card.offsetY + e.y2 * 16}
                              stroke="#D97706"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={card.offsetX + e.mx * 16}
                              cy={card.offsetY + e.my * 16}
                              r="2.6"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="0.9"
                            />
                          </g>
                        ))}
                    </svg>

                    <div className="w-full flex items-center justify-around pt-2 border-t border-slate-100 text-base font-semibold tabular-nums">
                      <span className="text-slate-800">
                        Area:{' '}
                        <strong className="text-lg text-emerald-700">
                          {compareMode === 'area' && isCompareRunning
                            ? `${Math.min(compareAreaTick, st.area)}`
                            : compareAreaDone || compareAns === 'diff'
                            ? `${st.area} sq cm`
                            : '?'}
                        </strong>
                      </span>
                      <span className="text-amber-700">
                        Perimeter:{' '}
                        <strong className="text-lg text-amber-800">
                          {compareMode === 'perimeter' && isCompareRunning
                            ? `${Math.min(comparePerimTick, st.perimeter)}`
                            : comparePerimDone || compareAns === 'diff'
                            ? `${st.perimeter} cm`
                            : '?'}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white/90 border border-slate-200 rounded-2xl px-6 py-3 flex items-center justify-between gap-6">
              <div className="text-lg font-bold text-slate-900">
                Shapes with the SAME area (<span className="tabular-nums">12</span> sq cm) can have:
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCompareAns('diff');
                    setCompareAreaDone(true);
                    setComparePerimDone(true);
                    setWrongMsg('');
                  }}
                  className={`min-h-[48px] px-5 rounded-xl border font-semibold text-[15px] cursor-pointer inline-flex items-center gap-2 transition-colors ${
                    compareAns === 'diff'
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-blue-300'
                  }`}
                >
                  <span>Different perimeters (14, 16, 26 cm)</span>
                  {compareAns === 'diff' && <CheckCircle2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareAns('same');
                    triggerVibrate(
                      'cmp-same',
                      'Tap Trace Perimeters — (c) has 14 cm, (a) has 16 cm, and (f) stretches to 26 cm!'
                    );
                  }}
                  className={`min-h-[48px] px-5 rounded-xl border font-semibold text-[15px] cursor-pointer transition-colors ${
                    shakeKey === 'cmp-same' ? 'animate-vibrate ' : ''
                  }${
                    compareAns === 'same'
                      ? 'bg-rose-100 border-rose-500 text-rose-900'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-blue-300'
                  }`}
                >
                  Always the exact same perimeter
                </button>
              </div>
            </div>
          </div>

          <StepDots
            current={qStep}
            total={4}
            completedFlags={stepFlags}
            onSelect={(i) => {
              setQStep(i);
              setWrongMsg('');
              setIsSimRunning(false);
              setIsCompareRunning(false);
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={wrongMsg ? 'sad' : allDone ? 'dance' : 'curious'}
        tone={wrongMsg ? 'error' : allDone ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Start Activity to explore Shapes (a)–(f).'
            : wrongMsg
            ? wrongMsg
            : qStep === 3
            ? allDone
              ? 'Same 12 sq cm area can stretch from 14 cm all the way to 26 cm!'
              : 'Tap Count Areas and Trace Perimeters to compare all three shapes.'
            : 'Click any shape on the grid, then tap Area or Perimeter.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : qStep < 3 ? 'Next Step' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
