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
  { id: 2, label: 'What is Perimeter?' },
  { id: 3, label: "Grandmother's Quilt (Part 1)" },
  { id: 4, label: 'Two-Colour Lace (Part 2)' },
];

const LACE_ROLLS = [
  { id: 'red', label: '(i) Red lace', length: 40, color: '#DC2626' },
  { id: 'green', label: '(ii) Green lace', length: 50, color: '#16A34A' },
  { id: 'blue', label: '(iii) Blue lace', length: 25, color: '#2563EB' },
] as const;

const TWO_COLOUR_SPLITS = [
  {
    id: '25-25',
    label: '25 units + 25 units',
    detail: 'Half border in Blue lace (15+10) + Half border in Red lace (15+10)',
    aColor: '#2563EB',
    bColor: '#DC2626',
    correct: true,
  },
  {
    id: '30-20',
    label: '30 units + 20 units',
    detail: '2 Long edges (15+15 = 30) in Green + 2 Short edges (10+10 = 20) in Gold',
    aColor: '#16A34A',
    bColor: '#D97706',
    correct: true,
  },
  {
    id: '40-25',
    label: '40 units + 25 units',
    detail: 'Total 65 units — 15 units extra lace hanging off!',
    aColor: '#DC2626',
    bColor: '#2563EB',
    correct: false,
  },
];

const SQUARE_SIDE_COLORS = [
  { name: 'Side 1', color: '#2563EB' },
  { name: 'Side 2', color: '#16A34A' },
  { name: 'Side 3', color: '#D97706' },
  { name: 'Side 4', color: '#E11D48' },
] as const;

