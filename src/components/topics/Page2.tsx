import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';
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
  { id: 2, label: 'Q1 Equal Sides' },
  { id: 3, label: 'Q2 (a) · 26 cm' },
  { id: 4, label: 'Q2 (b) · 18 cm' },
];

const SIDE_COLORS = ['#2563EB', '#059669', '#D97706', '#E11D48', '#7C3AED', '#0891B2'];

export const Page2: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2 (Q1): 0 = Pentagon (4 cm -> 20 cm), 1 = Hourglass (5 cm -> 30 cm)
  const [shapeStep, setShapeStep] = useState<number>(0);
  const [pentWalk, setPentWalk] = useState<number>(1);
  const [hourWalk, setHourWalk] = useState<number>(1);
  const [ansPent, setAnsPent] = useState<number | null>(null);
  const [ansHour, setAnsHour] = useState<number | null>(null);

  // Slide 3 (Q2a: 26 cm) & Slide 4 (Q2b: 18 cm)
  const [len26, setLen26] = useState<number>(5);
  const [br26, setBr26] = useState<number>(4);
  const [check26, setCheck26] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [solved26List, setSolved26List] = useState<Array<{ l: number; b: number }>>([]);

  const [len18, setLen18] = useState<number>(3);
  const [br18, setBr18] = useState<number>(2);
  const [check18, setCheck18] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [solved18List, setSolved18List] = useState<Array<{ l: number; b: number }>>([]);

  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const slide2Done = ansPent === 20 && ansHour === 30;
  const slide3Done = solved26List.length > 0 || check26 === 'right';
  const slide4Done = solved18List.length > 0 || check18 === 'right';

  const completedSlides = [
    ...(slide2Done ? [2] : []),
    ...(slide3Done ? [3] : []),
    ...(slide4Done ? [4] : []),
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
    if (slide2Done && slide3Done && slide4Done) markCompleted('page-2');
  }, [slide2Done, slide3Done, slide4Done, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setPentWalk(5);
      setHourWalk(6);
      setAnsPent(20);
      setAnsHour(30);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setLen26(8);
      setBr26(5);
      setCheck26('right');
      setSolved26List([{ l: 8, b: 5 }]);
      setWrongMsg('');
    } else if (slide === 4) {
      setShowClue(false);
      setShowAnswer(true);
      setLen18(6);
      setBr18(3);
      setCheck18('right');
      setSolved18List([{ l: 6, b: 3 }]);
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
      setShapeStep(0);
      setPentWalk(1);
      setHourWalk(1);
      setAnsPent(null);
      setAnsHour(null);
      setLen26(5);
      setBr26(4);
      setCheck26('idle');
      setSolved26List([]);
      setLen18(3);
      setBr18(2);
      setCheck18('idle');
      setSolved18List([]);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setShapeStep(0);
      setPentWalk(1);
      setHourWalk(1);
      setAnsPent(null);
      setAnsHour(null);
    } else if (slide === 3) {
      setLen26(5);
      setBr26(4);
      setCheck26('idle');
      setSolved26List([]);
    } else if (slide === 4) {
      setLen18(3);
      setBr18(2);
      setCheck18('idle');
      setSolved18List([]);
    }
  };

  const isQ2a = slide === 3;
  const activeL = isQ2a ? len26 : len18;
  const activeB = isQ2a ? br26 : br18;
  const activeCheck = isQ2a ? check26 : check18;
  const activeTarget = isQ2a ? 26 : 18;
  const activePerim = 2 * (activeL + activeB);
  const activeSolvedList = isQ2a ? solved26List : solved18List;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragAxis, setDragAxis] = useState<'width' | 'height' | null>(null);

  useEffect(() => {
    if (!dragAxis) return;
    const onMove = (e: PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const svgX = ((e.clientX - rect.left) / rect.width) * 480;
      const svgY = ((e.clientY - rect.top) / rect.height) * 340;
      setWrongMsg('');
      if (dragAxis === 'width') {
        const nextL = Math.max(1, Math.min(12, Math.round((Math.abs(svgX - 240) * 2) / 26)));
        if (isQ2a) {
          setLen26(nextL);
          setCheck26('idle');
        } else {
          setLen18(nextL);
          setCheck18('idle');
        }
      } else {
        const nextB = Math.max(1, Math.min(9, Math.round((Math.abs(svgY - 170) * 2) / 26)));
        if (isQ2a) {
          setBr26(nextB);
          setCheck26('idle');
        } else {
          setBr18(nextB);
          setCheck18('idle');
        }
      }
    };
    const onUp = () => setDragAxis(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragAxis, isQ2a]);

  const updateBoxSize = (nextL: number, nextB: number) => {
    setWrongMsg('');
    if (isQ2a) {
      setLen26(nextL);
      setBr26(nextB);
      setCheck26('idle');
    } else {
      setLen18(nextL);
      setBr18(nextB);
      setCheck18('idle');
    }
  };

  const handleCheckBox = () => {
    const ok = activePerim === activeTarget;
    if (isQ2a) {
      setCheck26(ok ? 'right' : 'wrong');
    } else {
      setCheck18(ok ? 'right' : 'wrong');
    }

    if (ok) {
      setWrongMsg('');
      const setter = isQ2a ? setSolved26List : setSolved18List;
      setter((prev) => {
        const exists = prev.some(
          (r) =>
            (r.l === activeL && r.b === activeB) || (r.l === activeB && r.b === activeL)
        );
        return exists ? prev : [...prev, { l: activeL, b: activeB }];
      });
    } else {
      setWrongMsg(
        `Wrong! ${activeL} + ${activeB} + ${activeL} + ${activeB} = ${activePerim} cm (need ${activeTarget} cm). Try again!`
      );
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (slide === 2) {
      if (shapeStep === 0) {
        setShapeStep(1);
        setWrongMsg('');
      } else {
        goToSlide(3);
      }
    } else if (slide === 3) {
      goToSlide(4);
    } else {
      markCompleted('page-2');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && shapeStep > 0) {
      setShapeStep(0);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  // Dynamic clean box dimensions inside viewBox 480 x 340
  const unitScale = 26;
  const boxW = Math.max(70, Math.min(312, activeL * unitScale));
  const boxH = Math.max(60, Math.min(234, activeB * unitScale));
  const boxX = (480 - boxW) / 2;
  const boxY = (340 - boxH) / 2;

  const boxFill =
    activeCheck === 'right' ? '#D1FAE5' : activeCheck === 'wrong' ? '#FFE4E6' : '#DBEAFE';
  const boxStroke =
    activeCheck === 'right' ? '#059669' : activeCheck === 'wrong' ? '#E11D48' : '#2563EB';

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `Q1 (${shapeStep === 0 ? 'a' : 'b'})`
            : slide === 3
            ? 'Q2 (a)'
            : 'Q2 (b)'
        }
        subtitle={
          slide === 1
            ? 'Equal-Side Shapes & Rectangles'
            : slide === 2
            ? 'Equal-side shapes perimeter'
            : `Draw a rectangle with perimeter ${activeTarget} cm`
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
            ? shapeStep === 0
              ? 'This shape has 5 equal sides of 4 cm each → add 4 five times!'
              : 'This hourglass has 6 equal outer sides of 5 cm each → add 5 six times!'
            : `Add all 4 sides: Width + Height + Width + Height must equal ${activeTarget} cm.`
        }
        answerText={
          slide === 2
            ? 'Pentagon = 20 cm · Hourglass = 30 cm.'
            : slide === 3
            ? '26 cm examples: 8 × 5 cm (8+5+8+5 = 26) or 9 × 4 cm or 10 × 3 cm.'
            : '18 cm examples: 6 × 3 cm (6+3+6+3 = 18) or 5 × 4 cm or 7 × 2 cm.'
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="wave"
          visual={
            <svg viewBox="0 0 220 156" className="w-56 h-auto" aria-hidden="true">
              <polygon
                points="58,20 100,52 84,104 32,104 16,52"
                fill="#A7F3D0"
                stroke="#059669"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <text x="58" y="132" textAnchor="middle" fontSize="13" fontWeight="700" fill="#065F46">
                Equal Sides
              </text>
              <rect
                x="122"
                y="34"
                width="82"
                height="56"
                rx="6"
                fill="#BFDBFE"
                stroke="#2563EB"
                strokeWidth="3.5"
              />
              <text x="163" y="132" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1E3A8A">
                Rectangles
              </text>
            </svg>
          }
          headline={
            <>
              Equal-Side <span className="text-blue-600">Shapes</span> &amp; Rectangles
            </>
          }
          body="Measure equal-sided shapes by tracing their edges, then build rectangles to match target perimeters of 26 cm and 18 cm."
        />
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            1. Find the perimeter of the following shapes. All sides of the following shapes are equal.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            <div className="col-span-7 flex flex-col items-center justify-center gap-2">
              <div className="flex items-center gap-4">
                <span className="text-base font-semibold text-slate-800">
                  {shapeStep === 0 ? 'Shape (a): Pentagon' : 'Shape (b): Hourglass'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    shapeStep === 0
                      ? setPentWalk((w) => (w >= 5 ? 1 : w + 1))
                      : setHourWalk((w) => (w >= 6 ? 1 : w + 1))
                  }
                  className="px-3.5 py-1.5 rounded-full bg-white/90 border border-emerald-300 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer tabular-nums transition-colors"
                >
                  {shapeStep === 0 ? `Trace Side (${pentWalk}/5)` : `Trace Side (${hourWalk}/6)`}
                </button>
              </div>

              {shapeStep === 0 ? (
                <svg
                  viewBox="0 0 360 300"
                  onClick={() => setPentWalk((w) => (w >= 5 ? 1 : w + 1))}
                  className="w-full max-w-[440px] max-h-[340px] h-auto cursor-pointer"
                  aria-label="Regular pentagon with 4 cm sides"
                >
                  <polygon
                    points="180,36 302,124 256,258 104,258 58,124"
                    fill="#D1FAE5"
                    fillOpacity="0.85"
                  />
                  {[
                    [180, 36, 302, 124, 264, 62],
                    [302, 124, 256, 258, 314, 202],
                    [256, 258, 104, 258, 180, 290],
                    [104, 258, 58, 124, 46, 202],
                    [58, 124, 180, 36, 96, 62],
                  ].map(([x1, y1, x2, y2, lx, ly], idx) => {
                    const active = idx < pentWalk;
                    return (
                      <g key={idx}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={active ? SIDE_COLORS[idx] : '#94A3B8'}
                          strokeWidth={active ? '8' : '4'}
                          strokeLinecap="round"
                        />
                        {(active || idx === 4) && (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="middle"
                            fontSize="18"
                            fontWeight="700"
                            fill={active ? SIDE_COLORS[idx] : '#334155'}
                          >
                            4 cm
                          </text>
                        )}
                      </g>
                    );
                  })}
                  {[
                    [180, 36],
                    [302, 124],
                    [256, 258],
                    [104, 258],
                    [58, 124],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="6" fill="#065F46" stroke="#FFFFFF" strokeWidth="2" />
                  ))}
                  {ansPent === 20 && (
                    <text
                      x="180"
                      y="170"
                      textAnchor="middle"
                      fontSize="30"
                      fontWeight="700"
                      fill="#065F46"
                    >
                      20 cm
                    </text>
                  )}
                </svg>
              ) : (
                <svg
                  viewBox="0 0 360 300"
                  onClick={() => setHourWalk((w) => (w >= 6 ? 1 : w + 1))}
                  className="w-full max-w-[440px] max-h-[340px] h-auto cursor-pointer"
                  aria-label="Hourglass shape with six 5 cm edges"
                >
                  <polygon points="88,44 272,44 180,150" fill="#DBEAFE" fillOpacity="0.9" />
                  <polygon points="180,150 272,256 88,256" fill="#BFDBFE" fillOpacity="0.9" />
                  {[
                    [88, 44, 272, 44, 180, 24],
                    [272, 44, 180, 150, 270, 102],
                    [180, 150, 272, 256, 270, 206],
                    [272, 256, 88, 256, 180, 286],
                    [88, 256, 180, 150, 90, 206],
                    [180, 150, 88, 44, 90, 102],
                  ].map(([x1, y1, x2, y2, lx, ly], idx) => {
                    const active = idx < hourWalk;
                    return (
                      <g key={idx}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={active ? SIDE_COLORS[idx] : '#94A3B8'}
                          strokeWidth={active ? '8' : '4'}
                          strokeLinecap="round"
                        />
                        {(active || idx === 0) && (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="middle"
                            fontSize="18"
                            fontWeight="700"
                            fill={active ? SIDE_COLORS[idx] : '#334155'}
                          >
                            5 cm
                          </text>
                        )}
                      </g>
                    );
                  })}
                  {[
                    [88, 44],
                    [272, 44],
                    [180, 150],
                    [272, 256],
                    [88, 256],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="6" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="2" />
                  ))}
                </svg>
              )}
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              <div className="text-xl font-semibold text-slate-900">
                {shapeStep === 0
                  ? 'Find the perimeter of Shape (a):'
                  : 'Find the perimeter of Shape (b):'}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(shapeStep === 0 ? [16, 20, 24] : [20, 25, 30]).map((opt) => {
                  const target = shapeStep === 0 ? 20 : 30;
                  const chosen = shapeStep === 0 ? ansPent : ansHour;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (shapeStep === 0) {
                          setAnsPent(opt);
                          if (opt === 20) {
                            setPentWalk(5);
                            setWrongMsg('');
                          } else {
                            setWrongMsg('Count all 5 equal edges: 4 + 4 + 4 + 4 + 4 = 20 cm.');
                          }
                        } else {
                          setAnsHour(opt);
                          if (opt === 30) {
                            setHourWalk(6);
                            setWrongMsg('');
                          } else {
                            setWrongMsg('Count all 6 equal edges: 5 + 5 + 5 + 5 + 5 + 5 = 30 cm.');
                          }
                        }
                      }}
                      className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                        chosen === opt && opt === target
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : chosen === opt
                          ? 'bg-rose-50 border-rose-400 text-rose-900'
                          : 'bg-white/80 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      {opt} cm
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <StepDots
            current={shapeStep}
            total={2}
            completedFlags={[ansPent === 20, ansHour === 30]}
            onSelect={(i) => {
              setShapeStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            {isQ2a
              ? '2. Draw two rectangles each having the following perimeters. (a) 26 cm'
              : '2. Draw two rectangles each having the following perimeters. (b) 18 cm'}
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* Left Open Canvas: Clean Draggable Coloured Box with 4 Side Lengths */}
            <div className="col-span-7 flex items-center justify-center">
              <svg
                ref={svgRef}
                viewBox="0 0 480 340"
                className="w-full max-w-[540px] max-h-[370px] h-auto touch-none select-none"
                aria-label={`${activeL} cm by ${activeB} cm draggable rectangle`}
              >
                <rect
                  x={boxX}
                  y={boxY}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  fill={boxFill}
                  stroke={boxStroke}
                  strokeWidth="5"
                />

                {/* Top side length */}
                <text
                  x={240}
                  y={boxY - 18}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fill="#1D4ED8"
                >
                  {activeL} cm
                </text>

                {/* Bottom side length */}
                <text
                  x={240}
                  y={boxY + boxH + 32}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fill="#D97706"
                >
                  {activeL} cm
                </text>

                {/* Left side length */}
                <text
                  x={boxX - 20}
                  y={176}
                  textAnchor="end"
                  fontSize="20"
                  fontWeight="700"
                  fill="#E11D48"
                >
                  {activeB} cm
                </text>

                {/* Right side length */}
                <text
                  x={boxX + boxW + 20}
                  y={176}
                  textAnchor="start"
                  fontSize="20"
                  fontWeight="700"
                  fill="#059669"
                >
                  {activeB} cm
                </text>

                {/* Center check badge only when checked */}
                {activeCheck !== 'idle' && (
                  <text
                    x="240"
                    y="177"
                    textAnchor="middle"
                    fontSize="20"
                    fontWeight="700"
                    fill={activeCheck === 'right' ? '#065F46' : '#9F1239'}
                  >
                    {activePerim} cm
                  </text>
                )}

                {/* Draggable Edge Handles (Left/Right for Width, Top/Bottom for Height) */}
                <g
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setDragAxis('width');
                  }}
                  className="cursor-ew-resize"
                >
                  <line x1={boxX} y1={boxY} x2={boxX} y2={boxY + boxH} stroke="transparent" strokeWidth="22" />
                  <rect
                    x={boxX - 5}
                    y={152}
                    width="10"
                    height="36"
                    rx="5"
                    fill="#FFFFFF"
                    stroke={boxStroke}
                    strokeWidth="2.5"
                  />
                </g>
                <g
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setDragAxis('width');
                  }}
                  className="cursor-ew-resize"
                >
                  <line
                    x1={boxX + boxW}
                    y1={boxY}
                    x2={boxX + boxW}
                    y2={boxY + boxH}
                    stroke="transparent"
                    strokeWidth="22"
                  />
                  <rect
                    x={boxX + boxW - 5}
                    y={152}
                    width="10"
                    height="36"
                    rx="5"
                    fill="#FFFFFF"
                    stroke={boxStroke}
                    strokeWidth="2.5"
                  />
                </g>
                <g
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setDragAxis('height');
                  }}
                  className="cursor-ns-resize"
                >
                  <line x1={boxX} y1={boxY} x2={boxX + boxW} y2={boxY} stroke="transparent" strokeWidth="22" />
                  <rect
                    x={222}
                    y={boxY - 5}
                    width="36"
                    height="10"
                    rx="5"
                    fill="#FFFFFF"
                    stroke={boxStroke}
                    strokeWidth="2.5"
                  />
                </g>
                <g
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setDragAxis('height');
                  }}
                  className="cursor-ns-resize"
                >
                  <line
                    x1={boxX}
                    y1={boxY + boxH}
                    x2={boxX + boxW}
                    y2={boxY + boxH}
                    stroke="transparent"
                    strokeWidth="22"
                  />
                  <rect
                    x={222}
                    y={boxY + boxH - 5}
                    width="36"
                    height="10"
                    rx="5"
                    fill="#FFFFFF"
                    stroke={boxStroke}
                    strokeWidth="2.5"
                  />
                </g>
              </svg>
            </div>

            {/* Right Controls: Clean Width/Height + Live 4-Side Numbers */}
            <div className="col-span-5 flex flex-col justify-center gap-6 border-l border-slate-200 pl-8">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-slate-700">Width (Top &amp; Bottom)</div>
                  <div className="flex items-center justify-between bg-white/85 border border-slate-200 rounded-xl px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="Decrease width"
                      onClick={() => updateBoxSize(Math.max(1, activeL - 1), activeB)}
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-lg font-bold text-slate-900 tabular-nums">{activeL} cm</span>
                    <button
                      type="button"
                      aria-label="Increase width"
                      onClick={() => updateBoxSize(Math.min(12, activeL + 1), activeB)}
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-slate-700">Height (Left &amp; Right)</div>
                  <div className="flex items-center justify-between bg-white/85 border border-slate-200 rounded-xl px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="Decrease height"
                      onClick={() => updateBoxSize(activeL, Math.max(1, activeB - 1))}
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-lg font-bold text-slate-900 tabular-nums">{activeB} cm</span>
                    <button
                      type="button"
                      aria-label="Increase height"
                      onClick={() => updateBoxSize(activeL, Math.min(9, activeB + 1))}
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Each side's number displayed cleanly */}
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-600">All 4 Sides:</div>
                <div className="text-[32px] font-bold leading-tight tabular-nums tracking-tight text-slate-900">
                  <span className="text-blue-700">{activeL}</span>
                  <span className="text-slate-400 mx-1.5">+</span>
                  <span className="text-emerald-700">{activeB}</span>
                  <span className="text-slate-400 mx-1.5">+</span>
                  <span className="text-amber-600">{activeL}</span>
                  <span className="text-slate-400 mx-1.5">+</span>
                  <span className="text-rose-600">{activeB}</span>
                  {activeCheck !== 'idle' && (
                    <span className={activeCheck === 'right' ? 'text-emerald-600' : 'text-rose-600'}>
                      {' '}
                      = {activePerim} cm
                    </span>
                  )}
                </div>
              </div>

              {activeSolvedList.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-emerald-800 tabular-nums">
                  <span>Solved:</span>
                  {activeSolvedList.map((r, idx) => (
                    <span
                      key={`${r.l}-${r.b}-${idx}`}
                      className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900"
                    >
                      {r.l} × {r.b} cm ✓
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : (slide === 2 && slide2Done) ||
              (slide === 3 && activeCheck === 'right') ||
              (slide === 4 && activeCheck === 'right')
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && slide2Done) ||
              (slide === 3 && activeCheck === 'right') ||
              (slide === 4 && activeCheck === 'right')
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'Start Q1 to measure equal-side shapes.'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? shapeStep === 0
              ? ansPent === 20
                ? 'Great! 4 + 4 + 4 + 4 + 4 = 20 cm!'
                : 'Find the perimeter of the 5-sided shape.'
              : ansHour === 30
              ? 'Great! 5 + 5 + 5 + 5 + 5 + 5 = 30 cm!'
              : 'Find the perimeter of the 6-sided shape.'
            : activeCheck === 'right'
            ? `Great! ${activeL} + ${activeB} + ${activeL} + ${activeB} = ${activeTarget} cm!`
            : `Set Width and Height so all 4 sides add up to ${activeTarget} cm.`
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 2
            ? shapeStep === 0
              ? 'Next Step'
              : 'Next Part'
            : activeCheck !== 'right'
            ? 'Check'
            : slide === 3
            ? 'Next Part'
            : 'Next Page'
        }
        onNext={
          slide >= 3 && activeCheck !== 'right' ? handleCheckBox : handleNext
        }
      />
    </LessonStage>
  );
};
