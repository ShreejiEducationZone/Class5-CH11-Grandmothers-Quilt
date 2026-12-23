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
  { id: 2, label: 'Equal Perimeters (a)–(e)' },
];

type ShapeId = 'a' | 'b' | 'c' | 'd' | 'e';

interface PinkShape {
  id: ShapeId;
  label: string;
  /** Local grid coordinates [row, col] */
  cells: Array<[number, number]>;
  /** Placement offset [rowOffset, colOffset] on unified 17x7 grid */
  offset: [number, number];
  /** Label badge position [row, col] relative to unified grid */
  badgeAt: [number, number];
}

const PINK_SHAPES: PinkShape[] = [
  {
    id: 'a',
    label: 'Shape (a)',
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 2],
    ],
    offset: [1, 1],
    badgeAt: [0.6, 2.5],
  },
  {
    id: 'b',
    label: 'Shape (b)',
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1],
      [2, 0], [2, 1],
    ],
    offset: [1, 5],
    badgeAt: [0.6, 6.5],
  },
  {
    id: 'c',
    label: 'Shape (c)',
    cells: [
      [0, 1], [0, 2],
      [1, 1],
      [2, 0], [2, 1], [2, 2],
      [3, 1],
    ],
    offset: [1, 9],
    badgeAt: [0.6, 10.5],
  },
  {
    id: 'd',
    label: 'Shape (d)',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0], [4, 1], [4, 2],
    ],
    offset: [1, 13],
    badgeAt: [0.6, 14.2],
  },
  {
    id: 'e',
    label: 'Shape (e)',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
    ],
    offset: [5, 1],
    badgeAt: [4.65, 4.5],
  },
];

interface EdgeSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
}

/** Walks outer boundary edges in continuous clockwise order */
function traceContinuousPerimeter(cells: Array<[number, number]>) {
  const keySet = new Set(cells.map(([r, c]) => `${r},${c}`));
  const raw: EdgeSeg[] = [];
  for (const [r, c] of cells) {
    if (!keySet.has(`${r - 1},${c}`)) raw.push({ x1: c, y1: r, x2: c + 1, y2: r, mx: c + 0.5, my: r });
    if (!keySet.has(`${r},${c + 1}`)) raw.push({ x1: c + 1, y1: r, x2: c + 1, y2: r + 1, mx: c + 1, my: r + 0.5 });
    if (!keySet.has(`${r + 1},${c}`)) raw.push({ x1: c + 1, y1: r + 1, x2: c, y2: r + 1, mx: c + 0.5, my: r + 1 });
    if (!keySet.has(`${r},${c - 1}`)) raw.push({ x1: c, y1: r + 1, x2: c, y2: r, mx: c, my: r + 0.5 });
  }

  raw.sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1);
  const used = new Array(raw.length).fill(false);
  const ordered: EdgeSeg[] = [];

  if (raw.length > 0) {
    used[0] = true;
    ordered.push(raw[0]);
    while (ordered.length < raw.length) {
      const curr = ordered[ordered.length - 1];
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
          // Prefer sharpest right (clockwise) turn in SVG y-down coords: cross = dx*cdy - dy*cdx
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
      ordered.push(raw[bestIdx]);
    }
  }

  return { area: cells.length, perimeter: ordered.length, edges: ordered };
}

const COMPARE_SHAPES: Array<{
  id: string;
  title: string;
  cells: Array<[number, number]>;
  rows: number;
  cols: number;
  color: string;
  activeColor: string;
  stroke: string;
}> = [
  {
    id: 'strip',
    title: '1 × 5 Strip',
    cells: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]],
    rows: 3,
    cols: 5,
    color: '#DBEAFE',
    activeColor: '#2563EB',
    stroke: '#1D4ED8',
  },
  {
    id: 'shape-a',
    title: 'Shape (a)',
    cells: [
      [0, 1], [0, 2], [0, 3],
      [1, 1], [1, 2], [1, 3],
      [2, 3],
    ],
    rows: 3,
    cols: 5,
    color: '#FFE4E6',
    activeColor: '#E11D48',
    stroke: '#BE123C',
  },
  {
    id: 'square-3x3',
    title: '3 × 3 Square',
    cells: [
      [0, 1], [0, 2], [0, 3],
      [1, 1], [1, 2], [1, 3],
      [2, 1], [2, 2], [2, 3],
    ],
    rows: 3,
    cols: 5,
    color: '#D1FAE5',
    activeColor: '#059669',
    stroke: '#047857',
  },
];