export const Page1: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2: "What is Perimeter?" 5 micro-steps (0..4)
  // 0: Square draws + definition ("total length of all sides")
  // 1: Ask "How many total sides does this square box have?"
  // 2: Reveal "4 sides" + ask "How many cm long is each side?" (2 cm)
  // 3: Animated "2 + 2 + 2 + 2" + ask "Now, what is the perimeter of this square?"
  // 4: Reveal "= 8 cm"
  const [conceptStep, setConceptStep] = useState<number>(0);

  // Slide 3: Grandmother's Quilt Part 1 in 3 micro-steps (0..2)
  // 0: Meet Grandmother's Quilt (no 50 spoiler yet)
  // 1: Highlight 4 edges -> "15 + 10 + 15 + 10" -> ask total
  // 2: Reveal "= 50 units" + Tick the matching lace roll
  const [quiltStep, setQuiltStep] = useState<number>(0);

  const [pickedRoll, setPickedRoll] = useState<'red' | 'green' | 'blue' | null>(null);
  const [pickedSplit, setPickedSplit] = useState<string | null>(null);
  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const conceptDone = conceptStep === 4;
  const singleDone = pickedRoll === 'green';
  const twoDone = pickedSplit === '25-25' || pickedSplit === '30-20';
  const completedSlides = [
    ...(conceptDone ? [2] : []),
    ...(singleDone ? [3] : []),
    ...(twoDone ? [4] : []),
  ];

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
  }, []);

  useEffect(() => {
    if (singleDone && twoDone) {
      markCompleted('page-1');
    }
  }, [singleDone, twoDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setConceptStep(4);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setQuiltStep(2);
      setPickedRoll('green');
      setWrongMsg('');
    } else if (slide === 4) {
      setShowClue(false);
      setShowAnswer(true);
      setPickedSplit('30-20');
      setWrongMsg('');
    }
  }, [revealAnswers, slide]);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setRevealAnswers(false);
    if (slide === 1) {
      setConceptStep(0);
      setQuiltStep(0);
      setPickedRoll(null);
      setPickedSplit(null);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setConceptStep(0);
    } else if (slide === 3) {
      setQuiltStep(0);
      setPickedRoll(null);
    } else if (slide === 4) {
      setPickedSplit(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (slide === 2) {
      if (conceptStep < 4) {
        setConceptStep((s) => s + 1);
      } else {
        goToSlide(3);
      }
    } else if (slide === 3) {
      if (quiltStep < 2) {
        setQuiltStep((s) => s + 1);
        setWrongMsg('');
      } else {
        goToSlide(4);
      }
    } else {
      markCompleted('page-1');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2) {
      if (conceptStep > 0) {
        setConceptStep((s) => s - 1);
      } else {
        goToSlide(1);
      }
    } else if (slide === 3) {
      if (quiltStep > 0) {
        setQuiltStep((s) => s - 1);
        setWrongMsg('');
      } else {
        goToSlide(2);
      }
    } else if (slide === 4) {
      goToSlide(3);
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const wrapLength =
    slide === 3 ? LACE_ROLLS.find((r) => r.id === pickedRoll)?.length ?? 0 : 50;
  const splitSpec = TWO_COLOUR_SPLITS.find((s) => s.id === pickedSplit);

  const renderPerimeterOverlay = () => {
    if (slide === 3) {
      if (quiltStep === 1) {
        return (
          <g strokeWidth="7" strokeLinecap="round">
            <line x1="40" y1="36" x2="340" y2="36" stroke="#2563EB" />
            <line x1="340" y1="36" x2="340" y2="236" stroke="#16A34A" />
            <line x1="340" y1="236" x2="40" y2="236" stroke="#D97706" />
            <line x1="40" y1="236" x2="40" y2="36" stroke="#E11D48" />
          </g>
        );
      }
      if (quiltStep === 0) return null;

      const col = LACE_ROLLS.find((r) => r.id === pickedRoll)?.color ?? '#94A3B8';
      const u = wrapLength;
      if (u === 0) return null;
      const top = Math.min(15, u);
      const right = Math.max(0, Math.min(10, u - 15));
      const bottom = Math.max(0, Math.min(15, u - 25));
      const left = Math.max(0, Math.min(10, u - 40));

      return (
        <g stroke={col} strokeWidth="7" strokeLinecap="round">
          {top > 0 && <line x1="40" y1="36" x2={40 + top * 20} y2="36" />}
          {right > 0 && <line x1="340" y1="36" x2="340" y2={36 + right * 20} />}
          {bottom > 0 && <line x1="340" y1="236" x2={340 - bottom * 20} y2="236" />}
          {left > 0 && <line x1="40" y1="236" x2="40" y2={236 - left * 20} />}
        </g>
      );
    }

    if (slide === 4) {
      if (!splitSpec) return null;
      if (splitSpec.id === '25-25') {
        return (
          <g strokeWidth="7" strokeLinecap="round">
            <polyline points="40,36 340,36 340,236" fill="none" stroke={splitSpec.aColor} />
            <polyline points="340,236 40,236 40,36" fill="none" stroke={splitSpec.bColor} />
          </g>
        );
      }
      if (splitSpec.id === '30-20') {
        return (
          <g strokeWidth="7" strokeLinecap="round">
            <line x1="40" y1="36" x2="340" y2="36" stroke={splitSpec.aColor} />
            <line x1="40" y1="236" x2="340" y2="236" stroke={splitSpec.aColor} />
            <line x1="340" y1="36" x2="340" y2="236" stroke={splitSpec.bColor} />
            <line x1="40" y1="36" x2="40" y2="236" stroke={splitSpec.bColor} />
          </g>
        );
      }
      return (
        <g strokeWidth="7" strokeLinecap="round" strokeDasharray="8 4">
          <rect x="40" y="36" width="300" height="200" fill="none" stroke="#DC2626" />
          <line x1="40" y1="236" x2="10" y2="262" stroke="#2563EB" />
        </g>
      );
    }

    return null;
  };

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel={
          slide <= 2
            ? 'Chapter 11'
            : "Grandmother's Quilt"
        }
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `Perimeter · Step ${conceptStep + 1}`
            : slide === 3
            ? `Lace Border · Step ${quiltStep + 1}`
            : 'Two Colours'
        }
        subtitle={
          slide === 1
            ? 'Perimeter'
            : slide === 2
            ? 'What is Perimeter?'
            : slide === 3
            ? 'Quilt Lace Border'
            : 'Two-Colour Lace'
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
            ? 'Count all 4 sides of the square: 2 + 2 + 2 + 2.'
            : 'Add all 4 edges: 15 + 10 + 15 + 10.'
        }
        answerText={
          slide === 2
            ? '2 + 2 + 2 + 2 = 8 cm.'
            : slide === 3
            ? '15 + 10 + 15 + 10 = 50 units → (ii) Green lace (50 units).'
            : '25 + 25 = 50 units or 30 + 20 = 50 units.'
        }
      />

      {slide === 1 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center gap-12 px-10">
          <div className="shrink-0">
            <Mascot3D mood="wave" width={196} height={210} />
          </div>
          <div className="max-w-3xl text-left space-y-5">
            <h1 className="text-[66px] font-bold text-slate-900 tracking-tight leading-none">
              What is <span className="text-blue-600">Perimeter</span>?
            </h1>
            <p className="text-[24px] text-slate-700 leading-relaxed font-medium">
              Learn what Perimeter means first, then help Grandmother decorate her quilt with lace.
            </p>
          </div>
        </div>
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <div
            data-no-tap="true"
            onClick={() => {
              if (conceptStep < 4) setConceptStep((s) => s + 1);
            }}
            className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center cursor-pointer"
          >
            {/* Left Open Canvas: Animated 2 cm Square */}
            <div className="col-span-6 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 300 264"
                className="w-full max-w-[440px] max-h-[360px] h-auto"
                aria-label="Square with 2 cm on each of its 4 sides"
              >
                {/* Soft inner square fill */}
                <rect
                  x="70"
                  y="52"
                  width="160"
                  height="160"
                  rx="4"
                  fill={conceptStep === 4 ? '#DCFCE7' : '#EFF6FF'}
                  fillOpacity="0.85"
                />

                {/* Step 0 & 1: Animated continuous border drawing */}
                {conceptStep <= 1 && (
                  <rect
                    x="70"
                    y="52"
                    width="160"
                    height="160"
                    rx="4"
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="7"
                    strokeLinejoin="round"
                    className="animate-draw-border"
                  />
                )}

                {/* Step 2, 3, 4: 4 distinct colour-coded sides */}
                {conceptStep >= 2 && (
                  <g strokeWidth="8" strokeLinecap="round">
                    <line
                      x1="70"
                      y1="52"
                      x2="230"
                      y2="52"
                      stroke={conceptStep === 4 ? '#16A34A' : SQUARE_SIDE_COLORS[0].color}
                    />
                    <line
                      x1="230"
                      y1="52"
                      x2="230"
                      y2="212"
                      stroke={conceptStep === 4 ? '#16A34A' : SQUARE_SIDE_COLORS[1].color}
                    />
                    <line
                      x1="230"
                      y1="212"
                      x2="70"
                      y2="212"
                      stroke={conceptStep === 4 ? '#16A34A' : SQUARE_SIDE_COLORS[2].color}
                    />
                    <line
                      x1="70"
                      y1="212"
                      x2="70"
                      y2="52"
                      stroke={conceptStep === 4 ? '#16A34A' : SQUARE_SIDE_COLORS[3].color}
                    />
                  </g>
                )}

                {/* Corner dots */}
                {[
                  [70, 52],
                  [230, 52],
                  [230, 212],
                  [70, 212],
                ].map(([cx, cy], idx) => (
                  <circle key={idx} cx={cx} cy={cy} r="5.5" fill="#1E293B" stroke="#FFFFFF" strokeWidth="2" />
                ))}

                {/* Step 1: Question marks on the 4 edges */}
                {conceptStep === 1 && (
                  <g fontSize="16" fontWeight="700" fill="#2563EB" textAnchor="middle">
                    <text x="150" y="34">?</text>
                    <text x="252" y="138">?</text>
                    <text x="150" y="242">?</text>
                    <text x="48" y="138">?</text>
                  </g>
                )}

                {/* Step 0 & Step 2+: Side lengths (2 cm) */}
                {(conceptStep === 0 || conceptStep >= 2) && (
                  <g fontSize="17" fontWeight="700" textAnchor="middle">
                    <text
                      x="150"
                      y="34"
                      fill={conceptStep >= 3 ? '#2563EB' : '#1E293B'}
                    >
                      {conceptStep === 2 ? 'Side 1 · 2 cm' : '2 cm'}
                    </text>
                    <text
                      x="262"
                      y="138"
                      fill={conceptStep >= 3 ? '#16A34A' : '#1E293B'}
                    >
                      {conceptStep === 2 ? 'Side 2' : '2 cm'}
                    </text>
                    {conceptStep === 2 && (
                      <text x="262" y="156" fontSize="14" fontWeight="700" fill="#16A34A">
                        2 cm
                      </text>
                    )}
                    <text
                      x="150"
                      y="242"
                      fill={conceptStep >= 3 ? '#D97706' : '#1E293B'}
                    >
                      {conceptStep === 2 ? 'Side 3 · 2 cm' : '2 cm'}
                    </text>
                    <text
                      x="38"
                      y="138"
                      fill={conceptStep >= 3 ? '#E11D48' : '#1E293B'}
                    >
                      {conceptStep === 2 ? 'Side 4' : '2 cm'}
                    </text>
                    {conceptStep === 2 && (
                      <text x="38" y="156" fontSize="14" fontWeight="700" fill="#E11D48">
                        2 cm
                      </text>
                    )}
                  </g>
                )}

                {/* Center summary inside the square */}
                <text
                  x="150"
                  y="138"
                  textAnchor="middle"
                  fontSize={conceptStep === 4 ? '26' : '20'}
                  fontWeight="700"
                  fill={conceptStep === 4 ? '#15803D' : '#1E3A8A'}
                >
                  {conceptStep === 0
                    ? 'Square'
                    : conceptStep === 1
                    ? '? sides'
                    : conceptStep === 2
                    ? '4 sides'
                    : conceptStep === 3
                    ? '2 + 2 + 2 + 2'
                    : '8 cm'}
                </text>
              </svg>
            </div>

            {/* Right Open Teaching Panel: Clean Big Typography */}
            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-10">
              {conceptStep === 0 && (
                <div key="step-0" className="space-y-4 animate-step-in">
                  <h2 className="text-[40px] font-bold text-slate-900 leading-tight">
                    What is <span className="text-blue-600">Perimeter</span>?
                  </h2>
                  <p className="text-[24px] font-medium text-slate-700 leading-relaxed">
                    Perimeter means the <strong className="text-slate-900">total length of all sides</strong> of a shape.
                  </p>
                </div>
              )}

              {conceptStep === 1 && (
                <div key="step-1" className="space-y-3 animate-step-in">
                  <h2 className="text-[36px] font-bold text-slate-900 leading-snug">
                    How many total sides does this square box have?
                  </h2>
                </div>
              )}

              {conceptStep === 2 && (
                <div key="step-2" className="space-y-4 animate-step-in">
                  <div className="text-[54px] font-bold text-emerald-600 leading-none tabular-nums">
                    4 Sides
                  </div>
                  <h2 className="text-[30px] font-semibold text-slate-900 leading-snug pt-2">
                    Now, what is the length of each side?
                  </h2>
                  <div className="text-[30px] font-bold text-blue-600 tabular-nums">
                    2 cm each
                  </div>
                </div>
              )}

              {conceptStep === 3 && (
                <div key="step-3" className="space-y-5 animate-step-in">
                  <div className="text-[54px] font-bold leading-none tabular-nums tracking-tight">
                    <span className="text-blue-600">2</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-emerald-600">2</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-amber-600">2</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-rose-600">2</span>
                  </div>
                  <h2 className="text-[32px] font-bold text-slate-900 leading-snug">
                    Now, what is the perimeter of this square?
                  </h2>
                </div>
              )}

              {conceptStep === 4 && (
                <div key="step-4" className="space-y-3 animate-step-in">
                  <div className="text-[50px] font-bold leading-tight tabular-nums tracking-tight text-slate-900">
                    2 + 2 + 2 + 2 = <span className="text-emerald-600">8 cm</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={conceptStep}
            total={5}
            completedFlags={[
              conceptStep > 0,
              conceptStep > 1,
              conceptStep > 2,
              conceptStep > 3,
              conceptStep === 4,
            ]}
            onSelect={(idx) => setConceptStep(idx)}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <QuestionHeader>
            {slide === 3
              ? "Preetha and Adrit's grandmother made a quilt cover using old clothes. Now she wants to decorate it with lace. Tick the lace option that would cover the entire border of the quilt."
              : 'She decides to use two different coloured laces. How much lace of each kind will be needed to cover the entire border? Recall that the length of the border of a shape is called its perimeter.'}
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* Open Canvas SVG */}
            <div className="col-span-7 flex flex-col items-center justify-center gap-2">
              <div className="w-full max-w-[530px] flex items-center justify-between text-sm font-semibold text-slate-700 tabular-nums">
                <span>15 units × 10 units Quilt</span>
                {slide === 3 && quiltStep === 0 ? (
                  <span className="text-blue-700">Border length = ? units</span>
                ) : slide === 3 && quiltStep === 1 ? (
                  <span className="text-amber-700">15 + 10 + 15 + 10 = ?</span>
                ) : (
                  <span className="text-emerald-700">15 + 10 + 15 + 10 = 50 units</span>
                )}
              </div>

              <svg
                viewBox="0 0 380 274"
                className="w-full max-w-[520px] max-h-[325px] h-auto"
                aria-label="15 by 10 patchwork quilt with lace border"
              >
                {Array.from({ length: 10 }).map((_, r) =>
                  Array.from({ length: 15 }).map((__, c) => {
                    const colors = ['#FDE047', '#FB7185', '#4ADE80', '#FBBF24', '#38BDF8'];
                    const fill = colors[(r * 3 + c) % colors.length];
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={40 + c * 20}
                        y={36 + r * 20}
                        width="20"
                        height="20"
                        fill={fill}
                        fillOpacity="0.72"
                        stroke="#FFFFFF"
                        strokeWidth="1"
                      />
                    );
                  })
                )}
                <rect
                  x="40"
                  y="36"
                  width="300"
                  height="200"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                {renderPerimeterOverlay()}
                <text
                  x="190"
                  y="22"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill={slide === 3 && quiltStep === 1 ? '#2563EB' : '#1E293B'}
                >
                  15 units
                </text>
                <text
                  x="190"
                  y="258"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill={slide === 3 && quiltStep === 1 ? '#D97706' : '#1E293B'}
                >
                  15 units
                </text>
                <text
                  x="20"
                  y="138"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill={slide === 3 && quiltStep === 1 ? '#E11D48' : '#1E293B'}
                >
                  10
                </text>
                <text
                  x="360"
                  y="138"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill={slide === 3 && quiltStep === 1 ? '#16A34A' : '#1E293B'}
                >
                  10
                </text>
              </svg>

              <p className="text-sm font-medium text-slate-600 text-center tabular-nums">
                {slide === 3
                  ? quiltStep === 0
                    ? 'Notice the 4 outer edges of Grandmother’s quilt: 15, 10, 15, and 10.'
                    : quiltStep === 1
                    ? 'Each colour highlights one edge of the quilt border.'
                    : pickedRoll === null
                    ? 'Select a lace roll on the right to wrap it around the 50-unit border.'
                    : pickedRoll === 'green'
                    ? '50 units wraps all 4 sides cleanly with 0 gap.'
                    : `${wrapLength} units wrapped — ${50 - wrapLength} units left uncovered!`
                  : splitSpec
                  ? splitSpec.detail
                  : 'Select two lace lengths whose sum equals 50 units.'}
              </p>
            </div>

            {/* Right Panel */}
            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              {slide === 3 ? (
                quiltStep === 0 ? (
                  <div
                    key="q-step-0"
                    onClick={() => setQuiltStep(1)}
                    className="space-y-3 animate-step-in cursor-pointer"
                  >
                    <h2 className="text-[32px] font-bold text-slate-900 leading-snug">
                      How long is the quilt&apos;s border?
                    </h2>
                  </div>
                ) : quiltStep === 1 ? (
                  <div
                    key="q-step-1"
                    onClick={() => setQuiltStep(2)}
                    className="space-y-4 animate-step-in cursor-pointer"
                  >
                    <div className="text-[40px] font-bold leading-tight tabular-nums">
                      <span className="text-blue-600">15</span>
                      <span className="text-slate-400 mx-1.5">+</span>
                      <span className="text-emerald-600">10</span>
                      <span className="text-slate-400 mx-1.5">+</span>
                      <span className="text-amber-600">15</span>
                      <span className="text-slate-400 mx-1.5">+</span>
                      <span className="text-rose-600">10</span>
                    </div>
                    <h2 className="text-[26px] font-bold text-slate-900 leading-snug">
                      What is the total border length?
                    </h2>
                  </div>
                ) : (
                  <div key="q-step-2" className="space-y-3 animate-step-in">
                    <div className="text-[22px] font-bold text-slate-900 tabular-nums">
                      15 + 10 + 15 + 10 = <span className="text-emerald-600">50 units</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-700">
                      Tick the lace roll that covers the entire 50-unit border:
                    </p>
                    {LACE_ROLLS.map((roll) => {
                      const selected = pickedRoll === roll.id;
                      const ok = roll.id === 'green';
                      return (
                        <button
                          key={roll.id}
                          type="button"
                          onClick={() => {
                            setPickedRoll(roll.id);
                            if (ok) setWrongMsg('');
                            else
                              setWrongMsg(
                                `${roll.label} (${roll.length} units) leaves ${50 - roll.length} units uncovered.`
                              );
                          }}
                          className={`w-full min-h-[56px] px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                            selected && ok
                              ? 'bg-emerald-100/90 border-emerald-500 text-emerald-950'
                              : selected && !ok
                              ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : 'bg-white/75 border-slate-200 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="w-6 h-6 rounded-full border-2 border-white shrink-0"
                              style={{ backgroundColor: roll.color }}
                            />
                            <div className="text-left">
                              <div className="font-semibold text-base text-slate-900">{roll.label}</div>
                              <div className="text-xs text-slate-600 tabular-nums">{roll.length} units</div>
                            </div>
                          </div>
                          {selected && ok && <CheckCircle2 className="text-emerald-700 shrink-0" size={20} />}
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div className="text-lg font-semibold text-slate-900 tabular-nums">
                    Total Perimeter = <span className="text-emerald-700">50 units</span>. Pick two laces that add to 50:
                  </div>
                  {TWO_COLOUR_SPLITS.map((sp) => {
                    const selected = pickedSplit === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          setPickedSplit(sp.id);
                          if (sp.correct) setWrongMsg('');
                          else
                            setWrongMsg('40 + 25 = 65 units — that is 15 units longer than the 50-unit border.');
                        }}
                        className={`w-full min-h-[58px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          selected && sp.correct
                            ? 'bg-emerald-100/90 border-emerald-500 text-emerald-950'
                            : selected && !sp.correct
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-white/75 border-slate-200 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-base tabular-nums text-slate-900">{sp.label}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{sp.detail}</div>
                        </div>
                        {selected && sp.correct && <CheckCircle2 className="text-emerald-700 shrink-0" size={20} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {slide === 3 && (
            <StepDots
              current={quiltStep}
              total={3}
              completedFlags={[quiltStep > 0, quiltStep > 1, singleDone]}
              onSelect={(idx) => {
                setQuiltStep(idx);
                setWrongMsg('');
              }}
            />
          )}
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : (slide === 2 && conceptDone) || (slide === 3 && singleDone) || (slide === 4 && twoDone)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && conceptDone) || (slide === 3 && singleDone) || (slide === 4 && twoDone)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'What is Perimeter?'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? conceptStep === 0
              ? 'Total length of all sides.'
              : conceptStep === 1
              ? 'Count the sides.'
              : conceptStep === 2
              ? '4 sides × 2 cm.'
              : conceptStep === 3
              ? '2 + 2 + 2 + 2 = ?'
              : 'Perimeter = 8 cm!'
            : slide === 3
            ? quiltStep === 0
              ? 'Find the border length.'
              : quiltStep === 1
              ? '15 + 10 + 15 + 10 = ?'
              : singleDone
              ? 'Green lace (50 units) covers the full border!'
              : 'Tick the matching lace roll.'
            : twoDone
            ? '50 units covered with two laces!'
            : 'Choose a pair adding up to 50 units.'
        }
        canPrev={slide > 1}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? "Let's Learn"
            : slide === 2
            ? conceptStep < 4
              ? 'Next Step'
              : "Grandmother's Quilt"
            : slide === 3
            ? quiltStep < 2
              ? 'Next Step'
              : 'Next Part'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
