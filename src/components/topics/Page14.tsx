import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, Grid3X3 } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Object3DShowcase, Object3DKind } from './Object3DShowcase';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  OpenIntroCanvas,
  QuestionHeader,
  SlideMeta,
  StepDots,
} from './QuiltSceneShared';

interface GridShapeSlide {
  slideId: number;
  kind: 'grid';
  part: 'a' | 'b' | 'c' | 'd' | 'e';
  label: string;
  l: number;
  b: number;
  areaChoices: number[];
  perimChoices: number[];
}

interface Object3DSlide {
  slideId: number;
  kind: 'object3d';
  objKey: Object3DKind;
  sno: number;
  name: string;
  l: number;
  b: number;
  gridCols: number;
  gridRows: number;
  gridNote: string;
  areaChoices: number[];
  perimChoices: number[];
}

type SlideSpec = GridShapeSlide | Object3DSlide;

const SHAPE_SLIDES: GridShapeSlide[] = [
  { slideId: 2, kind: 'grid', part: 'a', label: 'Shape (a)', l: 6, b: 6, areaChoices: [24, 36, 42], perimChoices: [20, 24, 36] },
  { slideId: 3, kind: 'grid', part: 'b', label: 'Shape (b)', l: 4, b: 7, areaChoices: [22, 28, 32], perimChoices: [20, 22, 28] },
  { slideId: 4, kind: 'grid', part: 'c', label: 'Shape (c)', l: 12, b: 4, areaChoices: [32, 48, 52], perimChoices: [28, 32, 48] },
  { slideId: 5, kind: 'grid', part: 'd', label: 'Shape (d)', l: 3, b: 3, areaChoices: [6, 9, 12], perimChoices: [9, 12, 16] },
  { slideId: 6, kind: 'grid', part: 'e', label: 'Shape (e)', l: 6, b: 5, areaChoices: [22, 30, 35], perimChoices: [22, 26, 30] },
];

const OBJECT_SLIDES: Object3DSlide[] = [
  {
    slideId: 7,
    kind: 'object3d',
    objKey: 'notebook',
    sno: 1,
    name: 'Cover of Notebook',
    l: 24,
    b: 18,
    gridCols: 24,
    gridRows: 18,
    gridNote: '24 × 18 (1 cm squares)',
    areaChoices: [84, 432, 460],
    perimChoices: [64, 84, 120],
  },
  {
    slideId: 8,
    kind: 'object3d',
    objKey: 'newspaper',
    sno: 2,
    name: 'Newspaper',
    l: 40,
    b: 30,
    gridCols: 40,
    gridRows: 30,
    gridNote: '40 × 30 (1 cm squares)',
    areaChoices: [140, 1200, 1400],
    perimChoices: [70, 140, 160],
  },
  {
    slideId: 9,
    kind: 'object3d',
    objKey: 'blackboard',
    sno: 3,
    name: 'Blackboard',
    l: 200,
    b: 100,
    gridCols: 20,
    gridRows: 10,
    gridNote: '20 × 10 (10 cm squares)',
    areaChoices: [600, 2000, 20000],
    perimChoices: [300, 600, 800],
  },
  {
    slideId: 10,
    kind: 'object3d',
    objKey: 'ludo',
    sno: 4,
    name: 'Ludo Board',
    l: 30,
    b: 30,
    gridCols: 30,
    gridRows: 30,
    gridNote: '30 × 30 (1 cm squares)',
    areaChoices: [120, 600, 900],
    perimChoices: [60, 120, 180],
  },
];

const ALL_CONTENT_SLIDES: SlideSpec[] = [...SHAPE_SLIDES, ...OBJECT_SLIDES];

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'Q2 (a)' },
  { id: 3, label: 'Q2 (b)' },
  { id: 4, label: 'Q2 (c)' },
  { id: 5, label: 'Q2 (d)' },
  { id: 6, label: 'Q2 (e)' },
  { id: 7, label: 'Q3 · Notebook' },
  { id: 8, label: 'Q3 · Newspaper' },
  { id: 9, label: 'Q3 · Blackboard' },
  { id: 10, label: 'Q3 · Ludo' },
];

type EdgeId = 'top' | 'right' | 'bottom' | 'left';
const ALL_EDGES: EdgeId[] = ['top', 'right', 'bottom', 'left'];

