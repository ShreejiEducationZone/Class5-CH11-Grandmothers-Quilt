import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  OpenIntroCanvas,
  QUILT_ART,
  QuestionHeader,
  SlideMeta,
  StepDots,
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'Garden A vs B' },
];

export const Page5: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [step, setStep] = useState<number>(0);

  // Interactive tap-to-count cells inside Garden A and Garden B
  const [countedA, setCountedA] = useState<string[]>([]);
  const [countedB, setCountedB] = useState<string[]>([]);

  const [ansA, setAnsA] = useState<number | null>(null);
  const [ansB, setAnsB] = useState<number | null>(null);
  const [biggerGarden, setBiggerGarden] = useState<'A' | 'B' | 'same' | null>(null);
  const [showFence, setShowFence] = useState<boolean>(false);

  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const stepDone = [ansA === 10, ansB === 12, biggerGarden === 'B'];
  const slide2Done = stepDone.every(Boolean);
  const completedSlides = slide2Done ? [2] : [];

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
    if (slide2Done) markCompleted('page-5');
  }, [slide2Done, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setAnsA(10);
      setAnsB(12);
      setBiggerGarden('B');
      setShowFence(true);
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
    setCountedB([]);
    setAnsA(null);
    setAnsB(null);
    setBiggerGarden(null);
    setShowFence(false);
    if (slide === 1) {
      setVisitedSlides([1]);
    }
  };

  const handleNext = () => {
    if (slide === 1) goToSlide(2);
    else if (step < 2) {
      setStep((s) => s + 1);
      setWrongMsg('');
    } else {
      markCompleted('page-5');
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

  const toggleGardenCell = (garden: 'A' | 'B', key: string) => {
    setWrongMsg('');
    if (garden === 'A') {
      setCountedA((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    } else {
      setCountedB((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    }
  };

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={slide === 1 ? 'Intro' : `Q1 · Step ${step + 1}`}
        subtitle={
          slide === 1
            ? 'Comparing Garden A & Garden B'
            : 'Tap squares inside each garden to count'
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
        clueText="Tap every 1 cm square inside Garden A and Garden B to count 1, 2, 3... Then tap Compare Fences to check their outer borders."
        answerText="Area of Garden A = 10 cm sq · Area of Garden B = 12 cm sq · Garden B is larger even though both fences measure 14 cm."
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          image={QUILT_ART.quiltGarden}
          alt="Sunny Indian schoolyard with Garden A and Garden B vegetable beds"
          mood="happy"
          headline={
            <>
              Comparing <span className="text-emerald-700">Garden A &amp; Garden B</span>
            </>
          }
          body="Tap the 1 cm² soil squares inside Garden A and Garden B to count their areas, then compare their wooden fences!"
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            1. Compare the areas of the two gardens given below on the square grid. Share your observations.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* LEFT — Interactive Tap-to-Count Square Grid */}
            <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
              <div className="w-full max-w-[460px] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-lime-300 bg-lime-50 text-lime-900">
                    A: {countedA.length} counted
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-emerald-300 bg-emerald-50 text-emerald-900">
                    B: {countedB.length} counted
                  </span>
                  {(countedA.length > 0 || countedB.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCountedA([]);
                        setCountedB([]);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowFence((f) => !f)}
                  className={`px-3 py-1 rounded-full border text-sm font-semibold cursor-pointer transition-colors ${
                    showFence
                      ? 'bg-amber-100 border-amber-400 text-amber-950'
                      : 'bg-white/85 border-slate-300 text-slate-700 hover:bg-white'
                  }`}
                >
                  {showFence ? 'Fence: 14 cm each' : 'Compare Fences'}
                </button>
              </div>

              <svg
                viewBox="0 0 300 265"
                className="w-full max-w-[430px] max-h-[320px] h-auto"
                aria-label="Garden A and Garden B on a 1 cm square grid"
              >
                {Array.from({ length: 6 }).map((_, r) =>
                  Array.from({ length: 7 }).map((__, c) => {
                    const inA = c < 2 && r >= 1;
                    const inB = c >= 3 && r >= 1 && r <= 3;
                    const key = `${r}-${c}`;
                    const idxA = inA ? countedA.indexOf(key) : -1;
                    const idxB = inB ? countedB.indexOf(key) : -1;
                    const countedIdx = idxA !== -1 ? idxA : idxB;
                    const isCounted = countedIdx !== -1;

                    return (
                      <g
                        key={key}
                        onClick={() => {
                          if (inA) toggleGardenCell('A', key);
                          else if (inB) toggleGardenCell('B', key);
                        }}
                        className={inA || inB ? 'cursor-pointer' : ''}
                      >
                        <rect
                          x={15 + c * 38}
                          y={15 + r * 38}
                          width="38"
                          height="38"
                          fill={inA ? '#A3E635' : inB ? '#4ADE80' : '#FFFFFF'}
                          fillOpacity={
                            inA || inB ? (isCounted ? 0.96 : 0.65) : 1
                          }
                          stroke={isCounted ? '#14532D' : '#94A3B8'}
                          strokeWidth={isCounted ? '1.6' : '1.2'}
                        />
                        {isCounted && (
                          <text
                            x={15 + c * 38 + 19}
                            y={15 + r * 38 + 24}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fill="#052E16"
                            className="pointer-events-none"
                          >
                            {countedIdx + 1}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}

                <text x="34" y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                  1 cm
                </text>
                <text x="53" y="258" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E293B">
                  Garden A {ansA === 10 ? '(10 cm²)' : ''}
                </text>
                <text x="205" y="186" textAnchor="middle" fontSize="14" fontWeight="700" fill="#064E3B">
                  Garden B {ansB === 12 ? '(12 cm²)' : ''}
                </text>

                {showFence && (
                  <g fill="none" stroke="#B45309" strokeWidth="4" className="pointer-events-none">
                    <rect x="15" y="53" width="76" height="190" />
                    <rect x="129" y="53" width="152" height="114" />
                  </g>
                )}
              </svg>
            </div>

            {/* RIGHT — Spoiler-free Step Questions */}
            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              {step === 0 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    1. Count the squares inside Garden A. What is its area?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[8, 10, 12].map((n) => {
                      const isRight = ansA === n && n === 10;
                      const isWrong = ansA === n && n !== 10;
                      const isShaking = shakeKey === `a-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsA(n);
                            if (n === 10) setWrongMsg('');
                            else
                              triggerVibrate(
                                `a-${n}`,
                                'Tap the squares in Garden A to count: 2 columns × 5 rows = 10 cm sq!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n} cm sq
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    2. Count the squares inside Garden B. What is its area?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[10, 12, 14].map((n) => {
                      const isRight = ansB === n && n === 12;
                      const isWrong = ansB === n && n !== 12;
                      const isShaking = shakeKey === `b-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsB(n);
                            if (n === 12) setWrongMsg('');
                            else
                              triggerVibrate(
                                `b-${n}`,
                                'Tap the squares in Garden B to count: 4 columns × 3 rows = 12 cm sq!'
                              );
                          }}
                          className={`min-h-[60px] rounded-xl border font-semibold text-base cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n} cm sq
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    3. Both gardens have a 14 cm fence! Which garden holds a larger area?
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { id: 'A' as const, label: 'Garden A' },
                      { id: 'B' as const, label: 'Garden B' },
                      { id: 'same' as const, label: 'Both have the exact same area' },
                    ].map((opt) => {
                      const isRight = biggerGarden === opt.id && opt.id === 'B';
                      const isWrong = biggerGarden === opt.id && opt.id !== 'B';
                      const isShaking = shakeKey === `big-${opt.id}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setBiggerGarden(opt.id);
                            setShowFence(true);
                            if (opt.id === 'B') setWrongMsg('');
                            else
                              triggerVibrate(
                                `big-${opt.id}`,
                                'Even with the same 14 cm fence, Garden B holds 12 squares while Garden A holds 10!'
                              );
                          }}
                          className={`w-full min-h-[58px] px-4 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-between transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isRight && <CheckCircle2 size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={step}
            total={3}
            completedFlags={stepDone}
            onSelect={(i) => {
              setStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={wrongMsg ? 'sad' : slide2Done ? 'dance' : 'curious'}
        tone={wrongMsg ? 'error' : slide2Done ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Start Activity to compare Garden A and Garden B.'
            : wrongMsg
            ? wrongMsg
            : slide2Done
            ? 'Garden B (12 cm²) is larger than Garden A (10 cm²) despite the same 14 cm fence!'
            : 'Tap squares inside Garden A and Garden B to count their areas.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : step < 2 ? 'Next Step' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