export const Page9: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [qStep, setQStep] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<ShapeId>('a');

  // Interactive Area (1,2,3...) & Perimeter (outer border walk) simulations
  const [simMode, setSimMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [areaTick, setAreaTick] = useState<number>(0);
  const [walkCount, setWalkCount] = useState<number>(0);
  const [areaMeasured, setAreaMeasured] = useState<Record<string, boolean>>({});
  const [perimMeasured, setPerimMeasured] = useState<Record<string, boolean>>({});

  // Student self-tick answers
  const [ticked12, setTicked12] = useState<Set<ShapeId>>(new Set());
  const [ticked16, setTicked16] = useState<Set<ShapeId>>(new Set());
  const [areaNoticeAns, setAreaNoticeAns] = useState<'all-7' | 'diff' | null>(null);

  // Step 3: Side-by-side comparison (different areas, same perimeter = 12)
  const [compareMode, setCompareMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isCompareRunning, setIsCompareRunning] = useState<boolean>(false);
  const [compareAreaTick, setCompareAreaTick] = useState<number>(0);
  const [comparePerimTick, setComparePerimTick] = useState<number>(0);
  const [compareAreaDone, setCompareAreaDone] = useState<boolean>(false);
  const [comparePerimDone, setComparePerimDone] = useState<boolean>(false);
  const [compareAns, setCompareAns] = useState<'yes' | 'no' | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const step1Done = ticked12.size === 2 && ticked12.has('a') && ticked12.has('b');
  const step2Done =
    ticked16.size === 3 && ticked16.has('c') && ticked16.has('d') && ticked16.has('e');
  const step3Done = areaNoticeAns === 'all-7';
  const step4Done = compareAns === 'yes';

  const stepFlags = [step1Done, step2Done, step3Done, step4Done];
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
    if (allDone) markCompleted('page-9');
  }, [allDone, markCompleted]);

  const activeShape = PINK_SHAPES.find((s) => s.id === selectedId) || PINK_SHAPES[0];
  const stats = traceContinuousPerimeter(activeShape.cells);

  // Sequential Area / Perimeter animations for Steps 0-2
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

  // Side-by-side comparison animation for Step 3
  useEffect(() => {
    if (!isCompareRunning || compareMode === 'idle') return;
    if (compareMode === 'area') {
      if (compareAreaTick >= 9) {
        setIsCompareRunning(false);
        setCompareAreaDone(true);
        return;
      }
      const timer = window.setTimeout(() => setCompareAreaTick((t) => t + 1), 100);
      return () => window.clearTimeout(timer);
    }
    if (compareMode === 'perimeter') {
      if (comparePerimTick >= 12) {
        setIsCompareRunning(false);
        setComparePerimDone(true);
        return;
      }
      const timer = window.setTimeout(() => setComparePerimTick((t) => t + 1), 70);
      return () => window.clearTimeout(timer);
    }
  }, [isCompareRunning, compareMode, compareAreaTick, comparePerimTick]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setAreaMeasured({ a: true, b: true, c: true, d: true, e: true });
      setPerimMeasured({ a: true, b: true, c: true, d: true, e: true });
      setSimMode('perimeter');
      setIsSimRunning(false);
      setWalkCount(stats.edges.length);
      setTicked12(new Set(['a', 'b']));
      setTicked16(new Set(['c', 'd', 'e']));
      setAreaNoticeAns('all-7');
      setCompareAns('yes');
      setCompareMode('perimeter');
      setIsCompareRunning(false);
      setCompareAreaDone(true);
      setComparePerimDone(true);
      setComparePerimTick(12);
      setCompareAreaTick(9);
      setWrongMsg('');
    }
  }, [revealAnswers, slide, stats.edges.length]);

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
    setTicked12(new Set());
    setTicked16(new Set());
    setAreaNoticeAns(null);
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
      markCompleted('page-9');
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

  const toggleTick12 = (id: ShapeId) => {
    selectShape(id);
    if (id !== 'a' && id !== 'b') {
      triggerVibrate(
        `t12-${id}`,
        `Press Perimeter on Shape (${id}) — its outer boundary is 16 cm, not 12 cm!`
      );
      return;
    }
    setWrongMsg('');
    setTicked12((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTick16 = (id: ShapeId) => {
    selectShape(id);
    if (id === 'a' || id === 'b') {
      triggerVibrate(
        `t16-${id}`,
        `Press Perimeter on Shape (${id}) — its outer boundary is 12 cm, not 16 cm!`
      );
      return;
    }
    setWrongMsg('');
    setTicked16((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const showActiveAreaCount = simMode === 'area';
  const showActivePerimEdges = simMode === 'perimeter';

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Explore"
        partLabel={slide === 1 ? 'Intro' : `Q2 · Step ${qStep + 1}`}
        subtitle={
          slide === 1
            ? 'Equal Perimeters (a)–(e)'
            : qStep < 3
            ? 'Click any shape on the grid, then press Area or Perimeter'
            : 'Compare shapes with different areas but the same perimeter'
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
            ? 'Press "Area" to see 5, 7, and 9 inside squares, then press "Perimeter" to see all three share a 12 cm boundary!'
            : 'Click any shape (a)–(e) directly on the grid. Press "Area" to count inside squares (1, 2, 3...) and "Perimeter" to trace the outer border.'
        }
        answerText="Perimeter 12 cm: (a) & (b) · Perimeter 16 cm: (c), (d), (e) · All 5 shapes have Area = 7 cm² · Shapes with different areas (5, 7, 9 cm²) can still have the same Perimeter (12 cm)!"
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 180 150" className="w-48 h-auto" aria-hidden="true">
              <rect x="20" y="22" width="60" height="40" fill="#FDA4AF" stroke="#BE123C" strokeWidth="2.5" />
              <rect x="60" y="62" width="20" height="20" fill="#FDA4AF" stroke="#BE123C" strokeWidth="2.5" />
              <text x="50" y="98" textAnchor="middle" fontSize="13" fontWeight="700" fill="#9F1239">
                Shape (a)
              </text>
              <rect x="18" y="114" width="140" height="18" fill="#FDA4AF" stroke="#BE123C" strokeWidth="2" />
              <text x="88" y="146" textAnchor="middle" fontSize="13" fontWeight="700" fill="#9F1239">
                Shape (e)
              </text>
            </svg>
          }
          headline={
            <>
              Equal <span className="text-rose-600">Perimeters (a)–(e)</span>
            </>
          }
          body="Click any shape (a)–(e) on the grid, count its inside squares with Area, trace its outside border with Perimeter, and compare!"
        />
      ) : qStep < 3 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            2. Tick the shapes with the same perimeter. Find the areas of these shapes. What do you notice? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* Left 7 cols: Unified Clickable 1 cm² Grid + Area/Perimeter Controls */}
            <div className="col-span-7 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm tabular-nums">
                  <span className="font-bold text-slate-900">
                    Shape ({activeShape.id})
                  </span>
                  {(areaMeasured[activeShape.id] || (simMode === 'area' && areaTick > 0)) && (
                    <span className="font-semibold text-emerald-700">
                      · Area: {simMode === 'area' ? areaTick : stats.area}
                    </span>
                  )}
                  {(perimMeasured[activeShape.id] || (simMode === 'perimeter' && walkCount > 0)) && (
                    <span className="font-semibold text-amber-700">
                      · Perimeter: {simMode === 'perimeter' ? walkCount : stats.perimeter}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={startAreaAnim}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-xs cursor-pointer transition-colors border ${
                      simMode === 'area'
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                  >
                    <Grid size={14} />
                    <span>Area (1, 2, 3...)</span>
                  </button>

                  <button
                    type="button"
                    onClick={startPerimAnim}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-xs cursor-pointer transition-colors border ${
                      simMode === 'perimeter'
                        ? 'bg-amber-500 text-slate-950 border-amber-600'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    <Footprints size={14} />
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
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Unified 17 × 7 Grid with All 5 Shapes Clickable Directly */}
              <div className="bg-white border border-slate-200 rounded-2xl p-2">
                <svg
                  viewBox="0 0 544 224"
                  className="w-full max-h-[365px] mx-auto h-auto"
                  aria-label="Unified 1 cm square grid containing shapes a through e"
                >
                  {/* Base 1 cm² grid */}
                  {Array.from({ length: 7 }).map((_, r) =>
                    Array.from({ length: 17 }).map((__, c) => (
                      <rect
                        key={`bg-${r}-${c}`}
                        x={c * 32}
                        y={r * 32}
                        width="32"
                        height="32"
                        fill="#FFFFFF"
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                    ))
                  )}

                  {/* Render all 5 shapes directly on the grid */}
                  {PINK_SHAPES.map((shape) => {
                    const isSelected = shape.id === activeShape.id;
                    const [rOff, cOff] = shape.offset;
                    return (
                      <g
                        key={`shape-${shape.id}`}
                        onClick={() => selectShape(shape.id)}
                        className="cursor-pointer"
                      >
                        <text
                          x={shape.badgeAt[1] * 32}
                          y={shape.badgeAt[0] * 32}
                          textAnchor="middle"
                          fontSize="13"
                          fontWeight="700"
                          fill={isSelected ? '#9F1239' : '#64748B'}
                          className="pointer-events-none"
                        >
                          ({shape.id})
                        </text>

                        {shape.cells.map(([lr, lc], idx) => {
                          const gr = rOff + lr;
                          const gc = cOff + lc;
                          const sqNum = idx + 1;
                          const isAreaActive =
                            isSelected && showActiveAreaCount && areaTick >= sqNum;
                          return (
                            <g key={`c-${shape.id}-${idx}`}>
                              <rect
                                x={gc * 32}
                                y={gr * 32}
                                width="32"
                                height="32"
                                fill={
                                  isAreaActive
                                    ? '#E11D48'
                                    : isSelected
                                    ? '#FDA4AF'
                                    : '#FFE4E6'
                                }
                                stroke={isSelected ? '#9F1239' : '#FDA4AF'}
                                strokeWidth={isSelected ? '1.6' : '1.1'}
                              />
                              {isAreaActive && (
                                <text
                                  x={gc * 32 + 16}
                                  y={gr * 32 + 21}
                                  textAnchor="middle"
                                  fontSize="14"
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

                  {/* Outer Perimeter Line Walk + Per-Side Dots */}
                  {showActivePerimEdges &&
                    stats.edges.slice(0, walkCount).map((e, idx) => {
                      const [rOff, cOff] = activeShape.offset;
                      return (
                        <g key={`pedge-${idx}`} className="pointer-events-none">
                          <line
                            x1={(cOff + e.x1) * 32}
                            y1={(rOff + e.y1) * 32}
                            x2={(cOff + e.x2) * 32}
                            y2={(rOff + e.y2) * 32}
                            stroke="#D97706"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                          />
                          <circle
                            cx={(cOff + e.mx) * 32}
                            cy={(rOff + e.my) * 32}
                            r="3.8"
                            fill="#B45309"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                        </g>
                      );
                    })}
                  {showActivePerimEdges &&
                    walkCount > 0 &&
                    walkCount <= stats.edges.length && (
                      <circle
                        cx={(activeShape.offset[1] + stats.edges[walkCount - 1].x2) * 32}
                        cy={(activeShape.offset[0] + stats.edges[walkCount - 1].y2) * 32}
                        r="4.5"
                        fill="#92400E"
                        className="pointer-events-none"
                      />
                    )}
                </svg>
              </div>
            </div>

            {/* Right 5 cols: Interactive Self-Tick Questions */}
            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-6">
              {qStep === 0 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    1. Tick every shape that has Perimeter = <span className="tabular-nums">12</span> cm:
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PINK_SHAPES.map((s) => {
                      const picked = ticked12.has(s.id);
                      const isShaking = shakeKey === `t12-${s.id}`;
                      return (
                        <button
                          key={`t12-${s.id}`}
                          type="button"
                          onClick={() => toggleTick12(s.id)}
                          className={`min-h-[58px] px-3 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-center gap-2 transition-colors ${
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
                    2. Now tick all shapes that share Perimeter = <span className="tabular-nums">16</span> cm:
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PINK_SHAPES.map((s) => {
                      const picked = ticked16.has(s.id);
                      const isShaking = shakeKey === `t16-${s.id}`;
                      return (
                        <button
                          key={`t16-${s.id}`}
                          type="button"
                          onClick={() => toggleTick16(s.id)}
                          className={`min-h-[58px] px-3 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-center gap-2 transition-colors ${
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

              {qStep === 2 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    3. Press &ldquo;Area&rdquo; on shapes (a)–(e). What do you notice about their areas?
                  </div>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAreaNoticeAns('all-7');
                        setWrongMsg('');
                      }}
                      className={`w-full min-h-[60px] px-4 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-between gap-2 text-left transition-colors ${
                        areaNoticeAns === 'all-7'
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      <span>All 5 shapes have the exact same area (7 cm²)</span>
                      {areaNoticeAns === 'all-7' && <CheckCircle2 size={18} className="shrink-0" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAreaNoticeAns('diff');
                        triggerVibrate(
                          'area-diff',
                          'Press "Area" on each shape (a)–(e) — every single one counts 1 to 7 squares!'
                        );
                      }}
                      className={`w-full min-h-[60px] px-4 rounded-xl border font-semibold text-base cursor-pointer text-left transition-colors ${
                        shakeKey === 'area-diff' ? 'animate-vibrate ' : ''
                      }${
                        areaNoticeAns === 'diff'
                          ? 'bg-rose-100 border-rose-500 text-rose-900'
                          : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      <span>Shapes (c), (d), (e) have bigger areas than (a) &amp; (b)</span>
                    </button>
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
        /* Step 3: Side-by-Side Comparison — Different Areas Can Have the Same Perimeter! */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            2. Tick the shapes with the same perimeter. Find the areas of these shapes. What do you notice? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col justify-between gap-3"
          >
            {/* Animation Buttons */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setWrongMsg('');
                  setCompareMode('area');
                  setCompareAreaTick(0);
                  setIsCompareRunning(true);
                }}
                className={`min-h-[38px] inline-flex items-center gap-2 px-5 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                  compareMode === 'area'
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
              >
                <Grid size={15} />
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
                className={`min-h-[38px] inline-flex items-center gap-2 px-5 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                  compareMode === 'perimeter'
                    ? 'bg-amber-500 text-slate-950 border-amber-600'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                }`}
              >
                <Footprints size={15} />
                <span>Trace Perimeters</span>
              </button>
            </div>

            {/* 3 Side-by-Side Grid Cards */}
            <div className="grid grid-cols-3 gap-5 items-stretch">
              {COMPARE_SHAPES.map((item) => {
                const st = traceContinuousPerimeter(item.cells);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-between gap-2.5"
                  >
                    <div className="text-lg font-bold text-slate-900">{item.title}</div>

                    <svg
                      viewBox="0 0 180 112"
                      className="w-48 h-auto"
                      aria-label={`${item.title} on 1 cm grid`}
                    >
                      {Array.from({ length: item.rows }).map((_, r) =>
                        Array.from({ length: item.cols }).map((__, c) => (
                          <rect
                            key={`cbg-${r}-${c}`}
                            x={15 + c * 30}
                            y={11 + r * 30}
                            width="30"
                            height="30"
                            fill="#FFFFFF"
                            stroke="#E2E8F0"
                            strokeWidth="1"
                          />
                        ))
                      )}

                      {item.cells.map(([r, c], idx) => {
                        const sqNum = idx + 1;
                        const activeCount =
                          compareMode === 'area' && compareAreaTick >= sqNum;
                        return (
                          <g key={`ccell-${idx}`}>
                            <rect
                              x={15 + c * 30}
                              y={11 + r * 30}
                              width="30"
                              height="30"
                              fill={activeCount ? item.activeColor : item.color}
                              stroke={item.stroke}
                              strokeWidth="1.4"
                            />
                            {activeCount && (
                              <text
                                x={15 + c * 30 + 15}
                                y={11 + r * 30 + 20}
                                textAnchor="middle"
                                fontSize="13"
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
                              x1={15 + e.x1 * 30}
                              y1={11 + e.y1 * 30}
                              x2={15 + e.x2 * 30}
                              y2={11 + e.y2 * 30}
                              stroke="#D97706"
                              strokeWidth="3.8"
                              strokeLinecap="round"
                            />
                            <circle
                              cx={15 + e.mx * 30}
                              cy={11 + e.my * 30}
                              r="3.3"
                              fill="#B45309"
                              stroke="#FFFFFF"
                              strokeWidth="1.1"
                            />
                          </g>
                        ))}
                    </svg>

                    <div className="w-full flex items-center justify-around pt-1 border-t border-slate-100 text-sm font-semibold tabular-nums">
                      <span className="text-slate-800">
                        Area:{' '}
                        <span className="font-bold text-slate-900">
                          {compareMode === 'area' && isCompareRunning
                            ? `${Math.min(compareAreaTick, st.area)} cm²`
                            : compareAreaDone || compareAns === 'yes'
                            ? `${st.area} cm²`
                            : '?'}
                        </span>
                      </span>
                      <span className="text-amber-700">
                        Perimeter:{' '}
                        <span className="font-bold">
                          {compareMode === 'perimeter' && isCompareRunning
                            ? `${Math.min(comparePerimTick, st.perimeter)} cm`
                            : comparePerimDone || compareAns === 'yes'
                            ? `${st.perimeter} cm`
                            : '?'}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Conclusion Confirmation */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCompareAns('yes');
                  setCompareAreaDone(true);
                  setComparePerimDone(true);
                  setWrongMsg('');
                }}
                className={`min-h-[54px] px-4 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-between gap-2 text-left transition-colors ${
                  compareAns === 'yes'
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-white/90 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                }`}
              >
                <span>Yes! Shapes with different areas can share the same perimeter</span>
                {compareAns === 'yes' && <CheckCircle2 size={18} className="shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCompareAns('no');
                  triggerVibrate(
                    'cmp-no',
                    'Look above: 1 × 5 (5 cm²), Shape (a) (7 cm²), and 3 × 3 (9 cm²) ALL have Perimeter = 12 cm!'
                  );
                }}
                className={`min-h-[54px] px-4 rounded-xl border font-semibold text-base cursor-pointer text-left transition-colors ${
                  shakeKey === 'cmp-no' ? 'animate-vibrate ' : ''
                }${
                  compareAns === 'no'
                    ? 'bg-rose-100 border-rose-500 text-rose-900'
                    : 'bg-white/90 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                }`}
              >
                <span>No, shapes with the same perimeter must always have the same area</span>
              </button>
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
            ? 'Start Activity to click shapes (a)–(e) on the 1 cm² grid.'
            : wrongMsg
            ? wrongMsg
            : allDone
            ? 'Awesome! Same area can have different perimeters, AND different areas can share the same perimeter!'
            : qStep === 3
            ? 'Press Count Areas and Walk Perimeters to compare all three shapes side-by-side!'
            : 'Click any shape (a)–(e) on the grid, then press Area or Perimeter.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : qStep < 3 ? 'Next Step' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