export const Page14: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [subStep, setSubStep] = useState<number>(0); // 0: Area, 1: Perimeter

  // Q2 Grid interactions per slide
  const [countedCells, setCountedCells] = useState<Record<number, string[]>>({});
  const [litEdges, setLitEdges] = useState<Record<number, EdgeId[]>>({});

  // Q3 3D Object grid toggle (default HIDDEN!)
  const [showObjGrid, setShowObjGrid] = useState<boolean>(false);

  // Answers tracked per slideId
  const [areaPicked, setAreaPicked] = useState<Record<number, number | null>>({});
  const [perimPicked, setPerimPicked] = useState<Record<number, number | null>>({});

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const activeSpec = ALL_CONTENT_SLIDES.find((s) => s.slideId === slide) || null;
  const trueArea = activeSpec ? activeSpec.l * activeSpec.b : 0;
  const truePerim = activeSpec ? 2 * (activeSpec.l + activeSpec.b) : 0;

  const isSlideAreaDone = (s: SlideSpec) => areaPicked[s.slideId] === s.l * s.b;
  const isSlidePerimDone = (s: SlideSpec) => perimPicked[s.slideId] === 2 * (s.l + s.b);

  const completedSlides = ALL_CONTENT_SLIDES.filter(
    (s) => isSlideAreaDone(s) && isSlidePerimDone(s)
  ).map((s) => s.slideId);
  const allDone = completedSlides.length === ALL_CONTENT_SLIDES.length;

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
    if (allDone) markCompleted('page-14');
  }, [allDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers || !activeSpec) return;
    setShowClue(false);
    setShowAnswer(true);
    setAreaPicked((prev) => ({ ...prev, [activeSpec.slideId]: activeSpec.l * activeSpec.b }));
    setPerimPicked((prev) => ({
      ...prev,
      [activeSpec.slideId]: 2 * (activeSpec.l + activeSpec.b),
    }));
    if (activeSpec.kind === 'grid') {
      setLitEdges((prev) => ({ ...prev, [activeSpec.slideId]: ALL_EDGES }));
    }
    setWrongMsg('');
  }, [revealAnswers, activeSpec]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setSubStep(0);
    setShowObjGrid(false);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
  }, []);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setShakeKey(null);
    setRevealAnswers(false);
    setSubStep(0);
    setShowObjGrid(false);
    if (slide === 1) {
      setVisitedSlides([1]);
      setCountedCells({});
      setLitEdges({});
      setAreaPicked({});
      setPerimPicked({});
    } else if (activeSpec) {
      const id = activeSpec.slideId;
      setCountedCells((prev) => ({ ...prev, [id]: [] }));
      setLitEdges((prev) => ({ ...prev, [id]: [] }));
      setAreaPicked((prev) => ({ ...prev, [id]: null }));
      setPerimPicked((prev) => ({ ...prev, [id]: null }));
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (subStep === 0) {
      setSubStep(1);
      setWrongMsg('');
    } else if (slide < 10) {
      goToSlide(slide + 1);
    } else {
      markCompleted('page-14');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide > 1 && subStep > 0) {
      setSubStep(0);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const toggleGridEdge = (slideId: number, edge: EdgeId) => {
    setWrongMsg('');
    setLitEdges((prev) => {
      const cur = prev[slideId] || [];
      const next = cur.includes(edge) ? cur.filter((e) => e !== edge) : [...cur, edge];
      return { ...prev, [slideId]: next };
    });
  };

  const partLabel =
    slide === 1
      ? 'Intro'
      : activeSpec?.kind === 'grid'
      ? `Q2 (${activeSpec.part})`
      : `Q3 (${activeSpec?.sno ?? 1})`;

  const subtitleText =
    slide === 1
      ? 'Shapes (a)–(e) & 3D Everyday Objects'
      : activeSpec?.kind === 'grid'
      ? subStep === 0
        ? `${activeSpec.label}: Find Area`
        : `${activeSpec.label}: Find Perimeter`
      : subStep === 0
      ? `${activeSpec?.name}: Find Area in 3D`
      : `${activeSpec?.name}: Find Perimeter in 3D`;

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={partLabel}
        subtitle={subtitleText}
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
          activeSpec?.kind === 'grid'
            ? subStep === 0
              ? `Count the 1 cm squares along top (${activeSpec.l}) and side (${activeSpec.b}), then multiply ${activeSpec.l} × ${activeSpec.b}.`
              : `Click the 4 edges around ${activeSpec.label} to add ${activeSpec.l} + ${activeSpec.b} + ${activeSpec.l} + ${activeSpec.b}.`
            : subStep === 0
            ? `Toggle Show Grid to see the unit squares across the ${activeSpec?.name}, or multiply ${activeSpec?.l} × ${activeSpec?.b}.`
            : `Look at the glowing orange border around the 3D ${activeSpec?.name}: 2 × ${activeSpec?.l} + 2 × ${activeSpec?.b}.`
        }
        answerText={
          activeSpec
            ? `${activeSpec.kind === 'grid' ? activeSpec.label : activeSpec.name}: Area = ${trueArea.toLocaleString()} sq cm, Perimeter = ${truePerim.toLocaleString()} cm.`
            : ''
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 180 136" className="w-48 h-auto" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, r) =>
                Array.from({ length: 6 }).map((__, c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={22 + c * 22}
                    y={18 + r * 22}
                    width="22"
                    height="22"
                    fill="#FB923C"
                    stroke="#9A3412"
                    strokeWidth="1.4"
                  />
                ))
              )}
              <text x="90" y="124" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9A3412">
                Shapes (a)–(e) &amp; 3D Objects
              </text>
            </svg>
          }
          headline={
            <>
              Grid Shapes &amp; <span className="text-orange-600">3D Everyday Objects</span>
            </>
          }
          body="Solve each shape (a)–(e) on its own 1 cm grid page, then explore 4 real objects in open 3D with toggleable surface grids!"
        />
      ) : activeSpec?.kind === 'grid' ? (
        /* SLIDES 2..6: ONE SHAPE PER PAGE (Q2 (a)–(e)) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            2. Find the area and perimeter of the following shapes — {activeSpec.label}:
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-7 items-center"
          >
            {/* LEFT: Clean 1 cm textbook grid around just this one shape */}
            {(() => {
              const gridCols = Math.max(activeSpec.l + 4, 10);
              const gridRows = Math.max(activeSpec.b + 2, 7);
              const cell = Math.min(34, Math.floor(380 / gridCols), Math.floor(250 / gridRows));
              const padX = 48;
              const padY = 34;
              const offC = Math.floor((gridCols - activeSpec.l) / 2);
              const offR = Math.floor((gridRows - activeSpec.b) / 2);
              const sx = padX + offC * cell;
              const sy = padY + offR * cell;
              const sw = activeSpec.l * cell;
              const sh = activeSpec.b * cell;
              const vw = padX + gridCols * cell + 28;
              const vh = padY + gridRows * cell + 24;
              const activeCounts = countedCells[activeSpec.slideId] || [];
              const activeEdges = litEdges[activeSpec.slideId] || [];
              const edgeSum = activeEdges.reduce(
                (acc, e) => acc + (e === 'top' || e === 'bottom' ? activeSpec.l : activeSpec.b),
                0
              );

              return (
                <div className="col-span-7 flex flex-col items-center justify-center gap-2.5">
                  <svg
                    viewBox={`0 0 ${vw} ${vh}`}
                    className="w-full max-w-[530px] max-h-[330px] h-auto select-none"
                    aria-label={`${activeSpec.label} on 1 cm grid`}
                  >
                    {/* Sky-blue 1 cm grid */}
                    {Array.from({ length: gridRows }).map((_, r) =>
                      Array.from({ length: gridCols }).map((__, c) => (
                        <rect
                          key={`bg-${r}-${c}`}
                          x={padX + c * cell}
                          y={padY + r * cell}
                          width={cell}
                          height={cell}
                          fill="#F8FAFC"
                          stroke="#BAE6FD"
                          strokeWidth="1"
                        />
                      ))
                    )}

                    {/* 1 cm label at top-right */}
                    <text
                      x={padX + (gridCols - 0.5) * cell}
                      y={padY - 10}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill="#475569"
                    >
                      1 cm
                    </text>

                    {/* Shape label (a)/(b)/(c)/(d)/(e) */}
                    <text
                      x={sx - 18}
                      y={sy + 18}
                      textAnchor="end"
                      fontSize="16"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      ({activeSpec.part})
                    </text>

                    {/* Interactive orange squares */}
                    {Array.from({ length: activeSpec.b }).map((_, r) =>
                      Array.from({ length: activeSpec.l }).map((__, c) => {
                        const k = `${r}-${c}`;
                        const idx = activeCounts.indexOf(k);
                        const isLit = idx !== -1;
                        return (
                          <g
                            key={k}
                            onClick={
                              subStep === 0
                                ? () => {
                                    setWrongMsg('');
                                    setCountedCells((prev) => {
                                      const cur = prev[activeSpec.slideId] || [];
                                      const next = cur.includes(k)
                                        ? cur.filter((x) => x !== k)
                                        : [...cur, k];
                                      return { ...prev, [activeSpec.slideId]: next };
                                    });
                                  }
                                : undefined
                            }
                            className={subStep === 0 ? 'cursor-pointer' : undefined}
                          >
                            <rect
                              x={sx + c * cell}
                              y={sy + r * cell}
                              width={cell}
                              height={cell}
                              fill={isLit && subStep === 0 ? '#EA580C' : '#FB923C'}
                              stroke="#FFEDD5"
                              strokeWidth="1.2"
                            />
                            {isLit && subStep === 0 && (
                              <text
                                x={sx + c * cell + cell / 2}
                                y={sy + r * cell + cell / 2 + 4}
                                textAnchor="middle"
                                fontSize={cell < 28 ? '10' : '12'}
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

                    {/* Outer border outline */}
                    <rect
                      x={sx}
                      y={sy}
                      width={sw}
                      height={sh}
                      fill="none"
                      stroke="#9A3412"
                      strokeWidth="1.8"
                      className="pointer-events-none"
                    />

                    {/* Side length labels */}
                    <text
                      x={sx + sw / 2}
                      y={sy - 10}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#7C2D12"
                    >
                      {activeSpec.l} cm
                    </text>
                    <text
                      x={sx - 10}
                      y={sy + sh / 2 + 5}
                      textAnchor="end"
                      fontSize="14"
                      fontWeight="700"
                      fill="#7C2D12"
                    >
                      {activeSpec.b} cm
                    </text>

                    {/* Step 1: Clickable Perimeter Edges + Per-side 1 cm Dots */}
                    {subStep === 1 && (
                      <g>
                        {activeEdges.includes('top') && (
                          <g className="pointer-events-none">
                            <line x1={sx} y1={sy} x2={sx + sw} y2={sy} stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
                            {Array.from({ length: activeSpec.l }).map((_, i) => (
                              <circle key={`td-${i}`} cx={sx + (i + 0.5) * cell} cy={sy} r="3.4" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1" />
                            ))}
                          </g>
                        )}
                        {activeEdges.includes('bottom') && (
                          <g className="pointer-events-none">
                            <line x1={sx} y1={sy + sh} x2={sx + sw} y2={sy + sh} stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
                            {Array.from({ length: activeSpec.l }).map((_, i) => (
                              <circle key={`bd-${i}`} cx={sx + (i + 0.5) * cell} cy={sy + sh} r="3.4" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1" />
                            ))}
                          </g>
                        )}
                        {activeEdges.includes('left') && (
                          <g className="pointer-events-none">
                            <line x1={sx} y1={sy} x2={sx} y2={sy + sh} stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
                            {Array.from({ length: activeSpec.b }).map((_, i) => (
                              <circle key={`ld-${i}`} cx={sx} cy={sy + (i + 0.5) * cell} r="3.4" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1" />
                            ))}
                          </g>
                        )}
                        {activeEdges.includes('right') && (
                          <g className="pointer-events-none">
                            <line x1={sx + sw} y1={sy} x2={sx + sw} y2={sy + sh} stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
                            {Array.from({ length: activeSpec.b }).map((_, i) => (
                              <circle key={`rd-${i}`} cx={sx + sw} cy={sy + (i + 0.5) * cell} r="3.4" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1" />
                            ))}
                          </g>
                        )}

                        <line x1={sx} y1={sy} x2={sx + sw} y2={sy} stroke="transparent" strokeWidth="20" className="cursor-pointer" onClick={() => toggleGridEdge(activeSpec.slideId, 'top')} />
                        <line x1={sx} y1={sy + sh} x2={sx + sw} y2={sy + sh} stroke="transparent" strokeWidth="20" className="cursor-pointer" onClick={() => toggleGridEdge(activeSpec.slideId, 'bottom')} />
                        <line x1={sx} y1={sy} x2={sx} y2={sy + sh} stroke="transparent" strokeWidth="20" className="cursor-pointer" onClick={() => toggleGridEdge(activeSpec.slideId, 'left')} />
                        <line x1={sx + sw} y1={sy} x2={sx + sw} y2={sy + sh} stroke="transparent" strokeWidth="20" className="cursor-pointer" onClick={() => toggleGridEdge(activeSpec.slideId, 'right')} />
                      </g>
                    )}
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    {subStep === 0
                      ? activeCounts.length === 0
                        ? `Click squares inside ${activeSpec.label} to count, or multiply ${activeSpec.l} × ${activeSpec.b}`
                        : `Counted: ${activeCounts.length} sq cm`
                      : activeEdges.length === 0
                      ? `Click all 4 edges around ${activeSpec.label} to trace its perimeter`
                      : `Traced ${activeEdges.length} of 4 edges = ${edgeSum} cm`}
                  </div>
                </div>
              );
            })()}

            {/* RIGHT: 1 Clean Question + Options */}
            <div className="col-span-5 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
              {subStep === 0 ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                      What is the area of {activeSpec.label}?
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Length = {activeSpec.l} cm, Breadth = {activeSpec.b} cm
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {activeSpec.areaChoices.map((n) => {
                      const chosen = areaPicked[activeSpec.slideId];
                      const isRight = chosen === n && n === trueArea;
                      const isWrong = chosen === n && n !== trueArea;
                      const isShaking = shakeKey === `ga-${activeSpec.slideId}-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAreaPicked((prev) => ({ ...prev, [activeSpec.slideId]: n }));
                            if (n === trueArea) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `ga-${activeSpec.slideId}-${n}`,
                                `Area = Length × Breadth = ${activeSpec.l} × ${activeSpec.b} = ${trueArea} sq cm!`
                              );
                            }
                          }}
                          className={`min-h-[64px] px-2 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-orange-50 hover:border-orange-400'
                          }`}
                        >
                          {n} sq cm
                        </button>
                      );
                    })}
                  </div>

                  {isSlideAreaDone(activeSpec) && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Area = Length × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {activeSpec.l} cm × {activeSpec.b} cm = {trueArea} sq cm
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                      What is the perimeter of {activeSpec.label}?
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Add all 4 sides around the boundary.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {activeSpec.perimChoices.map((n) => {
                      const chosen = perimPicked[activeSpec.slideId];
                      const isRight = chosen === n && n === truePerim;
                      const isWrong = chosen === n && n !== truePerim;
                      const isShaking = shakeKey === `gp-${activeSpec.slideId}-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setPerimPicked((prev) => ({ ...prev, [activeSpec.slideId]: n }));
                            if (n === truePerim) {
                              setLitEdges((prev) => ({ ...prev, [activeSpec.slideId]: ALL_EDGES }));
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `gp-${activeSpec.slideId}-${n}`,
                                `Add all 4 sides: ${activeSpec.l} + ${activeSpec.b} + ${activeSpec.l} + ${activeSpec.b} = ${truePerim} cm!`
                              );
                            }
                          }}
                          className={`min-h-[64px] px-2 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-rose-50 hover:border-rose-400'
                          }`}
                        >
                          {n} cm
                        </button>
                      );
                    })}
                  </div>

                  {isSlidePerimDone(activeSpec) && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Perimeter = 2 × Length + 2 × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {activeSpec.l} + {activeSpec.b} + {activeSpec.l} + {activeSpec.b} = {truePerim} cm
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={subStep}
            total={2}
            completedFlags={[isSlideAreaDone(activeSpec), isSlidePerimDone(activeSpec)]}
            onSelect={(i) => {
              setSubStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : activeSpec?.kind === 'object3d' ? (
        /* SLIDES 7..10: ONE REAL 3D OBJECT PER PAGE (NO BOX, NO WHITE BG, SHOW/HIDE GRID DEFAULT HIDDEN) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            3. Find the area and perimeter of the following objects ({activeSpec.sno}. {activeSpec.name}).
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-7 items-center"
          >
            {/* LEFT: Completely Open 3D Stage + Show/Hide Grid Toggle (default hidden) */}
            <div className="col-span-7 h-full min-h-0 flex flex-col justify-center gap-2">
              <div className="flex items-center justify-between px-1">
                <div className="text-base font-bold text-slate-900 tabular-nums">
                  {activeSpec.name} ({activeSpec.l} cm × {activeSpec.b} cm)
                </div>

                <button
                  type="button"
                  onClick={() => setShowObjGrid((g) => !g)}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                    showObjGrid
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <Grid3X3 size={13} />
                  <span>{showObjGrid ? 'Hide Grid' : 'Show Grid'}</span>
                </button>
              </div>

              <div className="flex-1 min-h-[290px] w-full">
                <Object3DShowcase
                  kind={activeSpec.objKey}
                  lengthCm={activeSpec.l}
                  breadthCm={activeSpec.b}
                  gridCols={activeSpec.gridCols}
                  gridRows={activeSpec.gridRows}
                  showGrid={showObjGrid}
                  showPerimeter={subStep === 1}
                />
              </div>

              <div className="text-center text-xs font-semibold text-slate-600 tabular-nums">
                {showObjGrid
                  ? `Grid ON: ${activeSpec.gridNote} — drag the 3D ${activeSpec.name.toLowerCase()} to inspect`
                  : `Drag to rotate the 3D ${activeSpec.name.toLowerCase()} · tap Show Grid to see its square grid`}
              </div>
            </div>

            {/* RIGHT: 1 Clean Question + Options */}
            <div className="col-span-5 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
              {subStep === 0 ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                      What is the area of this {activeSpec.name}?
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Length = {activeSpec.l} cm, Breadth = {activeSpec.b} cm
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {activeSpec.areaChoices.map((n) => {
                      const chosen = areaPicked[activeSpec.slideId];
                      const isRight = chosen === n && n === trueArea;
                      const isWrong = chosen === n && n !== trueArea;
                      const isShaking = shakeKey === `oa-${activeSpec.slideId}-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAreaPicked((prev) => ({ ...prev, [activeSpec.slideId]: n }));
                            if (n === trueArea) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `oa-${activeSpec.slideId}-${n}`,
                                `Multiply Length × Breadth: ${activeSpec.l} × ${activeSpec.b} = ${trueArea.toLocaleString()} sq cm!`
                              );
                            }
                          }}
                          className={`w-full min-h-[54px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-sky-50 hover:border-sky-400'
                          }`}
                        >
                          <span>{n.toLocaleString()} sq cm</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>

                  {isSlideAreaDone(activeSpec) && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Area = Length × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {activeSpec.l} cm × {activeSpec.b} cm = {trueArea.toLocaleString()} sq cm
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                      What is the perimeter of this {activeSpec.name}?
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Add the glowing orange edges all around: 2 × {activeSpec.l} + 2 × {activeSpec.b}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {activeSpec.perimChoices.map((n) => {
                      const chosen = perimPicked[activeSpec.slideId];
                      const isRight = chosen === n && n === truePerim;
                      const isWrong = chosen === n && n !== truePerim;
                      const isShaking = shakeKey === `op-${activeSpec.slideId}-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setPerimPicked((prev) => ({ ...prev, [activeSpec.slideId]: n }));
                            if (n === truePerim) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `op-${activeSpec.slideId}-${n}`,
                                `Add all 4 edges: ${activeSpec.l} + ${activeSpec.b} + ${activeSpec.l} + ${activeSpec.b} = ${truePerim} cm!`
                              );
                            }
                          }}
                          className={`w-full min-h-[54px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-orange-50 hover:border-orange-400'
                          }`}
                        >
                          <span>{n.toLocaleString()} cm</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>

                  {isSlidePerimDone(activeSpec) && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Perimeter = 2 × Length + 2 × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {activeSpec.l} + {activeSpec.b} + {activeSpec.l} + {activeSpec.b} = {truePerim} cm
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={subStep}
            total={2}
            completedFlags={[isSlideAreaDone(activeSpec), isSlidePerimDone(activeSpec)]}
            onSelect={(i) => {
              setSubStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : null}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : activeSpec && isSlideAreaDone(activeSpec) && isSlidePerimDone(activeSpec)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : activeSpec && isSlideAreaDone(activeSpec) && isSlidePerimDone(activeSpec)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'Start Activity to solve Shapes (a)–(e) and explore 4 real objects in 3D.'
            : wrongMsg
            ? wrongMsg
            : activeSpec && isSlideAreaDone(activeSpec) && isSlidePerimDone(activeSpec)
            ? `${activeSpec.kind === 'grid' ? activeSpec.label : activeSpec.name} solved! Area = ${trueArea.toLocaleString()} sq cm, Perimeter = ${truePerim.toLocaleString()} cm.`
            : activeSpec?.kind === 'grid'
            ? subStep === 0
              ? `Click squares inside ${activeSpec.label} to count, then choose its Area.`
              : `Click the 4 edges around ${activeSpec.label} to trace with dots, then choose its Perimeter.`
            : subStep === 0
            ? `Drag the 3D ${activeSpec?.name.toLowerCase()} or tap Show Grid, then choose its Area.`
            : `Check the orange border all around the 3D ${activeSpec?.name.toLowerCase()}, then choose its Perimeter.`
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : subStep === 0
            ? 'Next Step'
            : slide < 10
            ? 'Next Slide'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
