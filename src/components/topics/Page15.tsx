import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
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
  { id: 2, label: 'Q4 · Field' },
  { id: 3, label: 'Q5 · Garden' },
  { id: 4, label: 'Q6 · Figure' },
];

type FieldPartKey = 'tl' | 'tr' | 'bl' | 'br';

const FIELD_PARTS: Array<{
  key: FieldPartKey;
  expr: string;
  val: number;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  text: string;
}> = [
  { key: 'tl', expr: '40 × 30', val: 1200, x: 58, y: 34, w: 200, h: 112, fill: '#D1FAE5', stroke: '#059669', text: '#065F46' },
  { key: 'tr', expr: '2 × 30', val: 60, x: 258, y: 34, w: 52, h: 112, fill: '#ECFCCB', stroke: '#65A30D', text: '#3F6212' },
  { key: 'bl', expr: '40 × 4', val: 160, x: 58, y: 146, w: 200, h: 46, fill: '#CCFBF1', stroke: '#0D9488', text: '#115E59' },
  { key: 'br', expr: '2 × 4', val: 8, x: 258, y: 146, w: 52, h: 46, fill: '#FEF3C7', stroke: '#D97706', text: '#92400E' },
];

export const Page15: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Q4 interactive 4-part area model
  const [revealedParts, setRevealedParts] = useState<Record<FieldPartKey, boolean>>({
    tl: false,
    tr: false,
    bl: false,
    br: false,
  });
  const [q4AreaAns, setQ4AreaAns] = useState<number | null>(null);

  // Q5 row-by-row garden breadth explorer
  const [gardenBreadth, setGardenBreadth] = useState<number>(1);
  const [q5BreadthAns, setQ5BreadthAns] = useState<number | null>(null);

  // Q6 3-step composite figure (32 cm × (6 cm + 12 cm))
  const [splitQuilt, setSplitQuilt] = useState<boolean>(false);
  const [q6Step, setQ6Step] = useState<number>(0);
  const [q6TopAns, setQ6TopAns] = useState<number | null>(null);
  const [q6BotAns, setQ6BotAns] = useState<number | null>(null);
  const [q6TotalAns, setQ6TotalAns] = useState<number | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const q4Done = q4AreaAns === 1428;
  const q5Done = q5BreadthAns === 4;
  const q6Flags = [q6TopAns === 192, q6BotAns === 384, q6TotalAns === 576];
  const q6Done = q6Flags.every(Boolean);
  const allDone = q4Done && q5Done && q6Done;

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
    if (allDone) markCompleted('page-15');
  }, [allDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setRevealedParts({ tl: true, tr: true, bl: true, br: true });
      setQ4AreaAns(1428);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setGardenBreadth(4);
      setQ5BreadthAns(4);
      setWrongMsg('');
    } else if (slide === 4) {
      setShowClue(false);
      setShowAnswer(true);
      setSplitQuilt(true);
      setQ6TopAns(192);
      setQ6BotAns(384);
      setQ6TotalAns(576);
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
      setRevealedParts({ tl: false, tr: false, bl: false, br: false });
      setQ4AreaAns(null);
      setGardenBreadth(1);
      setQ5BreadthAns(null);
      setSplitQuilt(false);
      setQ6Step(0);
      setQ6TopAns(null);
      setQ6BotAns(null);
      setQ6TotalAns(null);
    } else if (slide === 2) {
      setRevealedParts({ tl: false, tr: false, bl: false, br: false });
      setQ4AreaAns(null);
    } else if (slide === 3) {
      setGardenBreadth(1);
      setQ5BreadthAns(null);
    } else if (slide === 4) {
      setSplitQuilt(false);
      setQ6Step(0);
      setQ6TopAns(null);
      setQ6BotAns(null);
      setQ6TotalAns(null);
    }
  };

  const handleNext = () => {
    if (slide === 4 && q6Step < 2) {
      setQ6Step((s) => s + 1);
      setWrongMsg('');
    } else if (slide < 4) {
      goToSlide(slide + 1);
    } else {
      markCompleted('page-15');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 4 && q6Step > 0) {
      setQ6Step((s) => s - 1);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const completedSlides: number[] = [];
  if (q4Done) completedSlides.push(2);
  if (q5Done) completedSlides.push(3);
  if (q6Done) completedSlides.push(4);

  const currentSlideDone =
    slide === 2 ? q4Done : slide === 3 ? q5Done : slide === 4 ? q6Done : true;

  const openFieldParts = FIELD_PARTS.filter((p) => revealedParts[p.key]);

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={slide === 1 ? 'Intro' : slide === 4 ? `Q6 · Step ${q6Step + 1}` : `Q${slide + 2}`}
        subtitle={
          slide === 1
            ? 'Word Problems & Composite Figure'
            : slide === 2
            ? '42 m × 34 m Rectangular Field'
            : slide === 3
            ? '64 sq m Rectangular Garden'
            : 'Find the area of the marked figure'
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
            ? 'Click each of the 4 boxes inside the field to find 40×30, 2×30, 40×4, and 2×4, then add all four values.'
            : slide === 3
            ? 'Tap + to add rows of 16 sq m until the total area reaches 64 sq m (or divide 64 ÷ 16).'
            : q6Step === 0
            ? 'The top section is 32 cm wide and 6 cm tall.'
            : q6Step === 1
            ? 'The bottom section is 32 cm wide and 12 cm tall.'
            : 'Add Top (192) + Bottom (384), or multiply 32 × (6 + 12) = 32 × 18!'
        }
        answerText={
          slide === 2
            ? 'Q4: 1,200 + 60 + 160 + 8 = 1,428 sq m.'
            : slide === 3
            ? 'Q5: 64 ÷ 16 = 4, so Breadth = 4 m.'
            : 'Q6: Top = 192 sq cm, Bottom = 384 sq cm, Total = 576 sq cm.'
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 180 136" className="w-48 h-auto" aria-hidden="true">
              <rect x="20" y="18" width="140" height="34" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
              <line x1="16" y1="52" x2="164" y2="52" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 4" />
              <rect x="20" y="52" width="140" height="60" fill="#FDBA74" stroke="#9A3412" strokeWidth="2" />
              <text x="90" y="128" textAnchor="middle" fontSize="12" fontWeight="700" fill="#166534">
                Solve Q4, Q5 &amp; Q6
              </text>
            </svg>
          }
          headline={
            <>
              Field Area, Missing Side &amp; <span className="text-emerald-700">Split Figure</span>
            </>
          }
          body="Break big multiplication into 4 easy parts, find a missing side from area, and solve a marked figure step by step!"
        />
      ) : slide === 2 ? (
        /* Q4: 42 m × 34 m Rectangular Field */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            4. Find the area of a rectangular field whose length is 42 m and breadth is 34 m.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-7 items-center"
          >
            <div className="col-span-7 flex flex-col gap-2.5 items-center">
              <svg
                viewBox="0 0 336 212"
                className="w-full max-w-[500px] max-h-[285px] h-auto select-none"
                aria-label="42 m by 34 m 4-part area model"
              >
                <text x="158" y="22" textAnchor="middle" fontSize="14" fontWeight="700" fill="#065F46">
                  40 m
                </text>
                <text x="284" y="22" textAnchor="middle" fontSize="14" fontWeight="700" fill="#3F6212">
                  + 2 m
                </text>
                <text x="28" y="94" textAnchor="middle" fontSize="14" fontWeight="700" fill="#065F46">
                  30 m
                </text>
                <text x="28" y="173" textAnchor="middle" fontSize="14" fontWeight="700" fill="#115E59">
                  + 4 m
                </text>

                {FIELD_PARTS.map((p) => {
                  const open = revealedParts[p.key];
                  return (
                    <g
                      key={p.key}
                      onClick={() =>
                        setRevealedParts((prev) => ({ ...prev, [p.key]: !prev[p.key] }))
                      }
                      className="cursor-pointer"
                    >
                      <rect
                        x={p.x}
                        y={p.y}
                        width={p.w}
                        height={p.h}
                        fill={p.fill}
                        fillOpacity={open ? 0.96 : 0.48}
                        stroke={p.stroke}
                        strokeWidth="2.2"
                      />
                      <text
                        x={p.x + p.w / 2}
                        y={p.y + p.h / 2 + (open ? -4 : 5)}
                        textAnchor="middle"
                        fontSize={p.key === 'br' ? '11' : '13'}
                        fontWeight="700"
                        fill={p.text}
                        className="pointer-events-none"
                      >
                        {p.expr}
                      </text>
                      {open && (
                        <text
                          x={p.x + p.w / 2}
                          y={p.y + p.h / 2 + 13}
                          textAnchor="middle"
                          fontSize={p.key === 'br' ? '12' : '14'}
                          fontWeight="700"
                          fill={p.text}
                          className="pointer-events-none"
                        >
                          = {p.val.toLocaleString()}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              <div className="text-sm font-semibold text-slate-700 tabular-nums">
                {openFieldParts.length === 0
                  ? 'Click each box inside the field to see (40 + 2) × (30 + 4)'
                  : openFieldParts.length < 4
                  ? `Parts revealed: ${openFieldParts.map((p) => p.val.toLocaleString()).join(' + ')}`
                  : 'Add all 4 parts: 1,200 + 60 + 160 + 8 = ?'}
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                  What is the area of the 42 m × 34 m field?
                </h2>
                <p className="text-base text-slate-600">
                  Area = Length × Breadth
                </p>
              </div>

              <div className="space-y-2.5">
                {[1268, 1428, 1520].map((n) => {
                  const isRight = q4AreaAns === n && n === 1428;
                  const isWrong = q4AreaAns === n && n !== 1428;
                  const isShaking = shakeKey === `q4-${n}`;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setQ4AreaAns(n);
                        if (n === 1428) {
                          setRevealedParts({ tl: true, tr: true, bl: true, br: true });
                          setWrongMsg('');
                        } else {
                          triggerVibrate(
                            `q4-${n}`,
                            'Click all 4 boxes and add them: 1,200 + 60 + 160 + 8 = 1,428 sq m!'
                          );
                        }
                      }}
                      className={`w-full min-h-[58px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                        isShaking ? 'animate-vibrate ' : ''
                      }${
                        isRight
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : isWrong
                          ? 'bg-rose-100 border-rose-500 text-rose-900'
                          : 'bg-white border-slate-200 text-slate-900 hover:bg-emerald-50 hover:border-emerald-400'
                      }`}
                    >
                      <span>{n.toLocaleString()} sq m</span>
                      {isRight && <CheckCircle2 size={18} />}
                    </button>
                  );
                })}
              </div>

              {q4Done && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                    <CheckCircle2 size={18} />
                    <span>Area = Length × Breadth</span>
                  </div>
                  <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                    42 m × 34 m = 1,200 + 60 + 160 + 8 = 1,428 sq m
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : slide === 3 ? (
        /* Q5: 64 sq m Rectangular Garden (Length 16 m, find Breadth) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            5. The area of a rectangular garden is 64 square m and its length is 16 m. What is its breadth?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-7 items-center"
          >
            <div className="col-span-7 flex flex-col gap-3 items-center">
              <div className="w-full max-w-[520px] flex items-center justify-between text-base font-semibold tabular-nums">
                <span className="text-slate-900">
                  Length = 16 m · Breadth = {gardenBreadth} m
                </span>
                <span className={16 * gardenBreadth === 64 ? 'text-emerald-700' : 'text-amber-700'}>
                  Area = {16 * gardenBreadth} sq m
                </span>
              </div>

              <svg
                viewBox="0 0 410 176"
                className="w-full max-w-[550px] max-h-[250px] h-auto select-none"
                aria-label="16 m long garden growing row by row"
              >
                {Array.from({ length: gardenBreadth }).map((_, r) => (
                  <g key={`gr-${r}`}>
                    {Array.from({ length: 16 }).map((__, c) => (
                      <rect
                        key={`${r}-${c}`}
                        x={44 + c * 20}
                        y={28 + r * 20}
                        width="20"
                        height="20"
                        fill={16 * gardenBreadth === 64 ? '#4ADE80' : '#FDE68A'}
                        stroke="#15803D"
                        strokeWidth="1"
                      />
                    ))}
                    <text
                      x="372"
                      y={28 + r * 20 + 14}
                      fontSize="12"
                      fontWeight="700"
                      fill="#166534"
                    >
                      {(r + 1) * 16}
                    </text>
                  </g>
                ))}
                <text x="204" y="18" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#065F46">
                  Length = 16 m (16 sq m per row)
                </text>
                <text
                  x="22"
                  y={28 + (gardenBreadth * 20) / 2 + 4}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="700"
                  fill="#065F46"
                >
                  {gardenBreadth} m
                </text>
              </svg>

              <div className="flex items-center justify-center gap-3 pt-1">
                <span className="text-sm font-semibold text-slate-700">Test Breadth (Rows):</span>
                <button
                  type="button"
                  onClick={() => setGardenBreadth((b) => Math.max(1, b - 1))}
                  className="w-9 h-9 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                  aria-label="Decrease garden breadth"
                >
                  <Minus size={15} />
                </button>
                <span className="w-12 text-center text-base font-bold tabular-nums">{gardenBreadth} m</span>
                <button
                  type="button"
                  onClick={() => setGardenBreadth((b) => Math.min(6, b + 1))}
                  className="w-9 h-9 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                  aria-label="Increase garden breadth"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold text-slate-900 leading-snug">
                  What is the breadth of the 64 sq m garden?
                </h2>
                <p className="text-base text-slate-600 tabular-nums">
                  16 × Breadth = 64 sq m
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[3, 4, 6].map((n) => {
                  const isRight = q5BreadthAns === n && n === 4;
                  const isWrong = q5BreadthAns === n && n !== 4;
                  const isShaking = shakeKey === `q5-${n}`;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setGardenBreadth(n);
                        setQ5BreadthAns(n);
                        if (n === 4) setWrongMsg('');
                        else
                          triggerVibrate(
                            `q5-${n}`,
                            `16 × ${n} = ${16 * n} sq m! Add rows until Area equals 64 sq m.`
                          );
                      }}
                      className={`min-h-[64px] rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                        isShaking ? 'animate-vibrate ' : ''
                      }${
                        isRight
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : isWrong
                          ? 'bg-rose-100 border-rose-500 text-rose-900'
                          : 'bg-white border-slate-200 text-slate-900 hover:bg-emerald-50 hover:border-emerald-400'
                      }`}
                    >
                      {n} m
                    </button>
                  );
                })}
              </div>

              {q5Done && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                    <CheckCircle2 size={18} />
                    <span>Breadth = Area ÷ Length</span>
                  </div>
                  <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                    64 sq m ÷ 16 m = 4 m (4 rows of 16)
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Q6: Exact NCERT Page 153 Composite Figure (32 cm wide, 6 cm top + 12 cm bottom) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            6. Find the area of the following figure with the dimensions as marked in the figure.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-7 items-center"
          >
            <div className="col-span-7 flex flex-col gap-2.5 items-center">
              <svg
                viewBox="0 0 380 228"
                className="w-full max-w-[520px] max-h-[285px] h-auto select-none"
                aria-label="Marked composite rectangle 32 cm wide, 6 cm top and 12 cm bottom"
              >
                {/* Top 32 cm double arrow */}
                <line x1="66" y1="22" x2="322" y2="22" stroke="#1E293B" strokeWidth="1.8" />
                <polygon points="66,22 74,18 74,26" fill="#1E293B" />
                <polygon points="322,22 314,18 314,26" fill="#1E293B" />
                <text x="194" y="15" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
                  32 cm
                </text>

                {/* Top band (32 cm × 6 cm) — click directly to separate/join */}
                <g
                  transform={`translate(0 ${splitQuilt ? -6 : 0})`}
                  onClick={() => setSplitQuilt((s) => !s)}
                  className="cursor-pointer"
                >
                  <rect
                    x="66"
                    y="38"
                    width="256"
                    height="48"
                    fill="#FDE68A"
                    fillOpacity={q6Step === 1 ? 0.35 : 0.96}
                    stroke="#B45309"
                    strokeWidth={q6Step === 0 ? '2.8' : '2'}
                  />
                  {/* Left 6 cm vertical arrow matching book */}
                  <line x1="50" y1="38" x2="50" y2="86" stroke="#1E293B" strokeWidth="1.6" />
                  <polygon points="50,38 46,45 54,45" fill="#1E293B" />
                  <polygon points="50,86 46,79 54,79" fill="#1E293B" />
                  <text x="42" y="67" textAnchor="end" fontSize="13.5" fontWeight="700" fill="#78350F">
                    6 cm
                  </text>

                  <text x="194" y="67" textAnchor="middle" fontSize="14" fontWeight="700" fill="#78350F">
                    {q6TopAns === 192 ? 'Top: 32 × 6 = 192 sq cm' : 'Top Part (32 cm × 6 cm)'}
                  </text>
                </g>

                {/* Horizontal & vertical dotted textbook lines */}
                {!splitQuilt && (
                  <g className="pointer-events-none">
                    <line x1="66" y1="86" x2="322" y2="86" stroke="#DC2626" strokeWidth="2.4" strokeDasharray="6 4" />
                    <line x1="130" y1="86" x2="130" y2="182" stroke="#64748B" strokeWidth="1.2" strokeDasharray="3 3" />
                    <line x1="258" y1="38" x2="258" y2="182" stroke="#64748B" strokeWidth="1.2" strokeDasharray="3 3" />
                  </g>
                )}

                {/* Bottom band (32 cm × 12 cm) — click directly to separate/join */}
                <g
                  transform={`translate(0 ${splitQuilt ? 14 : 0})`}
                  onClick={() => setSplitQuilt((s) => !s)}
                  className="cursor-pointer"
                >
                  <rect
                    x="66"
                    y="86"
                    width="256"
                    height="96"
                    fill="#FDBA74"
                    fillOpacity={q6Step === 0 ? 0.35 : 0.96}
                    stroke="#9A3412"
                    strokeWidth={q6Step === 1 ? '2.8' : '2'}
                  />
                  {/* Left 12 cm vertical arrow */}
                  <line x1="50" y1="86" x2="50" y2="182" stroke="#1E293B" strokeWidth="1.6" />
                  <polygon points="50,86 46,93 54,93" fill="#1E293B" />
                  <polygon points="50,182 46,175 54,175" fill="#1E293B" />
                  <text x="42" y="139" textAnchor="end" fontSize="13.5" fontWeight="700" fill="#7C2D12">
                    12 cm
                  </text>

                  <text x="194" y="139" textAnchor="middle" fontSize="14" fontWeight="700" fill="#7C2D12">
                    {q6BotAns === 384 ? 'Bottom: 32 × 12 = 384 sq cm' : 'Bottom Part (32 cm × 12 cm)'}
                  </text>
                </g>
              </svg>

              <div className="text-sm font-semibold text-slate-600">
                Click the top or bottom band to {splitQuilt ? 'join along the dotted line' : 'split along the dotted line'}
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-center gap-4 border-l border-slate-200 pl-8">
              {q6Step === 0 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-slate-900 tabular-nums">
                      1. Area of Top part (32 cm × 6 cm):
                    </h2>
                    <p className="text-base text-slate-600">
                      Multiply 30 × 6 and 2 × 6, then add!
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {[160, 192, 212].map((n) => {
                      const isRight = q6TopAns === n && n === 192;
                      const isWrong = q6TopAns === n && n !== 192;
                      const isShaking = shakeKey === `q6t-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setSplitQuilt(true);
                            setQ6TopAns(n);
                            if (n === 192) setWrongMsg('');
                            else
                              triggerVibrate(
                                `q6t-${n}`,
                                '30 × 6 = 180 and 2 × 6 = 12, so 180 + 12 = 192 sq cm!'
                              );
                          }}
                          className={`w-full min-h-[56px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-amber-50 hover:border-amber-400'
                          }`}
                        >
                          <span>{n} sq cm</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {q6Step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-slate-900 tabular-nums">
                      2. Area of Bottom part (32 cm × 12 cm):
                    </h2>
                    <p className="text-base text-slate-600">
                      12 cm is double of 6 cm!
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {[348, 384, 412].map((n) => {
                      const isRight = q6BotAns === n && n === 384;
                      const isWrong = q6BotAns === n && n !== 384;
                      const isShaking = shakeKey === `q6b-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setSplitQuilt(true);
                            setQ6BotAns(n);
                            if (n === 384) setWrongMsg('');
                            else
                              triggerVibrate(
                                `q6b-${n}`,
                                'Double of 192 (or 32 × 10 + 32 × 2 = 320 + 64) = 384 sq cm!'
                              );
                          }}
                          className={`w-full min-h-[56px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-orange-50 hover:border-orange-400'
                          }`}
                        >
                          <span>{n} sq cm</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {q6Step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-slate-900 tabular-nums">
                      3. Total area of the whole figure:
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Add Top (192) + Bottom (384), or multiply 32 × 18
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {[480, 576, 612].map((n) => {
                      const isRight = q6TotalAns === n && n === 576;
                      const isWrong = q6TotalAns === n && n !== 576;
                      const isShaking = shakeKey === `q6-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setSplitQuilt(false);
                            setQ6TotalAns(n);
                            if (n === 576) setWrongMsg('');
                            else
                              triggerVibrate(
                                `q6-${n}`,
                                'Add Top + Bottom: 192 + 384 = 576 sq cm!'
                              );
                          }}
                          className={`w-full min-h-[56px] px-4 rounded-xl border-2 font-bold text-lg cursor-pointer flex items-center justify-between tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-emerald-50 hover:border-emerald-400'
                          }`}
                        >
                          <span>{n} sq cm</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                  {q6TotalAns === 576 && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-800 tabular-nums">
                      192 + 384 = 576 sq cm (same as 32 cm × 18 cm!)
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={q6Step}
            total={3}
            completedFlags={q6Flags}
            onSelect={(i) => {
              setQ6Step(i);
              setWrongMsg('');
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={wrongMsg ? 'sad' : currentSlideDone ? 'dance' : 'curious'}
        tone={wrongMsg ? 'error' : currentSlideDone ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Start Activity to solve Q4, Q5, and Q6.'
            : wrongMsg
            ? wrongMsg
            : currentSlideDone
            ? slide === 2
              ? 'Solved! 42 m × 34 m = 1,428 sq m.'
              : slide === 3
              ? 'Solved! 4 rows of 16 m make 64 sq m.'
              : 'Solved! Top (192) + Bottom (384) = 576 sq cm.'
            : slide === 2
            ? 'Click each box of the field to multiply, then add the 4 parts.'
            : slide === 3
            ? 'Tap + to add rows until the garden area reaches 64 sq m.'
            : 'Solve Top (32 × 6), Bottom (32 × 12), and Total area step by step.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 4 && q6Step < 2
            ? 'Next Step'
            : slide < 4
            ? 'Next Slide'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
