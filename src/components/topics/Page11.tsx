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
  { id: 2, label: 'Q2 · (a) vs (b)' },
];

// Shape (a): 3×3 unit squares
const SHAPE_A_CELLS: Array<[number, number]> = [
  [0, 0], [0, 1], [0, 2],
  [1, 0], [1, 1], [1, 2],
  [2, 0], [2, 1], [2, 2],
];
const SHAPE_A_KEYS = SHAPE_A_CELLS.map(([r, c]) => `${r}-${c}`);

// Shape (b): Triangle (base 6 × height 3) split cleanly into 6 full squares + 6 half-squares
const TRI_FULL_COORDS: Array<[number, number]> = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 2], [1, 3],
];
const TRI_HALF_COORDS: Array<{ r: number; c: number; side: 'left' | 'right' }> = [
  { r: 0, c: 0, side: 'left' },
  { r: 1, c: 1, side: 'left' },
  { r: 2, c: 2, side: 'left' },
  { r: 0, c: 5, side: 'right' },
  { r: 1, c: 4, side: 'right' },
  { r: 2, c: 3, side: 'right' },
];

const ALL_B_FULL_KEYS = TRI_FULL_COORDS.map(([r, c]) => `f-${r}-${c}`);
const ALL_B_HALF_KEYS = TRI_HALF_COORDS.map(({ r, c }) => `h-${r}-${c}`);

type CompareOp = '<' | '=' | '>';

