import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Mascot3D } from '../mascot/Mascot3D';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  SlideMeta,
  StepDots,
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'What is Area?' },
  { id: 3, label: 'Rug Patches' },
  { id: 4, label: 'Tables 1–4' },
  { id: 5, label: 'Desk Objects' },
];

const AREA_TILE_COLORS = [
  '#60A5FA',
  '#34D399',
  '#FBBF24',
  '#F472B6',
  '#A78BFA',
  '#38BDF8',
];

export const Page3: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2: "What is Area?" Concept Warmup (0..3)
  // 0: Filled 3x2 box + definition ("total space inside a shape")
  // 1: Ask "How many small squares fill the inside?"
  // 2: Count 1..6 inside squares + "3 across × 2 rows"
  // 3: Reveal "Area = 6 square units"
  const [areaStep, setAreaStep] = useState<number>(0);

  // Slide 3: Rug (16 x 8 = 128)
  const [rugRowsLit, setRugRowsLit] = useState<number>(1);
  const [ansRug, setAnsRug] = useState<number | null>(null);

  // Slide 4: Tables 1-4 (0..3)
  const [tableStep, setTableStep] = useState<number>(0);
  const [ansT1, setAnsT1] = useState<number | null>(null);
  const [ansT2Gap, setAnsT2Gap] = useState<'yes-gaps' | 'no-gaps' | null>(null);
  const [ansT3, setAnsT3] = useState<number | null>(null);
  const [ansT4, setAnsT4] = useState<number | null>(null);

  // Slide 5: Objects
  const [testedObj, setTestedObj] = useState<'notebook' | 'lunchbox' | 'pencilbox' | 'textbook'>('notebook');
  const [objVerdict, setObjVerdict] = useState<string | null>(null);

  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const conceptDone = areaStep === 3;
  const rugDone = ansRug === 128;
  const tableStepDone = [
    ansT1 === 16,
    ansT2Gap === 'yes-gaps',
    ansT3 === 18,
    ansT4 === 12,
  ];
  const tablesDone = tableStepDone.every(Boolean);
  const objectsDone = objVerdict === 'flat';

  const completedSlides = [
    ...(conceptDone ? [2] : []),
    ...(rugDone ? [3] : []),
    ...(tablesDone ? [4] : []),
    ...(objectsDone ? [5] : []),
  ];

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (rugDone && tablesDone && objectsDone) markCompleted('page-3');
  }, [rugDone, tablesDone, objectsDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setAreaStep(3);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setRugRowsLit(8);
      setAnsRug(128);
      setWrongMsg('');
    } else if (slide === 4) {
      setShowClue(false);
      setShowAnswer(true);
      setAnsT1(16);
      setAnsT2Gap('yes-gaps');
      setAnsT3(18);
      setAnsT4(12);
      setWrongMsg('');
    } else if (slide === 5) {
      setShowClue(false);
      setShowAnswer(true);
      setObjVerdict('flat');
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
    setRevealAnswers(false);
    if (slide === 1) {
      setAreaStep(0);
      setRugRowsLit(1);
      setAnsRug(null);
      setTableStep(0);
      setAnsT1(null);
      setAnsT2Gap(null);
      setAnsT3(null);
      setAnsT4(null);
      setTestedObj('notebook');
      setObjVerdict(null);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setAreaStep(0);
    } else if (slide === 3) {
      setRugRowsLit(1);
      setAnsRug(null);
    } else if (slide === 4) {
      setTableStep(0);
      setAnsT1(null);
      setAnsT2Gap(null);
      setAnsT3(null);
      setAnsT4(null);
    } else if (slide === 5) {
      setTestedObj('notebook');
      setObjVerdict(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (slide === 2) {
      if (areaStep < 3) setAreaStep((s) => s + 1);
      else goToSlide(3);
    } else if (slide === 3) {
      goToSlide(4);
    } else if (slide === 4) {
      if (tableStep < 3) {
        setTableStep((s) => s + 1);
        setWrongMsg('');
      } else {
        goToSlide(5);
      }
    } else {
      markCompleted('page-3');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && areaStep > 0) {
      setAreaStep((s) => s - 1);
    } else if (slide === 4 && tableStep > 0) {
      setTableStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const tableTitles = [
    'Table 1 · Triangles',
    'Table 2 · Circles',
    'Table 3 · Squares',
    'Table 4 · Rectangles',
  ];

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel={
          slide <= 3
            ? 'Chapter 11'
            : 'Let Us Do'
        }
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `Area · Step ${areaStep + 1}`
            : slide === 3
            ? 'Patchwork Rug'
            : slide === 4
            ? `Table ${tableStep + 1}`
            : '(a)–(d)'
        }
        subtitle={
          slide === 1
            ? 'Area'
            : slide === 2
            ? 'What is Area?'
            : slide === 3
            ? "Grandmother's Patchwork Rug"
            : slide === 4
            ? 'Covering Tables Without Gaps'
            : 'Desk Tiling Objects'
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
            ? 'Count all the coloured unit squares inside the rectangle: 3 + 3 = 6.'
            : slide === 3
            ? 'Count the patches in 1 row (16) and multiply by 8 rows.'
            : slide === 4
            ? 'Check if any dark brown table space peeks between the shapes.'
            : 'Objects with straight flat sides and sharp corners leave zero gaps.'
        }
        answerText={
          slide === 2
            ? '3 + 3 = 6 square units.'
            : slide === 3
            ? '16 × 8 = 128 square patches!'
            : slide === 4
            ? 'Table 1: 16 · Table 2: Circles leave gaps · Table 3: 18 · Table 4: 12.'
            : 'Notebooks and Maths textbooks cover the table completely without gaps!'
        }
      />

      {slide === 1 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center gap-12 px-10">
          <div className="shrink-0">
            <Mascot3D mood="wave" width={196} height={210} />
          </div>
          <div className="max-w-3xl text-left space-y-5">
            <h1 className="text-[66px] font-bold text-slate-900 tracking-tight leading-none">
              What is <span className="text-blue-600">Area</span>?
            </h1>
            <p className="text-[24px] text-slate-700 leading-relaxed font-medium">
              Learn what Area means first, then count rug patches and cover tables without gaps.
            </p>
          </div>
        </div>
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <div
            data-no-tap="true"
            onClick={() => {
              if (areaStep < 3) setAreaStep((s) => s + 1);
            }}
            className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center cursor-pointer"
          >
            {/* Left Open Canvas: Animated 3x2 Unit Squares Box */}
            <div className="col-span-6 flex items-center justify-center">
              <svg
                viewBox="0 0 340 220"
                className="w-full max-w-[460px] max-h-[340px] h-auto"
                aria-label="3 by 2 rectangle filled with 6 unit squares"
              >
                {/* 6 colourful unit squares inside */}
                {[0, 1].map((r) =>
                  [0, 1, 2].map((c) => {
                    const num = r * 3 + c + 1;
                    const color = AREA_TILE_COLORS[num - 1];
                    return (
                      <g key={`${r}-${c}`}>
                        <rect
                          x={40 + c * 80}
                          y={40 + r * 80}
                          width="80"
                          height="80"
                          fill={areaStep === 0 ? '#93C5FD' : color}
                          fillOpacity={areaStep === 0 ? '0.85' : '0.82'}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                        {areaStep === 1 && (
                          <text
                            x={80 + c * 80}
                            y={89 + r * 80}
                            textAnchor="middle"
                            fontSize="26"
                            fontWeight="700"
                            fill="#1E293B"
                          >
                            ?
                          </text>
                        )}
                        {areaStep >= 2 && (
                          <text
                            x={80 + c * 80}
                            y={89 + r * 80}
                            textAnchor="middle"
                            fontSize="28"
                            fontWeight="700"
                            fill="#0F172A"
                          >
                            {num}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}

                {/* Crisp Outer Frame */}
                <rect
                  x="40"
                  y="40"
                  width="240"
                  height="160"
                  rx="4"
                  fill="none"
                  stroke={areaStep === 3 ? '#059669' : '#1E40AF'}
                  strokeWidth="5"
                />

                {areaStep >= 2 && (
                  <>
                    <text x="160" y="25" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1E40AF">
                      3 squares across
                    </text>
                    <g fill="#047857" stroke="#047857">
                      <line x1="294" y1="44" x2="294" y2="196" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="289" y1="44" x2="294" y2="44" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="289" y1="196" x2="294" y2="196" strokeWidth="2.5" strokeLinecap="round" />
                      <text
                        x="314"
                        y="120"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform="rotate(90 314 120)"
                        fontSize="18"
                        fontWeight="700"
                        stroke="none"
                      >
                        2 rows down
                      </text>
                    </g>
                  </>
                )}
              </svg>
            </div>

            {/* Right Teaching Panel: Big Clean Class-5 Typography */}
            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-10">
              {areaStep === 0 && (
                <div key="a-0" className="space-y-4 animate-step-in">
                  <h2 className="text-[40px] font-bold text-slate-900 leading-tight">
                    What is <span className="text-blue-600">Area</span>?
                  </h2>
                  <p className="text-[24px] font-medium text-slate-700 leading-relaxed">
                    Area means the <strong className="text-slate-900">total space covered inside</strong> a shape.
                  </p>
                </div>
              )}

              {areaStep === 1 && (
                <div key="a-1" className="space-y-3 animate-step-in">
                  <h2 className="text-[36px] font-bold text-slate-900 leading-snug">
                    How many small squares fill the inside of this box?
                  </h2>
                </div>
              )}

              {areaStep === 2 && (
                <div key="a-2" className="space-y-4 animate-step-in">
                  <div className="text-[54px] font-bold text-emerald-600 leading-none tabular-nums">
                    6 Squares
                  </div>
                  <h2 className="text-[30px] font-semibold text-slate-900 leading-snug pt-2">
                    3 squares in 1st row + 3 squares in 2nd row
                  </h2>
                  <div className="text-[42px] font-bold text-blue-600 tabular-nums">
                    3 + 3
                  </div>
                </div>
              )}

              {areaStep === 3 && (
                <div key="a-3" className="space-y-3 animate-step-in">
                  <div className="text-[48px] font-bold leading-tight tabular-nums tracking-tight text-slate-900">
                    3 × 2 = <span className="text-emerald-600">6 square units</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={areaStep}
            total={4}
            completedFlags={[areaStep > 0, areaStep > 1, areaStep > 2, areaStep === 3]}
            onSelect={(idx) => setAreaStep(idx)}
          />
        </div>
      ) : slide === 3 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            Preetha and Adrit&apos;s grandmother is making a rug with square patches. The picture below shows the rug. How many patches have they used to make this?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            <div className="col-span-7 flex flex-col items-center justify-center gap-2.5">
              <div className="w-full max-w-[540px] flex items-center justify-between text-sm font-semibold tabular-nums">
                <span className="text-slate-800">
                  {rugRowsLit === 8 && !rugDone
                    ? 'All 8 rows highlighted · Now find 16 × 8'
                    : `Showing ${rugRowsLit} ${rugRowsLit === 1 ? 'row' : 'rows'}: 16 × ${rugRowsLit} = ${16 * rugRowsLit} patches`}
                </span>
                <button
                  type="button"
                  onClick={() => setRugRowsLit((r) => (r >= 8 ? 1 : r + 1))}
                  className="px-3 py-1 rounded-full bg-white/85 border border-amber-300 text-amber-900 hover:bg-amber-50 cursor-pointer transition-colors"
                >
                  Highlight Rows ({rugRowsLit}/8)
                </button>
              </div>

              <svg
                viewBox="0 0 416 212"
                onClick={() => setRugRowsLit((r) => (r >= 8 ? 1 : r + 1))}
                className="w-full max-w-[560px] max-h-[320px] h-auto cursor-pointer"
                aria-label="16 by 8 red and yellow checkerboard rug"
              >
                <text x="190" y="18" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1E40AF">
                  16 patches across
                </text>
                {Array.from({ length: 8 }).map((_, r) => (
                  <g key={`tassel-${r}`}>
                    <line x1="8" y1={38 + r * 21} x2="22" y2={38 + r * 21} stroke="#78350F" strokeWidth="2.5" />
                    <line x1="358" y1={38 + r * 21} x2="372" y2={38 + r * 21} stroke="#78350F" strokeWidth="2.5" />
                  </g>
                ))}
                {Array.from({ length: 8 }).map((_, r) =>
                  Array.from({ length: 16 }).map((__, c) => {
                    const lit = r < rugRowsLit;
                    const red = (r + c) % 2 === 0;
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={22 + c * 21}
                        y={30 + r * 21}
                        width="21"
                        height="21"
                        fill={red ? '#EF4444' : '#FACC15'}
                        fillOpacity={lit ? 0.95 : 0.25}
                        stroke="#78350F"
                        strokeWidth="0.9"
                      />
                    );
                  })
                )}
                <g fill="#047857" stroke="#047857">
                  <line x1="384" y1="32" x2="384" y2="196" strokeWidth="2" strokeLinecap="round" />
                  <line x1="379" y1="32" x2="384" y2="32" strokeWidth="2" strokeLinecap="round" />
                  <line x1="379" y1="196" x2="384" y2="196" strokeWidth="2" strokeLinecap="round" />
                  <text
                    x="401"
                    y="114"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform="rotate(90 401 114)"
                    fontSize="15"
                    fontWeight="700"
                    stroke="none"
                  >
                    8 rows down
                  </text>
                </g>
              </svg>
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              <div className="space-y-1 text-base font-semibold text-slate-700 tabular-nums">
                <div>1 row = <span className="text-blue-700">16 patches</span></div>
                <div>Total = <span className="text-emerald-700">8 rows</span></div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[36px] font-bold leading-none tabular-nums text-slate-900">
                  <span className="text-blue-600">16</span>
                  <span className="text-slate-400 mx-2">×</span>
                  <span className="text-emerald-600">8</span>
                  <span className="text-slate-400 mx-2">=</span>
                  <span className={rugDone ? 'text-emerald-600' : 'text-blue-600'}>
                    {rugDone ? '128' : '?'}
                  </span>
                </div>
                <div className="text-sm font-medium text-slate-600 tabular-nums">
                  {rugDone
                    ? '(10 × 8) + (6 × 8) = 80 + 48 = 128 patches'
                    : 'Multiply 16 patches in 1 row by 8 rows'}
                </div>
              </div>

              <div className="text-lg font-bold text-slate-900">
                Total square patches in the rug:
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[112, 128, 144, 160].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAnsRug(opt);
                      if (opt === 128) {
                        setRugRowsLit(8);
                        setWrongMsg('');
                      } else {
                        setWrongMsg('Multiply 16 patches × 8 rows = 128 patches.');
                      }
                    }}
                    className={`min-h-[58px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                      ansRug === opt && opt === 128
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : ansRug === opt
                        ? 'bg-rose-50 border-rose-400 text-rose-900'
                        : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                    }`}
                  >
                    {opt} patches
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : slide === 4 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            Preetha and Adrit are trying to cover their table with different shapes. Preetha covered it with triangles and circles. Adrit covered with squares and rectangles.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            <div className="col-span-7 flex flex-col items-center justify-center gap-2">
              <div className="w-full max-w-[520px] flex items-center justify-between text-base font-semibold">
                <span className="text-slate-900">{tableTitles[tableStep]}</span>
              </div>

              {tableStep === 0 && (
                <svg viewBox="0 0 320 180" className="w-full max-w-[530px] max-h-[310px] h-auto" aria-label="Table 1 covered with 16 triangles">
                  <rect x="8" y="8" width="304" height="164" rx="8" fill="#78350F" />
                  {[0, 1].map((r) =>
                    [0, 1, 2, 3].map((c) => {
                      const x = 16 + c * 72;
                      const y = 16 + r * 74;
                      return (
                        <g key={`${r}-${c}`}>
                          <polygon points={`${x},${y} ${x + 72},${y} ${x + 72},${y + 74}`} fill="#FACC15" stroke="#78350F" strokeWidth="2" />
                          <polygon points={`${x},${y} ${x},${y + 74} ${x + 72},${y + 74}`} fill="#FDE047" stroke="#78350F" strokeWidth="2" />
                        </g>
                      );
                    })
                  )}
                </svg>
              )}

              {tableStep === 1 && (
                <svg viewBox="0 0 320 180" className="w-full max-w-[530px] max-h-[310px] h-auto" aria-label="Table 2 circles leaving brown gaps">
                  <rect x="8" y="8" width="304" height="164" rx="8" fill="#78350F" />
                  {[0, 1].map((r) =>
                    [0, 1, 2, 3].map((c) => (
                      <circle
                        key={`${r}-${c}`}
                        cx={52 + c * 72}
                        cy={53 + r * 74}
                        r="34"
                        fill="#60A5FA"
                        stroke="#1E3A8A"
                        strokeWidth="2"
                      />
                    ))
                  )}
                </svg>
              )}

              {tableStep === 2 && (
                <svg viewBox="0 0 320 180" className="w-full max-w-[530px] max-h-[310px] h-auto" aria-label="Table 3 covered with 18 squares">
                  <rect x="8" y="8" width="304" height="164" rx="8" fill="#78350F" />
                  {[0, 1, 2].map((r) =>
                    [0, 1, 2, 3, 4, 5].map((c) => (
                      <rect
                        key={`${r}-${c}`}
                        x={16 + c * 48}
                        y={16 + r * 49.3}
                        width="48"
                        height="49.3"
                        fill="#4ADE80"
                        stroke="#166534"
                        strokeWidth="2"
                      />
                    ))
                  )}
                </svg>
              )}

              {tableStep === 3 && (
                <svg viewBox="0 0 320 180" className="w-full max-w-[530px] max-h-[310px] h-auto" aria-label="Table 4 covered with 12 rectangles">
                  <rect x="8" y="8" width="304" height="164" rx="8" fill="#78350F" />
                  {[0, 1, 2, 3].map((r) =>
                    [0, 1, 2].map((c) => (
                      <rect
                        key={`${r}-${c}`}
                        x={16 + c * 96}
                        y={16 + r * 37}
                        width="96"
                        height="37"
                        fill="#F472B6"
                        stroke="#831843"
                        strokeWidth="2"
                      />
                    ))
                  )}
                </svg>
              )}
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              {tableStep === 0 && (
                <div className="space-y-3">
                  <div className="text-xl font-semibold text-slate-900">
                    Area of Table 1 = ____ triangle units
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[8, 12, 16].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setAnsT1(n);
                          if (n === 16) setWrongMsg('');
                          else setWrongMsg('Count all yellow triangles: 8 squares × 2 = 16 triangles.');
                        }}
                        className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                          ansT1 === n && n === 16
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : ansT1 === n
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tableStep === 1 && (
                <div className="space-y-3">
                  <div className="text-xl font-semibold text-slate-900">
                    Do circles cover the table completely without gaps?
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { id: 'yes-gaps' as const, label: 'No — Circles leave gaps' },
                      { id: 'no-gaps' as const, label: 'Yes — Zero gaps' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setAnsT2Gap(opt.id);
                          if (opt.id === 'yes-gaps') setWrongMsg('');
                          else setWrongMsg('Look at the brown spaces between the blue circles — they leave gaps!');
                        }}
                        className={`w-full min-h-[60px] px-4 rounded-xl border text-left font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                          ansT2Gap === opt.id && opt.id === 'yes-gaps'
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : ansT2Gap === opt.id
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {ansT2Gap === opt.id && opt.id === 'yes-gaps' && <CheckCircle2 size={18} />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tableStep === 2 && (
                <div className="space-y-3">
                  <div className="text-xl font-semibold text-slate-900">
                    Area of Table 3 = ____ square units
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[12, 18, 24].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setAnsT3(n);
                          if (n === 18) setWrongMsg('');
                          else setWrongMsg('Count Table 3 squares: 6 across × 3 rows = 18 squares.');
                        }}
                        className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                          ansT3 === n && n === 18
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : ansT3 === n
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tableStep === 3 && (
                <div className="space-y-3">
                  <div className="text-xl font-semibold text-slate-900">
                    Area of Table 4 = ____ rectangle units
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[9, 12, 16].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setAnsT4(n);
                          if (n === 12) setWrongMsg('');
                          else setWrongMsg('Count Table 4 rectangles: 3 across × 4 rows = 12 rectangles.');
                        }}
                        className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                          ansT4 === n && n === 12
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : ansT4 === n
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={tableStep}
            total={4}
            completedFlags={tableStepDone}
            onSelect={(i) => {
              setTableStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            Now, try to cover the top of your table without gaps and overlaps with the following objects of same size: (a) Notebooks, (b) Lunch boxes, (c) Pencil boxes, (d) Maths textbooks. Which of the above objects covered the region completely?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            <div className="col-span-6 flex flex-col items-center justify-center gap-3">
              <svg viewBox="0 0 320 180" className="w-full max-w-[530px] max-h-[280px] h-auto" aria-label="Classroom objects tiling desk surface">
                <rect x="20" y="16" width="280" height="148" rx="6" fill="#78350F" />
                {[0, 1].map((r) =>
                  [0, 1, 2, 3].map((c) => {
                    const x = 20 + c * 70;
                    const y = 16 + r * 74;
                    if (testedObj === 'notebook' || testedObj === 'textbook') {
                      return (
                        <g key={`${r}-${c}`}>
                          <rect
                            x={x + 1}
                            y={y + 1}
                            width="68"
                            height="72"
                            fill={testedObj === 'notebook' ? '#38BDF8' : '#34D399'}
                            stroke="#1E293B"
                            strokeWidth="1.5"
                          />
                          <text
                            x={x + 35}
                            y={y + 41}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill="#0F172A"
                          >
                            {testedObj === 'notebook' ? 'Notebook' : 'Maths'}
                          </text>
                        </g>
                      );
                    }
                    return (
                      <g key={`${r}-${c}`}>
                        <rect
                          x={x + 6}
                          y={y + 8}
                          width="58"
                          height="58"
                          rx={testedObj === 'lunchbox' ? '22' : '12'}
                          fill={testedObj === 'lunchbox' ? '#FB923C' : '#F472B6'}
                          stroke="#1E293B"
                          strokeWidth="1.5"
                        />
                        <text
                          x={x + 35}
                          y={y + 41}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#0F172A"
                        >
                          {testedObj === 'lunchbox' ? 'Lunch' : 'Pencil'}
                        </text>
                      </g>
                    );
                  })
                )}
              </svg>

              <div className="w-full max-w-[520px] grid grid-cols-4 gap-2">
                {[
                  { id: 'notebook' as const, label: '(a) Notebooks' },
                  { id: 'lunchbox' as const, label: '(b) Lunch boxes' },
                  { id: 'pencilbox' as const, label: '(c) Pencil boxes' },
                  { id: 'textbook' as const, label: '(d) Maths books' },
                ].map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setTestedObj(o.id)}
                    className={`min-h-[40px] px-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                      testedObj === o.id
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-white/80 border-slate-200 text-slate-800 hover:bg-white'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-6 flex flex-col justify-center gap-3 border-l border-slate-200 pl-7">
              <div className="text-xl font-semibold text-slate-900">
                Which objects covered the table with zero gaps?
              </div>
              {[
                { id: 'flat', label: 'Notebooks & Maths textbooks', ok: true },
                { id: 'curved', label: 'Lunch boxes & Pencil boxes', ok: false },
                { id: 'all', label: 'All 4 objects', ok: false },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setObjVerdict(opt.id);
                    if (opt.ok) setWrongMsg('');
                    else setWrongMsg('Rounded Lunch boxes & Pencil boxes leave brown table gaps! Only Notebooks & Maths textbooks cover completely.');
                  }}
                  className={`w-full min-h-[56px] px-4 rounded-xl border text-left text-base font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    objVerdict === opt.id && opt.ok
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : objVerdict === opt.id
                      ? 'bg-rose-50 border-rose-400 text-rose-900'
                      : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                  }`}
                >
                  <span>{opt.label}</span>
                  {objVerdict === opt.id && opt.ok && <CheckCircle2 size={18} className="shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : (slide === 2 && conceptDone) ||
              (slide === 3 && rugDone) ||
              (slide === 4 && tablesDone) ||
              (slide === 5 && objectsDone)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && conceptDone) ||
              (slide === 3 && rugDone) ||
              (slide === 4 && tablesDone) ||
              (slide === 5 && objectsDone)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'What is Area?'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? areaStep === 0
              ? 'Area = space covered inside.'
              : areaStep === 1
              ? 'Count the squares inside.'
              : areaStep === 2
              ? '3 + 3 = ?'
              : 'Area = 6 square units!'
            : slide === 3
            ? rugDone
              ? 'Great! 8 rows × 16 patches = 128 patches!'
              : 'Count 8 rows of 16 patches.'
            : slide === 4
            ? tableStepDone[tableStep]
              ? `Great! Table ${tableStep + 1} solved!`
              : `Answer Table ${tableStep + 1} of 4.`
            : objectsDone
            ? 'Great! Notebooks & Maths textbooks cover with zero gaps!'
            : 'Test all 4 objects on the desk.'
        }
        canPrev={slide > 1}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? "Let's Learn"
            : slide === 2
            ? areaStep < 3
              ? 'Next Step'
              : "Grandmother's Rug"
            : slide === 4 && tableStep < 3
            ? 'Next Step'
            : slide === 5
            ? 'Next Page'
            : 'Next Part'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
