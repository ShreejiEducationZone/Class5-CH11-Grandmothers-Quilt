import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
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
  { id: 2, label: 'Rectangle' },
  { id: 3, label: 'Square' },
];

type EdgeId = 'top' | 'right' | 'bottom' | 'left';
const ALL_EDGES: EdgeId[] = ['top', 'right', 'bottom', 'left'];

export const Page12: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  const [rectStep, setRectStep] = useState<number>(0); // 0: Area (6×4), 1: Perimeter (6×4)
  const [sqStep, setSqStep] = useState<number>(0); // 0: Area (5×5), 1: Perimeter (5×5)

  // Interactive visual exploration (Book p.150-151)
  const [filledRectRows, setFilledRectRows] = useState<number>(1); // Row 1 + Col 1 shaded initially
  const [litRectEdges, setLitRectEdges] = useState<EdgeId[]>([]);
  const [filledSqRows, setFilledSqRows] = useState<number>(1); // Row 1 + Col 1 shaded initially
  const [litSqEdges, setLitSqEdges] = useState<EdgeId[]>([]);

  // Answers
  const [rectAreaAns, setRectAreaAns] = useState<number | null>(null);
  const [rectPerimAns, setRectPerimAns] = useState<number | null>(null);
  const [sqAreaAns, setSqAreaAns] = useState<number | null>(null);
  const [sqPerimAns, setSqPerimAns] = useState<number | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const rectFlags = [rectAreaAns === 24, rectPerimAns === 20];
  const sqFlags = [sqAreaAns === 25, sqPerimAns === 20];
  const rectDone = rectFlags.every(Boolean);
  const sqDone = sqFlags.every(Boolean);
  const allDone = rectDone && sqDone;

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
    if (allDone) markCompleted('page-12');
  }, [allDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setFilledRectRows(6);
      setLitRectEdges(ALL_EDGES);
      setRectAreaAns(24);
      setRectPerimAns(20);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setFilledSqRows(5);
      setLitSqEdges(ALL_EDGES);
      setSqAreaAns(25);
      setSqPerimAns(20);
      setWrongMsg('');
    }
  }, [revealAnswers, slide]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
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
    if (slide === 1) {
      setVisitedSlides([1]);
      setRectStep(0);
      setSqStep(0);
      setFilledRectRows(1);
      setLitRectEdges([]);
      setFilledSqRows(1);
      setLitSqEdges([]);
      setRectAreaAns(null);
      setRectPerimAns(null);
      setSqAreaAns(null);
      setSqPerimAns(null);
    } else if (slide === 2) {
      setRectStep(0);
      setFilledRectRows(1);
      setLitRectEdges([]);
      setRectAreaAns(null);
      setRectPerimAns(null);
    } else if (slide === 3) {
      setSqStep(0);
      setFilledSqRows(1);
      setLitSqEdges([]);
      setSqAreaAns(null);
      setSqPerimAns(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (slide === 2) {
      if (rectStep === 0) {
        setRectStep(1);
        setWrongMsg('');
      } else {
        goToSlide(3);
      }
    } else {
      if (sqStep === 0) {
        setSqStep(1);
        setWrongMsg('');
      } else {
        markCompleted('page-12');
        nextTopic();
      }
    }
  };

  const handlePrev = () => {
    if (slide === 2) {
      if (rectStep > 0) {
        setRectStep(0);
        setWrongMsg('');
      } else {
        goToSlide(1);
      }
    } else if (slide === 3) {
      if (sqStep > 0) {
        setSqStep(0);
        setWrongMsg('');
      } else {
        goToSlide(2);
      }
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const toggleRectEdge = (edge: EdgeId) => {
    setWrongMsg('');
    setLitRectEdges((prev) =>
      prev.includes(edge) ? prev.filter((e) => e !== edge) : [...prev, edge]
    );
  };

  const toggleSqEdge = (edge: EdgeId) => {
    setWrongMsg('');
    setLitSqEdges((prev) =>
      prev.includes(edge) ? prev.filter((e) => e !== edge) : [...prev, edge]
    );
  };

  const rectPerimSum = litRectEdges.reduce(
    (sum, e) => sum + (e === 'top' || e === 'bottom' ? 6 : 4),
    0
  );
  const sqPerimSum = litSqEdges.length * 5;

  const completedSlides: number[] = [];
  if (rectDone) completedSlides.push(2);
  if (sqDone) completedSlides.push(3);

  const partLabel =
    slide === 1
      ? 'Intro'
      : slide === 2
      ? rectStep === 0
        ? 'Rectangle · Area'
        : 'Rectangle · Perimeter'
      : sqStep === 0
      ? 'Square · Area'
      : 'Square · Perimeter';

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Chapter 11"
        partLabel={partLabel}
        subtitle={
          slide === 1
            ? 'Area & Perimeter of a Rectangle and a Square'
            : slide === 2
            ? rectStep === 0
              ? 'Find total patches without counting every single box'
              : 'Add opposite equal sides around the rectangle'
            : sqStep === 0
            ? 'All sides equal: find the area of a 5 cm square'
            : 'All 4 sides equal: find the perimeter of a 5 cm square'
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
            ? rectStep === 0
              ? 'Click the empty rows on the patchwork to fill 6 rows of 4 patches each: 6 × 4!'
              : 'Click each of the 4 edges on the rectangle: two 6 cm sides and two 4 cm sides.'
            : sqStep === 0
            ? 'Click the empty rows on the square to fill 5 rows of 5 patches each: 5 × 5!'
            : 'Click each of the 4 equal edges on the square: 5 + 5 + 5 + 5 = 4 × 5.'
        }
        answerText={
          slide === 2
            ? 'Area of Rectangle = Length × Breadth = 6 × 4 = 24 sq cm. Perimeter = 2 × 6 + 2 × 4 = 20 cm.'
            : 'Area of Square = Length × Length = 5 × 5 = 25 sq cm. Perimeter = 4 × Length = 4 × 5 = 20 cm.'
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="happy"
          visual={
            <svg viewBox="0 0 210 155" className="w-52 h-auto" aria-hidden="true">
              {/* Book p.150 L-border patchwork icon */}
              {Array.from({ length: 6 }).map((_, r) =>
                Array.from({ length: 4 }).map((__, c) => (
                  <rect
                    key={`in-${r}-${c}`}
                    x={16 + c * 18}
                    y={14 + r * 18}
                    width="18"
                    height="18"
                    fill={r === 0 || c === 0 ? '#FB7185' : '#FFFFFF'}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                ))
              )}
              <text x="52" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9F1239">
                6 × 4 Rectangle
              </text>

              {/* Book p.151 5x5 square icon */}
              <rect
                x="116"
                y="26"
                width="76"
                height="76"
                fill="#FB7185"
                stroke="#9F1239"
                strokeWidth="2"
              />
              <text x="154" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9F1239">
                5 × 5 Square
              </text>
            </svg>
          }
          headline={
            <>
              Count <span className="text-rose-600">Rows × Columns</span> Instead of One by One!
            </>
          }
          body="Grandmother arranges just one row and one column of patches. Let us discover the shortcut formulas for rectangles and squares!"
        />
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            {rectStep === 0
              ? "Preetha and Adrit's grandmother is making another square patchwork. She arranges the patches as shown below. Can you guess how many patches she will need? How did you find it?"
              : 'Similarly, we can also find the perimeter of the rectangular shape: Perimeter = Length + Length + Breadth + Breadth = 2 × Length + 2 × Breadth.'}
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col justify-center"
          >
            {rectStep === 0 ? (
              <div className="grid grid-cols-12 gap-8 items-center">
                {/* LEFT: Exact Book p.150 6 rows × 4 cols L-border patchwork */}
                <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
                  <svg
                    viewBox="0 0 320 282"
                    className="w-full max-w-[340px] h-auto select-none"
                    aria-label="Grandmother 6 rows by 4 columns patchwork grid"
                  >
                    {Array.from({ length: 6 }).map((_, r) => {
                      const isRowFilled = r < filledRectRows;
                      const cell = 36;
                      const ox = 72;
                      const oy = 24;
                      return (
                        <g
                          key={`r-${r}`}
                          onClick={() => {
                            setWrongMsg('');
                            setFilledRectRows((prev) =>
                              r + 1 === prev && prev > 1 ? prev - 1 : r + 1
                            );
                          }}
                          className="cursor-pointer"
                        >
                          {Array.from({ length: 4 }).map((__, c) => {
                            const isBookGuide = r === 0 || c === 0;
                            const isLit = isBookGuide || isRowFilled;
                            return (
                              <rect
                                key={`c-${r}-${c}`}
                                x={ox + c * cell}
                                y={oy + r * cell}
                                width={cell}
                                height={cell}
                                fill={
                                  isBookGuide
                                    ? '#F47280'
                                    : isRowFilled
                                    ? '#FDA4AF'
                                    : '#FFFFFF'
                                }
                                stroke={isLit ? '#E11D48' : '#94A3B8'}
                                strokeWidth={isLit ? 1.5 : 1.1}
                              />
                            );
                          })}
                          {isRowFilled && (
                            <text
                              x={ox + 4 * cell + 14}
                              y={oy + r * cell + 23}
                              fontSize="13"
                              fontWeight="700"
                              fill="#9F1239"
                              className="pointer-events-none"
                            >
                              Row {r + 1}: {(r + 1) * 4}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Exact Book p.150 labels: Length = 4 (bottom), Breadth = 6 (left) */}
                    <text
                      x={72 + 2 * 36}
                      y={24 + 6 * 36 + 22}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      Length = 4 cm
                    </text>
                    <text
                      x={36}
                      y={24 + 3 * 36 + 5}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      6 cm
                    </text>
                    <text
                      x={36}
                      y={24 + 3 * 36 + 22}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill="#64748B"
                    >
                      Breadth
                    </text>
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    Click the empty rows inside the rectangle ({filledRectRows} of 6 rows filled ={' '}
                    {filledRectRows * 4})
                  </div>
                </div>

                {/* RIGHT: 1 Big Question + Options + Formula Reveal */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                      How many patches are needed in all?
                    </h2>
                    <p className="text-base text-slate-600">
                      There are 6 rows of 4 patches each — no need to count one by one!
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[10, 20, 24].map((n) => {
                      const isRight = rectAreaAns === n && n === 24;
                      const isWrong = rectAreaAns === n && n !== 24;
                      const isShaking = shakeKey === `ra-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setRectAreaAns(n);
                            if (n === 24) {
                              setFilledRectRows(6);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `ra-${n}`,
                                'Look! 6 rows with 4 patches in each row: 6 × 4 = 24 patches!'
                              );
                            }
                          }}
                          className={`min-h-[64px] px-3 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-rose-50 hover:border-rose-400'
                          }`}
                        >
                          {n} patches
                        </button>
                      );
                    })}
                  </div>

                  {rectAreaAns === 24 && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Area of Rectangle = Length × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        6 cm × 4 cm = 24 square cm
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-8 items-center">
                {/* LEFT: Clean 6 cm × 4 cm Rectangle with 4 clickable border edges + per-side dots */}
                <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
                  <svg
                    viewBox="0 0 364 252"
                    className="w-full max-w-[390px] h-auto select-none"
                    aria-label="6 cm by 4 cm rectangle with clickable border edges"
                  >
                    {Array.from({ length: 4 }).map((_, r) =>
                      Array.from({ length: 6 }).map((__, c) => (
                        <rect
                          key={`pr-${r}-${c}`}
                          x={52 + c * 42}
                          y={40 + r * 42}
                          width="42"
                          height="42"
                          fill="#FB7185"
                          stroke="#FECDD3"
                          strokeWidth="1.2"
                        />
                      ))
                    )}

                    {/* Dimension labels */}
                    <text
                      x={52 + 3 * 42}
                      y={24}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litRectEdges.includes('top') ? '#B45309' : '#1E293B'}
                    >
                      6 cm
                    </text>
                    <text
                      x={52 + 3 * 42}
                      y={40 + 4 * 42 + 24}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litRectEdges.includes('bottom') ? '#B45309' : '#64748B'}
                    >
                      {litRectEdges.includes('bottom') ? '6 cm' : '? cm'}
                    </text>
                    <text
                      x={26}
                      y={40 + 2 * 42 + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litRectEdges.includes('left') ? '#B45309' : '#64748B'}
                    >
                      {litRectEdges.includes('left') ? '4 cm' : '? cm'}
                    </text>
                    <text
                      x={52 + 6 * 42 + 28}
                      y={40 + 2 * 42 + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litRectEdges.includes('right') ? '#B45309' : '#1E293B'}
                    >
                      4 cm
                    </text>

                    {/* Highlighted edges with per-side counting dots */}
                    {litRectEdges.includes('top') && (
                      <g className="pointer-events-none">
                        <line x1={52} y1={40} x2={52 + 6 * 42} y2={40} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 6 }).map((_, i) => (
                          <circle key={`td-${i}`} cx={52 + (i + 0.5) * 42} cy={40} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litRectEdges.includes('bottom') && (
                      <g className="pointer-events-none">
                        <line x1={52} y1={40 + 4 * 42} x2={52 + 6 * 42} y2={40 + 4 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 6 }).map((_, i) => (
                          <circle key={`bd-${i}`} cx={52 + (i + 0.5) * 42} cy={40 + 4 * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litRectEdges.includes('left') && (
                      <g className="pointer-events-none">
                        <line x1={52} y1={40} x2={52} y2={40 + 4 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 4 }).map((_, i) => (
                          <circle key={`ld-${i}`} cx={52} cy={40 + (i + 0.5) * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litRectEdges.includes('right') && (
                      <g className="pointer-events-none">
                        <line x1={52 + 6 * 42} y1={40} x2={52 + 6 * 42} y2={40 + 4 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 4 }).map((_, i) => (
                          <circle key={`rd-${i}`} cx={52 + 6 * 42} cy={40 + (i + 0.5) * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}

                    {/* Clickable invisible edge hit targets */}
                    <line x1={52} y1={40} x2={52 + 6 * 42} y2={40} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleRectEdge('top')} />
                    <line x1={52} y1={40 + 4 * 42} x2={52 + 6 * 42} y2={40 + 4 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleRectEdge('bottom')} />
                    <line x1={52} y1={40} x2={52} y2={40 + 4 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleRectEdge('left')} />
                    <line x1={52 + 6 * 42} y1={40} x2={52 + 6 * 42} y2={40 + 4 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleRectEdge('right')} />
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    {litRectEdges.length === 0
                      ? 'Click all 4 edges around the rectangle to trace its perimeter'
                      : `Traced ${litRectEdges.length} of 4 edges = ${rectPerimSum} cm`}
                  </div>
                </div>

                {/* RIGHT: 1 Big Question + Options + Formula Reveal */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                      What is the perimeter of this 6 cm × 4 cm rectangle?
                    </h2>
                    <p className="text-base text-slate-600">
                      Opposite sides are equal: two 6 cm sides and two 4 cm sides.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[10, 20, 24].map((n) => {
                      const isRight = rectPerimAns === n && n === 20;
                      const isWrong = rectPerimAns === n && n !== 20;
                      const isShaking = shakeKey === `rp-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setRectPerimAns(n);
                            if (n === 20) {
                              setLitRectEdges(ALL_EDGES);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `rp-${n}`,
                                'Add all 4 sides around the border: 6 + 4 + 6 + 4 = 20 cm!'
                              );
                            }
                          }}
                          className={`min-h-[64px] px-3 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-amber-50 hover:border-amber-400'
                          }`}
                        >
                          {n} cm
                        </button>
                      );
                    })}
                  </div>

                  {rectPerimAns === 20 && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Perimeter = 2 × Length + 2 × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        6 + 4 + 6 + 4 = 2 × 6 + 2 × 4 = 20 cm
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <StepDots
            current={rectStep}
            total={2}
            completedFlags={rectFlags}
            onSelect={(idx) => {
              setRectStep(idx);
              setWrongMsg('');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            {sqStep === 0
              ? 'What will happen if all the sides of a rectangle are equal, that is, the case of square? Let us think about a square whose sides are 5 units long.'
              : 'Perimeter of Square = Length + Length + Length + Length = 4 × Length. Click the 4 sides of this 5 cm square.'}
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col justify-center"
          >
            {sqStep === 0 ? (
              <div className="grid grid-cols-12 gap-8 items-center">
                {/* LEFT: 5×5 Square with Row 1 + Col 1 shaded, click rows to fill */}
                <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
                  <svg
                    viewBox="0 0 358 272"
                    className="w-full max-w-[370px] h-auto select-none"
                    aria-label="5 cm by 5 cm square array"
                  >
                    {Array.from({ length: 5 }).map((_, r) => {
                      const isRowFilled = r < filledSqRows;
                      const cell = 40;
                      const ox = 66;
                      const oy = 26;
                      return (
                        <g
                          key={`sq-r-${r}`}
                          onClick={() => {
                            setWrongMsg('');
                            setFilledSqRows((prev) =>
                              r + 1 === prev && prev > 1 ? prev - 1 : r + 1
                            );
                          }}
                          className="cursor-pointer"
                        >
                          {Array.from({ length: 5 }).map((__, c) => {
                            const isGuide = r === 0 || c === 0;
                            const isLit = isGuide || isRowFilled;
                            return (
                              <rect
                                key={`sq-c-${r}-${c}`}
                                x={ox + c * cell}
                                y={oy + r * cell}
                                width={cell}
                                height={cell}
                                fill={
                                  isGuide
                                    ? '#F47280'
                                    : isRowFilled
                                    ? '#FDA4AF'
                                    : '#FFFFFF'
                                }
                                stroke={isLit ? '#E11D48' : '#94A3B8'}
                                strokeWidth={isLit ? 1.5 : 1.1}
                              />
                            );
                          })}
                          {isRowFilled && (
                            <text
                              x={ox + 5 * cell + 14}
                              y={oy + r * cell + 25}
                              fontSize="13"
                              fontWeight="700"
                              fill="#9F1239"
                              className="pointer-events-none"
                            >
                              Row {r + 1}: {(r + 1) * 5}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    <text
                      x={66 + 2.5 * 40}
                      y={26 + 5 * 40 + 24}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      Length = 5 cm
                    </text>
                    <text
                      x={34}
                      y={26 + 2.5 * 40 + 5}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      5 cm
                    </text>
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    Click the empty rows inside the square ({filledSqRows} of 5 rows filled ={' '}
                    {filledSqRows * 5})
                  </div>
                </div>

                {/* RIGHT: 1 Big Question + Options + Formula Reveal */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                      What is the area of this 5 cm square?
                    </h2>
                    <p className="text-base text-slate-600">
                      Each row has 5 squares, and there are 5 equal rows.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[10, 20, 25].map((n) => {
                      const isRight = sqAreaAns === n && n === 25;
                      const isWrong = sqAreaAns === n && n !== 25;
                      const isShaking = shakeKey === `sa-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setSqAreaAns(n);
                            if (n === 25) {
                              setFilledSqRows(5);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `sa-${n}`,
                                '5 rows with 5 unit squares in each row: 5 × 5 = 25 sq cm!'
                              );
                            }
                          }}
                          className={`min-h-[64px] px-3 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-rose-50 hover:border-rose-400'
                          }`}
                        >
                          {n} sq cm
                        </button>
                      );
                    })}
                  </div>

                  {sqAreaAns === 25 && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Area of Square = Length × Length</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        5 cm × 5 cm = 25 square cm
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-8 items-center">
                {/* LEFT: Clean 5 cm Square with 4 clickable border edges + per-side dots */}
                <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
                  <svg
                    viewBox="0 0 340 280"
                    className="w-full max-w-[360px] h-auto select-none"
                    aria-label="5 cm square with 4 clickable equal edges"
                  >
                    {Array.from({ length: 5 }).map((_, r) =>
                      Array.from({ length: 5 }).map((__, c) => (
                        <rect
                          key={`ps-${r}-${c}`}
                          x={65 + c * 42}
                          y={35 + r * 42}
                          width="42"
                          height="42"
                          fill="#FB7185"
                          stroke="#FECDD3"
                          strokeWidth="1.2"
                        />
                      ))
                    )}

                    {/* Dimension labels */}
                    <text
                      x={65 + 2.5 * 42}
                      y={21}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litSqEdges.includes('top') ? '#B45309' : '#64748B'}
                    >
                      {litSqEdges.includes('top') ? '5 cm' : '? cm'}
                    </text>
                    <text
                      x={65 + 2.5 * 42}
                      y={35 + 5 * 42 + 23}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litSqEdges.includes('bottom') ? '#B45309' : '#64748B'}
                    >
                      {litSqEdges.includes('bottom') ? '5 cm' : '? cm'}
                    </text>
                    <text
                      x={36}
                      y={35 + 2.5 * 42 + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litSqEdges.includes('left') ? '#B45309' : '#64748B'}
                    >
                      {litSqEdges.includes('left') ? '5 cm' : '? cm'}
                    </text>
                    <text
                      x={65 + 5 * 42 + 28}
                      y={35 + 2.5 * 42 + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill={litSqEdges.includes('right') ? '#B45309' : '#1E293B'}
                    >
                      5 cm
                    </text>

                    {/* Highlighted edges with per-side counting dots */}
                    {litSqEdges.includes('top') && (
                      <g className="pointer-events-none">
                        <line x1={65} y1={35} x2={65 + 5 * 42} y2={35} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <circle key={`std-${i}`} cx={65 + (i + 0.5) * 42} cy={35} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litSqEdges.includes('bottom') && (
                      <g className="pointer-events-none">
                        <line x1={65} y1={35 + 5 * 42} x2={65 + 5 * 42} y2={35 + 5 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <circle key={`sbd-${i}`} cx={65 + (i + 0.5) * 42} cy={35 + 5 * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litSqEdges.includes('left') && (
                      <g className="pointer-events-none">
                        <line x1={65} y1={35} x2={65} y2={35 + 5 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <circle key={`sld-${i}`} cx={65} cy={35 + (i + 0.5) * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}
                    {litSqEdges.includes('right') && (
                      <g className="pointer-events-none">
                        <line x1={65 + 5 * 42} y1={35} x2={65 + 5 * 42} y2={35 + 5 * 42} stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
                        {Array.from({ length: 5 }).map((_, i) => (
                          <circle key={`srd-${i}`} cx={65 + 5 * 42} cy={35 + (i + 0.5) * 42} r="4" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.2" />
                        ))}
                      </g>
                    )}

                    {/* Clickable edge hit targets */}
                    <line x1={65} y1={35} x2={65 + 5 * 42} y2={35} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleSqEdge('top')} />
                    <line x1={65} y1={35 + 5 * 42} x2={65 + 5 * 42} y2={35 + 5 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleSqEdge('bottom')} />
                    <line x1={65} y1={35} x2={65} y2={35 + 5 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleSqEdge('left')} />
                    <line x1={65 + 5 * 42} y1={35} x2={65 + 5 * 42} y2={35 + 5 * 42} stroke="transparent" strokeWidth="22" className="cursor-pointer" onClick={() => toggleSqEdge('right')} />
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    {litSqEdges.length === 0
                      ? 'Click all 4 sides around the square to trace its perimeter'
                      : `Traced ${litSqEdges.length} of 4 sides = ${sqPerimSum} cm`}
                  </div>
                </div>

                {/* RIGHT: 1 Big Question + Options + Formula Reveal */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                      What is the perimeter of this 5 cm square?
                    </h2>
                    <p className="text-base text-slate-600">
                      All 4 sides are 5 cm long!
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[15, 20, 25].map((n) => {
                      const isRight = sqPerimAns === n && n === 20;
                      const isWrong = sqPerimAns === n && n !== 20;
                      const isShaking = shakeKey === `sp-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setSqPerimAns(n);
                            if (n === 20) {
                              setLitSqEdges(ALL_EDGES);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `sp-${n}`,
                                'Add all 4 equal sides of length 5 cm: 5 + 5 + 5 + 5 = 4 × 5 = 20 cm!'
                              );
                            }
                          }}
                          className={`min-h-[64px] px-3 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-amber-50 hover:border-amber-400'
                          }`}
                        >
                          {n} cm
                        </button>
                      );
                    })}
                  </div>

                  {sqPerimAns === 20 && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Perimeter of Square = 4 × Length</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        5 + 5 + 5 + 5 = 4 × 5 = 20 cm
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <StepDots
            current={sqStep}
            total={2}
            completedFlags={sqFlags}
            onSelect={(idx) => {
              setSqStep(idx);
              setWrongMsg('');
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
            ? 'Start Activity to learn Rectangle and Square Area & Perimeter formulas.'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? rectStep === 0
              ? rectAreaAns === 24
                ? '6 rows of 4 = 24 sq cm! Area of Rectangle = Length × Breadth.'
                : 'Click the empty rows on the patchwork to see 6 rows of 4 patches each!'
              : rectPerimAns === 20
              ? '2 × 6 + 2 × 4 = 20 cm! Opposite sides of a rectangle are equal.'
              : 'Click the 4 edges around the rectangle to add its sides.'
            : sqStep === 0
            ? sqAreaAns === 25
              ? '5 × 5 = 25 sq cm! Area of Square = Length × Length.'
              : 'Click the empty rows on the square to see 5 rows of 5 patches each!'
            : sqPerimAns === 20
            ? '4 × 5 = 20 cm! Perimeter of Square = 4 × Length.'
            : 'Click the 4 equal edges around the square to add its sides.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 2
            ? rectStep === 0
              ? 'Next Step'
              : 'Next Slide'
            : sqStep === 0
            ? 'Next Step'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