export const Page11: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [step, setStep] = useState<number>(0); // 0: Shape (a), 1: Shape (b), 2: Compare < = >

  // Step 0: Shape (a) clickable boxes + direct option answer
  const [countedA, setCountedA] = useState<string[]>([]);
  const [ansA, setAnsA] = useState<number | null>(null);

  // Step 1: Shape (b) clickable full & half boxes + direct option answer
  const [countedBFull, setCountedBFull] = useState<string[]>([]);
  const [countedBHalf, setCountedBHalf] = useState<string[]>([]);
  const [ansB, setAnsB] = useState<number | null>(null);

  // Step 2: Comparison < = >
  const [compareOp, setCompareOp] = useState<CompareOp | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const stepFlags = [ansA === 9, ansB === 9, compareOp === '='];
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
    if (allDone) markCompleted('page-11');
  }, [allDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setCountedA(SHAPE_A_KEYS);
      setAnsA(9);
      setCountedBFull(ALL_B_FULL_KEYS);
      setCountedBHalf(ALL_B_HALF_KEYS);
      setAnsB(9);
      setCompareOp('=');
      setStep(2);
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
    setStep(0);
    setCountedA([]);
    setAnsA(null);
    setCountedBFull([]);
    setCountedBHalf([]);
    setAnsB(null);
    setCompareOp(null);
    if (slide === 1) setVisitedSlides([1]);
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (step < 2) {
      setStep((s) => s + 1);
      setWrongMsg('');
    } else {
      markCompleted('page-11');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && step > 0) {
      setStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const countedBTotal = countedBFull.length + countedBHalf.length * 0.5;

  const partLabelForStep =
    slide === 1 ? 'Intro' : step === 0 ? 'Q2 (a)' : step === 1 ? 'Q2 (b)' : 'Q2 · Compare';

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={partLabelForStep}
        subtitle={
          slide === 1
            ? 'Square (a) vs Triangle (b)'
            : step === 0
            ? 'Step 1: Click inside Shape (a) to count its area'
            : step === 1
            ? 'Step 2: Click full & half boxes inside Shape (b) to count its area'
            : 'Step 3: Compare the area of Shape (a) and Shape (b)'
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
          step === 0
            ? 'Click each box inside blue Shape (a) to count 1, 2, 3... up to 9.'
            : step === 1
            ? 'Click the 6 full boxes and 6 half boxes inside Shape (b). Two halves make 1 full square!'
            : 'Count the numbers inside both shapes: Shape (a) has 9 and Shape (b) also has 6 full + 6 halves = 9.'
        }
        answerText="Area of Shape (a) = 9 sq units and Area of Shape (b) = 9 sq units (6 full + 6 halves). So Shape (a) = Shape (b) — they have the exact same area!"
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 210 130" className="w-52 h-auto" aria-hidden="true">
              <rect x="16" y="22" width="60" height="60" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2.5" />
              <text x="46" y="102" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1E3A8A">
                Shape (a)
              </text>
              <polygon points="94,38 194,38 144,88" fill="#FCD34D" stroke="#D97706" strokeWidth="2.5" />
              <text x="144" y="102" textAnchor="middle" fontSize="13" fontWeight="700" fill="#92400E">
                Shape (b)
              </text>
            </svg>
          }
          headline={
            <>
              Square (a) vs <span className="text-amber-600">Triangle (b)</span>
            </>
          }
          body="Let us find the area of blue Shape (a) first, then yellow Triangle (b), and then compare both shapes side by side!"
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            2. Is the area of shape (a) less than the area of shape (b) given below? Discuss.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 flex flex-col justify-center"
          >
            {/* STEP 0: BLUE SHAPE (a) ONLY + 1 BIG QUESTION & OPTIONS ON RIGHT */}
            {step === 0 && (
              <div className="grid grid-cols-12 gap-8 items-center">
                <div className="col-span-6 flex flex-col items-center justify-center gap-3">
                  <div className="text-lg font-bold text-blue-900">Shape (a)</div>
                  <svg
                    viewBox="-6 -6 252 252"
                    className="w-full max-w-[290px] h-auto select-none"
                    aria-label="Blue Shape a made of 3 by 3 clickable squares"
                  >
                    {SHAPE_A_CELLS.map(([r, c]) => {
                      const k = `${r}-${c}`;
                      const idx = countedA.indexOf(k);
                      const isLit = idx !== -1;
                      const cell = 80;
                      return (
                        <g
                          key={k}
                          onClick={() => {
                            setWrongMsg('');
                            setCountedA((prev) =>
                              prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]
                            );
                          }}
                          className="cursor-pointer"
                        >
                          <rect
                            x={c * cell}
                            y={r * cell}
                            width={cell}
                            height={cell}
                            fill={isLit ? '#2563EB' : '#60A5FA'}
                            stroke="#1D4ED8"
                            strokeWidth="2.5"
                          />
                          {isLit && (
                            <text
                              x={c * cell + cell / 2}
                              y={r * cell + cell / 2 + 9}
                              textAnchor="middle"
                              fontSize="26"
                              fontWeight="700"
                              fill="#FFFFFF"
                              className="pointer-events-none"
                            >
                              {idx + 1}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    {countedA.length === 0
                      ? 'Click inside the blue boxes to count'
                      : `Counted: ${countedA.length} sq units`}
                  </div>
                </div>

                {/* Right: 1 Big Question + 3 Option Buttons -> Next appears when right */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                    What is the area of Shape (a)?
                  </h2>

                  <div className="grid grid-cols-3 gap-3">
                    {[6, 9, 12].map((n) => {
                      const isRight = ansA === n && n === 9;
                      const isWrong = ansA === n && n !== 9;
                      const isShaking = shakeKey === `opt-a-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsA(n);
                            if (n === 9) {
                              setCountedA(SHAPE_A_KEYS);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `opt-a-${n}`,
                                'Click every box inside Shape (a) to count: 3 rows of 3 = 9!'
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
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-blue-50 hover:border-blue-400'
                          }`}
                        >
                          {n} sq units
                        </button>
                      );
                    })}
                  </div>

                  {ansA === 9 && (
                    <div className="inline-flex items-center gap-1.5 text-base font-semibold text-emerald-700 pt-1">
                      <CheckCircle2 size={18} />
                      <span>Correct! Area = 9 sq units</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 1: YELLOW TRIANGLE (b) ONLY + 1 BIG QUESTION & OPTIONS ON RIGHT */}
            {step === 1 && (
              <div className="grid grid-cols-12 gap-8 items-center">
                <div className="col-span-6 flex flex-col items-center justify-center gap-3">
                  <div className="text-lg font-bold text-amber-900">Shape (b)</div>
                  <svg
                    viewBox="-6 -6 396 204"
                    className="w-full max-w-[440px] h-auto select-none"
                    aria-label="Yellow Triangle b made of clickable full squares and half squares"
                  >
                    {/* 6 Full Squares inside Triangle (b) */}
                    {TRI_FULL_COORDS.map(([r, c]) => {
                      const key = `f-${r}-${c}`;
                      const idx = countedBFull.indexOf(key);
                      const isLit = idx !== -1;
                      const cell = 64;
                      return (
                        <g
                          key={key}
                          onClick={() => {
                            setWrongMsg('');
                            setCountedBFull((prev) =>
                              prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
                            );
                          }}
                          className="cursor-pointer"
                        >
                          <rect
                            x={c * cell}
                            y={r * cell}
                            width={cell}
                            height={cell}
                            fill={isLit ? '#D97706' : '#FDE68A'}
                            stroke="#B45309"
                            strokeWidth="2"
                          />
                          {isLit && (
                            <text
                              x={c * cell + cell / 2}
                              y={r * cell + cell / 2 + 8}
                              textAnchor="middle"
                              fontSize="22"
                              fontWeight="700"
                              fill="#FFFFFF"
                              className="pointer-events-none"
                            >
                              {idx + 1}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* 6 Half-Triangles inside Triangle (b) */}
                    {TRI_HALF_COORDS.map(({ r, c, side }) => {
                      const key = `h-${r}-${c}`;
                      const isLit = countedBHalf.includes(key);
                      const cell = 64;
                      const x = c * cell;
                      const y = r * cell;
                      const pts =
                        side === 'left'
                          ? `${x},${y} ${x + cell},${y} ${x + cell},${y + cell}`
                          : `${x},${y} ${x + cell},${y} ${x},${y + cell}`;
                      const tx = side === 'left' ? x + cell * 0.66 : x + cell * 0.34;
                      const ty = y + cell * 0.42;
                      return (
                        <g
                          key={key}
                          onClick={() => {
                            setWrongMsg('');
                            setCountedBHalf((prev) =>
                              prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
                            );
                          }}
                          className="cursor-pointer"
                        >
                          <polygon
                            points={pts}
                            fill={isLit ? '#EA580C' : '#FEF08A'}
                            stroke="#B45309"
                            strokeWidth="2"
                          />
                          {isLit && (
                            <text
                              x={tx}
                              y={ty}
                              textAnchor="middle"
                              fontSize="18"
                              fontWeight="700"
                              fill="#FFFFFF"
                              className="pointer-events-none"
                            >
                              ½
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Outer Triangle (b) crisp boundary */}
                    <polygon
                      points="0,0 384,0 192,192"
                      fill="none"
                      stroke="#92400E"
                      strokeWidth="3"
                      className="pointer-events-none"
                    />
                  </svg>

                  <div className="text-sm font-semibold text-slate-600 tabular-nums">
                    {countedBFull.length === 0 && countedBHalf.length === 0
                      ? 'Click the full and half boxes inside Shape (b) to count'
                      : `${countedBFull.length} full + ${countedBHalf.length} half = ${countedBTotal} sq units`}
                  </div>
                </div>

                {/* Right: 1 Big Question + 3 Option Buttons -> Next appears when right */}
                <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-slate-900 leading-snug">
                      What is the area of Shape (b)?
                    </h2>
                    <p className="text-base text-slate-600">
                      Two half-boxes (½ + ½) together make 1 full square.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[6, 9, 12].map((n) => {
                      const isRight = ansB === n && n === 9;
                      const isWrong = ansB === n && n !== 9;
                      const isShaking = shakeKey === `opt-b-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsB(n);
                            if (n === 9) {
                              setCountedBFull(ALL_B_FULL_KEYS);
                              setCountedBHalf(ALL_B_HALF_KEYS);
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `opt-b-${n}`,
                                'Click all full boxes (6) and half boxes (6 halves = 3 full): 6 + 3 = 9!'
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
                          {n} sq units
                        </button>
                      );
                    })}
                  </div>

                  {ansB === 9 && (
                    <div className="inline-flex items-center gap-1.5 text-base font-semibold text-emerald-700 pt-1">
                      <CheckCircle2 size={18} />
                      <span>Correct! Area = 9 sq units</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: BIG SIDE-BY-SIDE SHAPES WITH BOX NUMBERS INSIDE (NO GRID, NO AREA TEXT BELOW) + < = > IN MIDDLE */}
            {step === 2 && (
              <div className="flex flex-col items-center justify-center gap-5">
                <div className="w-full max-w-[1060px] flex items-center justify-between gap-6">
                  {/* Left: Big Blue Shape (a) with 1..9 inside boxes */}
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div className="text-xl font-bold text-blue-900">Shape (a)</div>
                    <svg
                      viewBox="-6 -6 228 228"
                      className="w-[228px] h-[228px] select-none"
                      aria-label="Shape a numbered 1 to 9 inside its boxes"
                    >
                      {SHAPE_A_CELLS.map(([r, c], idx) => {
                        const cell = 72;
                        return (
                          <g key={`s3a-${r}-${c}`}>
                            <rect
                              x={c * cell}
                              y={r * cell}
                              width={cell}
                              height={cell}
                              fill="#3B82F6"
                              stroke="#1E40AF"
                              strokeWidth="2.5"
                            />
                            <text
                              x={c * cell + cell / 2}
                              y={r * cell + cell / 2 + 8}
                              textAnchor="middle"
                              fontSize="24"
                              fontWeight="700"
                              fill="#FFFFFF"
                            >
                              {idx + 1}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Middle: Clean <, =, > Comparison Options -> Next Page when '=' picked */}
                  <div className="flex flex-col items-center justify-center gap-4 shrink-0">
                    <div
                      className={`w-20 h-20 rounded-2xl border-2 flex items-center justify-center text-4xl font-bold tabular-nums transition-colors ${
                        shakeKey === 'cmp-box' ? 'animate-vibrate ' : ''
                      }${
                        compareOp === '='
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                          : compareOp
                          ? 'bg-rose-50 border-rose-500 text-rose-700'
                          : 'bg-white border-slate-300 text-slate-500'
                      }`}
                    >
                      {compareOp ?? '?'}
                    </div>

                    <div className="flex items-center gap-3">
                      {(['<', '=', '>'] as const).map((op) => {
                        const isRight = compareOp === op && op === '=';
                        const isWrong = compareOp === op && op !== '=';
                        return (
                          <button
                            key={op}
                            type="button"
                            onClick={() => {
                              setCompareOp(op);
                              if (op === '=') {
                                setWrongMsg('');
                              } else {
                                triggerVibrate(
                                  'cmp-box',
                                  'Count the numbers inside both shapes: Shape (a) has 9 and Shape (b) has 6 full + 6 halves = 9!'
                                );
                              }
                            }}
                            aria-label={
                              op === '<'
                                ? 'Less than'
                                : op === '='
                                ? 'Equal to'
                                : 'Greater than'
                            }
                            className={`w-16 h-14 rounded-xl border-2 text-3xl font-bold cursor-pointer transition-colors ${
                              isRight
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : isWrong
                                ? 'bg-rose-100 border-rose-500 text-rose-900'
                                : 'bg-white text-slate-900 border-slate-300 hover:border-blue-500 hover:bg-slate-50'
                            }`}
                          >
                            {op}
                          </button>
                        );
                      })}
                    </div>

                  </div>

                  {/* Right: Big Yellow Triangle (b) with 1..6 & ½ inside boxes */}
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div className="text-xl font-bold text-amber-900">Shape (b)</div>
                    <svg
                      viewBox="-6 -6 444 228"
                      className="w-[444px] h-[228px] select-none"
                      aria-label="Shape b numbered 1 to 6 and halves inside its boxes"
                    >
                      {TRI_FULL_COORDS.map(([r, c], idx) => {
                        const cell = 72;
                        return (
                          <g key={`s3bf-${r}-${c}`}>
                            <rect
                              x={c * cell}
                              y={r * cell}
                              width={cell}
                              height={cell}
                              fill="#F59E0B"
                              stroke="#B45309"
                              strokeWidth="2"
                            />
                            <text
                              x={c * cell + cell / 2}
                              y={r * cell + cell / 2 + 8}
                              textAnchor="middle"
                              fontSize="24"
                              fontWeight="700"
                              fill="#FFFFFF"
                            >
                              {idx + 1}
                            </text>
                          </g>
                        );
                      })}
                      {TRI_HALF_COORDS.map(({ r, c, side }) => {
                        const cell = 72;
                        const x = c * cell;
                        const y = r * cell;
                        const pts =
                          side === 'left'
                            ? `${x},${y} ${x + cell},${y} ${x + cell},${y + cell}`
                            : `${x},${y} ${x + cell},${y} ${x},${y + cell}`;
                        const tx = side === 'left' ? x + cell * 0.66 : x + cell * 0.34;
                        const ty = y + cell * 0.42;
                        return (
                          <g key={`s3bh-${r}-${c}`}>
                            <polygon
                              points={pts}
                              fill="#FDE047"
                              stroke="#B45309"
                              strokeWidth="2"
                            />
                            <text
                              x={tx}
                              y={ty}
                              textAnchor="middle"
                              fontSize="19"
                              fontWeight="700"
                              fill="#78350F"
                            >
                              ½
                            </text>
                          </g>
                        );
                      })}
                      <polygon
                        points="0,0 432,0 216,216"
                        fill="none"
                        stroke="#92400E"
                        strokeWidth="3"
                      />
                    </svg>
                  </div>
                </div>

                {compareOp === '=' && (
                  <div className="inline-flex items-center gap-2 text-lg font-semibold text-emerald-700">
                    <CheckCircle2 size={20} />
                    <span>
                      No — Area of (a) is NOT less than (b)! Both shapes have equal area (9 sq units).
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <StepDots
            current={step}
            total={3}
            completedFlags={stepFlags}
            onSelect={(i) => {
              setStep(i);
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
            ? 'Start Activity to count Shape (a) and Shape (b) one by one.'
            : wrongMsg
            ? wrongMsg
            : allDone
            ? 'Awesome! Both Shape (a) and Shape (b) cover 9 square units — so Shape (a) = Shape (b).'
            : step === 0
            ? 'Click the blue boxes to count, then choose the area of Shape (a).'
            : step === 1
            ? 'Click the full and half boxes inside Shape (b), then choose its area.'
            : 'Choose <, =, or > in the middle to compare Shape (a) and Shape (b).'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : step < 2 ? 'Next Step' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
