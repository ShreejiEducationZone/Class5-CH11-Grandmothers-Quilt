import React, { useState, useEffect, useCallback } from 'react';
import { Footprints, Grid, RotateCcw } from 'lucide-react';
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
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'Q1 (a)' },
];

const GRID_R = 9;
const GRID_C = 20;
const CELL = 44;

interface EdgeSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
}

interface ShapeComponent {
  id: string;
  cells: Array<[number, number]>;
  area: number;
  perimeter: number;
  edges: EdgeSeg[];
  centerR: number;
  centerC: number;
  minR: number;
  maxR: number;
  minC: number;
  maxC: number;
}

// Textbook given green shape (a): 9 × 2 at rows 1..2, cols 1..9
const GIVEN_COORDS: Array<[number, number]> = Array.from({ length: 2 }).flatMap((_, dr) =>
  Array.from({ length: 9 }).map((__, dc) => [1 + dr, 1 + dc] as [number, number])
);
const GIVEN_KEYS = new Set(GIVEN_COORDS.map(([r, c]) => `${r},${c}`));

const SHAPE_PALETTES = [
  { fill: '#93C5FD', activeFill: '#2563EB', stroke: '#1D4ED8', text: '#1E3A8A' },
  { fill: '#C4B5FD', activeFill: '#7C3AED', stroke: '#5B21B6', text: '#4C1D95' },
  { fill: '#FDBA74', activeFill: '#EA580C', stroke: '#C2410C', text: '#7C2D12' },
  { fill: '#5EEAD4', activeFill: '#0D9488', stroke: '#0F766E', text: '#134E4A' },
];

function traceEdgesFromCoords(arr: Array<[number, number]>): EdgeSeg[] {
  const keySet = new Set(arr.map(([r, c]) => `${r},${c}`));
  const raw: EdgeSeg[] = [];
  for (const [r, c] of arr) {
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
          const score = cross !== 0 ? (cross > 0 ? 3 : 1) : dot > 0 ? 2 : 0;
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
  return edges;
}

function buildComponent(id: string, coords: Array<[number, number]>): ShapeComponent {
  const sorted = [...coords].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const edges = traceEdgesFromCoords(sorted);
  const minR = Math.min(...sorted.map(([r]) => r));
  const maxR = Math.max(...sorted.map(([r]) => r));
  const minC = Math.min(...sorted.map(([, c]) => c));
  const maxC = Math.max(...sorted.map(([, c]) => c));
  const centerR = (minR + maxR + 1) / 2;
  const centerC = (minC + maxC + 1) / 2;
  return {
    id,
    cells: sorted,
    area: sorted.length,
    perimeter: edges.length,
    edges,
    centerR,
    centerC,
    minR,
    maxR,
    minC,
    maxC,
  };
}

function findConnectedComponents(cellKeys: Set<string>): ShapeComponent[] {
  const visited = new Set<string>();
  const sortedKeys = Array.from(cellKeys).sort((a, b) => {
    const [ar, ac] = a.split(',').map(Number);
    const [br, bc] = b.split(',').map(Number);
    return ar - br || ac - bc;
  });

  const groups: ShapeComponent[] = [];
  for (const start of sortedKeys) {
    if (visited.has(start)) continue;
    const queue = [start];
    visited.add(start);
    const coords: Array<[number, number]> = [];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const [r, c] = cur.split(',').map(Number);
      coords.push([r, c]);
      for (const [nr, nc] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ]) {
        const nk = `${nr},${nc}`;
        if (cellKeys.has(nk) && !visited.has(nk)) {
          visited.add(nk);
          queue.push(nk);
        }
      }
    }
    groups.push(buildComponent(`u-${groups.length + 1}`, coords));
  }
  return groups;
}

const GIVEN_COMPONENT = buildComponent('given', GIVEN_COORDS);

export const Page10: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // User-painted cells on the full 20×9 grid
  const [painted, setPainted] = useState<Set<string>>(new Set());
  const [dragMode, setDragMode] = useState<'paint' | 'erase' | null>(null);

  // Two clean check modes: Area (counts 1,2,3...) & Perimeter (traces border with per-side dots)
  const [simMode, setSimMode] = useState<'idle' | 'area' | 'perimeter'>('idle');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [areaTick, setAreaTick] = useState<number>(0);
  const [perimTick, setPerimTick] = useState<number>(0);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const userComponents = findConnectedComponents(painted);
  const allComponents = [GIVEN_COMPONENT, ...userComponents];
  const maxArea = Math.max(...allComponents.map((c) => c.area));
  const maxPerim = Math.max(...allComponents.map((c) => c.perimeter));

  const hasDrawn18 = userComponents.some((c) => c.area === 18);
  const isDone = hasDrawn18 && simMode !== 'idle';

  useEffect(() => {
    const handleUp = () => setDragMode(null);
    window.addEventListener('pointerup', handleUp);
    return () => window.removeEventListener('pointerup', handleUp);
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
    if (isDone) markCompleted('page-10');
  }, [isDone, markCompleted]);

  // Sequential Area / Perimeter animations across all shapes on the grid
  useEffect(() => {
    if (!isRunning || simMode === 'idle') return;
    if (simMode === 'area') {
      if (areaTick >= maxArea) {
        setIsRunning(false);
        return;
      }
      const timer = window.setTimeout(() => setAreaTick((t) => t + 1), 80);
      return () => window.clearTimeout(timer);
    }
    if (simMode === 'perimeter') {
      if (perimTick >= maxPerim) {
        setIsRunning(false);
        return;
      }
      const timer = window.setTimeout(() => setPerimTick((t) => t + 1), 55);
      return () => window.clearTimeout(timer);
    }
  }, [isRunning, simMode, areaTick, perimTick, maxArea, maxPerim]);

  // Show example 18 sq cm shapes on Reveal Answer
  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      const demo = new Set<string>();
      // 6×3 compact rectangle (P = 18 cm) at rows 4..6, cols 1..6
      for (let r = 4; r <= 6; r++) {
        for (let c = 1; c <= 6; c++) demo.add(`${r},${c}`);
      }
      // 9×2 or 3×6? Let's show 18×1 strip (P = 38 cm) on row 8, cols 1..18
      for (let c = 1; c <= 18; c++) demo.add(`8,${c}`);
      setPainted(demo);
      setSimMode('perimeter');
      setIsRunning(false);
      setAreaTick(18);
      setPerimTick(38);
    }
  }, [revealAnswers, slide]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setIsRunning(false);
  }, []);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setRevealAnswers(false);
    setPainted(new Set());
    setSimMode('idle');
    setIsRunning(false);
    setAreaTick(0);
    setPerimTick(0);
    if (slide === 1) setVisitedSlides([1]);
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else {
      markCompleted('page-10');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide > 1) goToSlide(1);
    else prevTopic();
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const applyCell = (r: number, c: number, mode: 'paint' | 'erase') => {
    const key = `${r},${c}`;
    if (GIVEN_KEYS.has(key)) return;
    setIsRunning(false);
    setSimMode('idle');
    setAreaTick(0);
    setPerimTick(0);
    setPainted((prev) => {
      const next = new Set(prev);
      if (mode === 'erase') next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCellDown = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (GIVEN_KEYS.has(key)) return;
    const mode = painted.has(key) ? 'erase' : 'paint';
    setDragMode(mode);
    applyCell(r, c, mode);
  };

  const handleCellEnter = (r: number, c: number) => {
    if (!dragMode) return;
    applyCell(r, c, dragMode);
  };

  const startAreaCheck = () => {
    setSimMode('area');
    setAreaTick(0);
    setIsRunning(true);
  };

  const startPerimCheck = () => {
    setSimMode('perimeter');
    setPerimTick(0);
    setIsRunning(true);
  };

  // Lookup maps for quick cell coloring and numbering
  const cellOrderMap = new Map<string, { num: number; compIdx: number }>();
  GIVEN_COMPONENT.cells.forEach(([r, c], idx) => {
    cellOrderMap.set(`${r},${c}`, { num: idx + 1, compIdx: -1 });
  });
  userComponents.forEach((comp, cIdx) => {
    comp.cells.forEach(([r, c], idx) => {
      cellOrderMap.set(`${r},${c}`, { num: idx + 1, compIdx: cIdx });
    });
  });

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={slide === 1 ? 'Intro' : 'Q1 (a)'}
        subtitle={
          slide === 1
            ? 'Draw Different Shapes with the Same Area'
            : 'Click or drag squares on the 1 cm grid, then check Area and Perimeter'
        }
        slides={SLIDES}
        currentSlide={slide}
        visitedSlides={visitedSlides}
        completedSlides={isDone ? [2] : []}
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
        clueText="First tap Area to see how many squares are inside green shape (a). Then click or drag that exact same number of squares on the white grid and tap Perimeter to compare!"
        answerText="Shape (a) has Area = 18 sq cm and Perimeter = 22 cm. Other 18 sq cm shapes have different perimeters: e.g. 6 × 3 gives 18 cm (smallest), while 18 × 1 gives 38 cm (largest)."
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="happy"
          visual={
            <svg viewBox="0 0 210 155" className="w-52 h-auto" aria-hidden="true">
              {Array.from({ length: 2 }).map((_, r) =>
                Array.from({ length: 9 }).map((__, c) => (
                  <rect
                    key={`i1-${r}-${c}`}
                    x={15 + c * 20}
                    y={18 + r * 20}
                    width="20"
                    height="20"
                    fill="#AED581"
                    stroke="#65A30D"
                    strokeWidth="1.5"
                  />
                ))
              )}
              <text x="105" y="76" textAnchor="middle" fontSize="13" fontWeight="700" fill="#365314">
                Given Shape (a)
              </text>
              {Array.from({ length: 3 }).map((_, r) =>
                Array.from({ length: 6 }).map((__, c) => (
                  <rect
                    key={`i2-${r}-${c}`}
                    x={45 + c * 20}
                    y={90 + r * 20}
                    width="20"
                    height="20"
                    fill="#93C5FD"
                    stroke="#1D4ED8"
                    strokeWidth="1.5"
                  />
                ))
              )}
            </svg>
          }
          headline={
            <>
              Draw Shapes with the <span className="text-emerald-700">Same Area</span>
            </>
          }
          body="Draw different shapes on the 1 cm grid with the same area as green shape (a), then check their Area and Perimeter!"
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            1. Draw different shapes having the same area as the given shape. Write the perimeter of each shape. What do you notice? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col gap-2"
          >
            {/* Clean toolbar: Live drawn counts + 2 Check Buttons (Area & Perimeter) + Clear */}
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-3 text-sm font-semibold tabular-nums text-slate-700">
                <span>1 cm Square Grid</span>
                {userComponents.length > 0 && (
                  <span className="text-slate-400" aria-hidden="true">·</span>
                )}
                {userComponents.map((comp, idx) => (
                  <span
                    key={comp.id}
                    className={comp.area === 18 ? 'text-emerald-700' : 'text-blue-700'}
                  >
                    Shape {idx + 1}: {comp.area} sq cm
                    {simMode === 'perimeter' && !isRunning ? ` (P = ${comp.perimeter} cm)` : ''}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={startAreaCheck}
                  className={`min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                    simMode === 'area'
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                  }`}
                >
                  <Grid size={15} />
                  <span>Area</span>
                </button>

                <button
                  type="button"
                  onClick={startPerimCheck}
                  className={`min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-semibold text-sm cursor-pointer transition-colors border ${
                    simMode === 'perimeter'
                      ? 'bg-amber-500 text-slate-950 border-amber-600'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50 hover:border-amber-300'
                  }`}
                >
                  <Footprints size={15} />
                  <span>Perimeter</span>
                </button>

                {(painted.size > 0 || simMode !== 'idle') && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-sm text-slate-600 hover:text-rose-700 bg-white border border-slate-200 hover:border-rose-300 cursor-pointer transition-colors"
                  >
                    <RotateCcw size={14} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Full-Page Interactive 1 cm Square Grid */}
            <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-2.5 flex items-center justify-center">
              <svg
                viewBox={`-4 -4 ${GRID_C * CELL + 8} ${GRID_R * CELL + 8}`}
                className="w-full h-full max-h-full select-none touch-none"
                aria-label="Full 1 cm square grid with green shape a and free drawing space"
              >
                {Array.from({ length: GRID_R }).map((_, r) =>
                  Array.from({ length: GRID_C }).map((__, c) => {
                    const key = `${r},${c}`;
                    const isGiven = GIVEN_KEYS.has(key);
                    const infoCell = cellOrderMap.get(key);
                    const isUser = !isGiven && painted.has(key);
                    const palette =
                      infoCell && infoCell.compIdx >= 0
                        ? SHAPE_PALETTES[infoCell.compIdx % SHAPE_PALETTES.length]
                        : null;
                    const showNum =
                      simMode === 'area' && infoCell && areaTick >= infoCell.num;

                    let cellFill = '#FFFFFF';
                    let cellStroke = '#BAE6FD';
                    let strokeW = 1;

                    if (isGiven) {
                      cellFill = showNum ? '#65A30D' : '#B4D975';
                      cellStroke = '#84CC16';
                      strokeW = 1.2;
                    } else if (isUser && palette) {
                      cellFill = showNum ? palette.activeFill : palette.fill;
                      cellStroke = palette.stroke;
                      strokeW = 1.3;
                    }

                    return (
                      <g
                        key={key}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handleCellDown(r, c);
                        }}
                        onPointerEnter={() => handleCellEnter(r, c)}
                        className={isGiven ? 'cursor-default' : 'cursor-pointer'}
                      >
                        <rect
                          x={c * CELL}
                          y={r * CELL}
                          width={CELL}
                          height={CELL}
                          fill={cellFill}
                          stroke={cellStroke}
                          strokeWidth={strokeW}
                        />
                        {showNum && infoCell && (
                          <text
                            x={c * CELL + CELL / 2}
                            y={r * CELL + CELL / 2 + 5}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fill="#FFFFFF"
                            className="pointer-events-none"
                          >
                            {infoCell.num}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}

                {/* Book labels: "1 cm" top-right and "(a)" left of green shape */}
                <text
                  x={(GRID_C - 0.5) * CELL}
                  y={25}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="600"
                  fill="#475569"
                  className="pointer-events-none"
                >
                  1 cm
                </text>
                <text
                  x={CELL / 2}
                  y={1 * CELL + 27}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="700"
                  fill="#1E293B"
                  className="pointer-events-none"
                >
                  (a)
                </text>

                {/* Perimeter traces + Per-Side Dots for (a) and every user shape */}
                {simMode === 'perimeter' &&
                  allComponents.map((comp) => (
                    <g key={`p-${comp.id}`} className="pointer-events-none">
                      {comp.edges.slice(0, perimTick).map((e, idx) => (
                        <g key={`pe-${comp.id}-${idx}`}>
                          <line
                            x1={e.x1 * CELL}
                            y1={e.y1 * CELL}
                            x2={e.x2 * CELL}
                            y2={e.y2 * CELL}
                            stroke="#D97706"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                          />
                          <circle
                            cx={e.mx * CELL}
                            cy={e.my * CELL}
                            r="3.8"
                            fill="#B45309"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                        </g>
                      ))}
                    </g>
                  ))}

                {/* Clean live Area or Perimeter readout badge when checking */}
                {simMode !== 'idle' &&
                  allComponents.map((comp, idx) => {
                    const isG = comp.id === 'given';
                    const liveVal =
                      simMode === 'area'
                        ? Math.min(areaTick, comp.area)
                        : Math.min(perimTick, comp.perimeter);
                    const badgeLabel =
                      simMode === 'area' ? `A = ${liveVal}` : `P = ${liveVal} cm`;
                    // Place badge cleanly above top row if space, else below bottom row, else centered
                    const rawY =
                      comp.minR >= 1
                        ? comp.minR * CELL - 8
                        : comp.maxR < GRID_R - 1
                        ? (comp.maxR + 1) * CELL + 18
                        : comp.centerR * CELL + 4;
                    const placeY = Math.max(20, Math.min(GRID_R * CELL - 10, rawY));
                    const placeX = Math.max(42, Math.min(GRID_C * CELL - 42, comp.centerC * CELL));
                    return (
                      <g
                        key={`badge-${comp.id}-${idx}`}
                        className="pointer-events-none"
                      >
                        <rect
                          x={placeX - 38}
                          y={placeY - 14}
                          width="76"
                          height="20"
                          rx="6"
                          fill="#FFFFFF"
                          fillOpacity="0.94"
                          stroke={
                            simMode === 'area'
                              ? isG || comp.area === 18
                                ? '#16A34A'
                                : '#2563EB'
                              : '#D97706'
                          }
                          strokeWidth="1.4"
                        />
                        <text
                          x={placeX}
                          y={placeY}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="700"
                          fill={
                            simMode === 'area'
                              ? isG || comp.area === 18
                                ? '#15803D'
                                : '#1D4ED8'
                              : '#B45309'
                          }
                        >
                          {badgeLabel}
                        </text>
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={isDone ? 'dance' : 'curious'}
        tone={isDone ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Start Activity to draw same-area shapes on the 1 cm grid.'
            : isDone
            ? 'Notice how shapes with the same 18 sq cm area can have different perimeters!'
            : userComponents.length === 0
            ? 'Click or drag squares on the grid to draw a shape, then tap Area or Perimeter.'
            : hasDrawn18
            ? 'Great 18 sq cm shape! Tap Area and Perimeter to compare it with (a).'
            : 'Keep clicking squares until your shape covers 18 squares like (a), then tap Area or Perimeter.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
