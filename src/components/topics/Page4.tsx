import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, GripHorizontal, RotateCcw, RotateCw } from 'lucide-react';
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
  { id: 2, label: 'Desk Tiles' },
  { id: 3, label: 'Shapes A, B, C' },
];

type DragKind = 'green' | 'red' | 'blue' | 'A' | 'B' | 'C';
type RedRot = 0 | 1 | 2 | 3;

interface RedPlacement {
  r: number;
  c: number;
  rot: RedRot;
}

interface DragState {
  kind: DragKind;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  moved: boolean;
  tappedCellKey?: string;
}

const SHAPE_DIMS: Record<
  'A' | 'B' | 'C',
  { cols: number; rows: number; fill: string; stroke: string; gridStroke: string; textFill: string }
> = {
  A: { cols: 3, rows: 4, fill: '#FDE047', stroke: '#CA8A04', gridStroke: '#A16207', textFill: '#713F12' },
  B: { cols: 2, rows: 4, fill: '#F9A8D4', stroke: '#DB2777', gridStroke: '#9D174D', textFill: '#831843' },
  C: { cols: 2, rows: 5, fill: '#C084FC', stroke: '#7E22CE', gridStroke: '#581C87', textFill: '#4C1D95' },
};

function getRedTrianglePoints(x: number, y: number, size: number, rot: RedRot): string {
  if (rot === 0) return `${x},${y} ${x + size},${y} ${x + size},${y + size}`; // Top-right
  if (rot === 1) return `${x + size},${y} ${x + size},${y + size} ${x},${y + size}`; // Bottom-right
  if (rot === 2) return `${x},${y} ${x + size},${y + size} ${x},${y + size}`; // Bottom-left
  return `${x},${y} ${x + size},${y} ${x},${y + size}`; // Top-left
}

/** Exact quarter-cell occupancy keys so two 3x3 triangles never overlap */
function getRedQuarters(p: RedPlacement): string[] {
  const quarters: string[] = [];
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const rr = p.r + dr;
      const cc = p.c + dc;
      if (p.rot === 0) {
        if (dc > dr) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-E`, `${rr}-${cc}-S`, `${rr}-${cc}-W`);
        else if (dc === dr) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-E`);
      } else if (p.rot === 2) {
        if (dr > dc) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-E`, `${rr}-${cc}-S`, `${rr}-${cc}-W`);
        else if (dr === dc) quarters.push(`${rr}-${cc}-S`, `${rr}-${cc}-W`);
      } else if (p.rot === 1) {
        if (dr + dc > 2) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-E`, `${rr}-${cc}-S`, `${rr}-${cc}-W`);
        else if (dr + dc === 2) quarters.push(`${rr}-${cc}-E`, `${rr}-${cc}-S`);
      } else {
        if (dr + dc < 2) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-E`, `${rr}-${cc}-S`, `${rr}-${cc}-W`);
        else if (dr + dc === 2) quarters.push(`${rr}-${cc}-N`, `${rr}-${cc}-W`);
      }
    }
  }
  return quarters;
}

function doesRedOverlap(candidate: RedPlacement, existing: RedPlacement[]): boolean {
  const used = new Set<string>();
  for (const item of existing) {
    for (const q of getRedQuarters(item)) used.add(q);
  }
  for (const q of getRedQuarters(candidate)) {
    if (used.has(q)) return true;
  }
  return false;
}

export const Page4: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2: Desk tiles (0=Green, 1=Red, 2=Blue)
  const [deskStep, setDeskStep] = useState<number>(0);
  const [greenCells, setGreenCells] = useState<Record<string, 1 | 2>>({});
  const [redPlacements, setRedPlacements] = useState<RedPlacement[]>([]);
  const [redRot, setRedRot] = useState<RedRot>(0);
  const [blueCells, setBlueCells] = useState<Record<string, boolean>>({});
  const [ansGreen, setAnsGreen] = useState<number | null>(null);
  const [ansRed, setAnsRed] = useState<string | null>(null);
  const [ansBlue, setAnsBlue] = useState<number | null>(null);

  // Slide 3: Shapes A, B, C (0 = B vs C, 1 = largest A vs B vs C)
  const [abcStep, setAbcStep] = useState<number>(0);
  const [placedShapes, setPlacedShapes] = useState<{
    A?: { r: number; c: number };
    B?: { r: number; c: number };
    C?: { r: number; c: number };
  }>({});
  const [countedCells, setCountedCells] = useState<{
    A: string[];
    B: string[];
    C: string[];
  }>({ A: [], B: [], C: [] });
  const [bcCompare, setBcCompare] = useState<'B' | 'C' | null>(null);
  const [largestShape, setLargestShape] = useState<'A' | 'B' | 'C' | null>(null);

  const [wrongMsg, setWrongMsg] = useState<string>('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  // Drag & drop state
  const deskSvgRef = useRef<SVGSVGElement | null>(null);
  const abcSvgRef = useRef<SVGSVGElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const deskStepDone = [ansGreen === 80, ansRed === '8-gap', ansBlue === 40];
  const slide2Done = deskStepDone.every(Boolean);
  const slide3Done = bcCompare === 'C' && largestShape === 'A';
  const completedSlides = [
    ...(slide2Done ? [2] : []),
    ...(slide3Done ? [3] : []),
  ];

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
    if (slide2Done && slide3Done) markCompleted('page-4');
  }, [slide2Done, slide3Done, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setAnsGreen(80);
      setAnsRed('8-gap');
      setAnsBlue(40);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setPlacedShapes({
        A: { r: 0, c: 1 },
        B: { r: 0, c: 5 },
        C: { r: 0, c: 8 },
      });
      setBcCompare('C');
      setLargestShape('A');
      setWrongMsg('');
    }
  }, [revealAnswers, slide]);

  // Compute snapped grid coordinates strictly inside the 8x5 desk
  const getDeskHoverCell = useCallback((clientX: number, clientY: number, kind: DragKind) => {
    const svg = deskSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const svgX = ((clientX - rect.left) / rect.width) * 340;
    const svgY = ((clientY - rect.top) / rect.height) * 220;
    if (svgX < 2 || svgX > 338 || svgY < 2 || svgY > 218) return null;

    if (kind === 'red') {
      const c = Math.max(0, Math.min(5, Math.floor((svgX - 10) / 40) - 1));
      const r = Math.max(0, Math.min(2, Math.floor((svgY - 10) / 40) - 1));
      return { r, c };
    }
    const c = Math.max(0, Math.min(7, Math.floor((svgX - 10) / 40)));
    const r = Math.max(0, Math.min(4, Math.floor((svgY - 10) / 40)));
    return { r, c };
  }, []);

  const getAbcHoverCell = useCallback((clientX: number, clientY: number, shape: 'A' | 'B' | 'C') => {
    const svg = abcSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const svgX = ((clientX - rect.left) / rect.width) * 390;
    const svgY = ((clientY - rect.top) / rect.height) * 180;
    if (svgX < 4 || svgX > 386 || svgY < 4 || svgY > 176) return null;

    const dims = SHAPE_DIMS[shape];
    const rawC = Math.round((svgX - 15) / 30 - dims.cols / 2);
    const rawR = Math.round((svgY - 15) / 30 - dims.rows / 2);
    const c = Math.max(0, Math.min(12 - dims.cols, rawC));
    const r = Math.max(0, Math.min(5 - dims.rows, rawR));
    return { r, c };
  }, []);

  const findRedPartnerForCell = useCallback(
    (r: number, c: number, placements: RedPlacement[]): RedPlacement | null => {
      for (const p of placements) {
        if (r < p.r || r >= p.r + 3 || c < p.c || c >= p.c + 3) continue;
        const partnerRot = ((p.rot + 2) % 4) as RedRot;
        const partner: RedPlacement = { r: p.r, c: p.c, rot: partnerRot };
        const dr = r - p.r;
        const dc = c - p.c;
        const inPartnerHalf =
          partnerRot === 0
            ? dc >= dr
            : partnerRot === 2
            ? dr >= dc
            : partnerRot === 1
            ? dr + dc >= 2
            : dr + dc <= 2;
        if (inPartnerHalf && !doesRedOverlap(partner, placements)) {
          return partner;
        }
      }
      return null;
    },
    []
  );

  const resolveRedCandidate = useCallback(
    (rawR: number, rawC: number, placements: RedPlacement[], preferSmartClick: boolean): RedPlacement | null => {
      if (preferSmartClick) {
        const smartPartner = findRedPartnerForCell(rawR, rawC, placements);
        if (smartPartner) return smartPartner;
      }
      const r = Math.max(0, Math.min(2, rawR));
      const c = Math.max(0, Math.min(5, rawC));
      const candidate: RedPlacement = { r, c, rot: redRot };
      if (!doesRedOverlap(candidate, placements)) {
        return candidate;
      }
      const partnerRot = ((redRot + 2) % 4) as RedRot;
      const partnerCandidate: RedPlacement = { r, c, rot: partnerRot };
      if (!doesRedOverlap(partnerCandidate, placements)) {
        return partnerCandidate;
      }
      return null;
    },
    [redRot, findRedPartnerForCell]
  );

  const placeDeskTile = useCallback(
    (kind: 'green' | 'red' | 'blue', rawR: number, rawC: number, fromClick = false) => {
      setWrongMsg('');
      if (kind === 'green') {
        const r = Math.max(0, Math.min(4, rawR));
        const c = Math.max(0, Math.min(7, rawC));
        const key = `${r}-${c}`;
        setGreenCells((prev) => ({
          ...prev,
          [key]: prev[key] === 1 ? 2 : 1,
        }));
      } else if (kind === 'red') {
        const resolved = resolveRedCandidate(rawR, rawC, redPlacements, fromClick);
        if (resolved) {
          setRedPlacements((prev) =>
            doesRedOverlap(resolved, prev) ? prev : [...prev, resolved]
          );
        } else {
          setWrongMsg('That space is already filled or too narrow for a 3×3 triangle! Click Rotate or remove one.');
        }
      } else {
        const r = Math.max(0, Math.min(4, rawR));
        const c = Math.max(0, Math.min(7, rawC));
        const key = `${r}-${c}`;
        setBlueCells((prev) => ({
          ...prev,
          [key]: true,
        }));
      }
    },
    [redPlacements, resolveRedCandidate]
  );

  // Global pointer drag listeners
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.hypot(dx, dy) > 5;
      setDragState((prev) =>
        prev ? { ...prev, clientX: e.clientX, clientY: e.clientY, moved } : null
      );
    };

    const handleUp = (e: PointerEvent) => {
      const { kind, moved, tappedCellKey } = dragState;
      if (kind === 'green' || kind === 'red' || kind === 'blue') {
        if (moved) {
          const cell = getDeskHoverCell(e.clientX, e.clientY, kind);
          if (cell) placeDeskTile(kind, cell.r, cell.c);
        }
      } else {
        if (moved) {
          const cell = getAbcHoverCell(e.clientX, e.clientY, kind);
          if (cell) {
            setWrongMsg('');
            setPlacedShapes((prev) => ({ ...prev, [kind]: cell }));
          }
        } else if (tappedCellKey) {
          // Quick tap on a unit square inside a placed shape toggles its count mark (1, 2, 3...)
          setWrongMsg('');
          setCountedCells((prev) => {
            const list = prev[kind];
            const nextList = list.includes(tappedCellKey)
              ? list.filter((k) => k !== tappedCellKey)
              : [...list, tappedCellKey];
            return { ...prev, [kind]: nextList };
          });
        }
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState, getDeskHoverCell, getAbcHoverCell, placeDeskTile]);

  const startDrag = (kind: DragKind, e: React.PointerEvent, tappedCellKey?: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState({
      kind,
      clientX: e.clientX,
      startX: e.clientX,
      clientY: e.clientY,
      startY: e.clientY,
      moved: false,
      tappedCellKey,
    });
  };

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
  }, []);

  const goDeskStep = (idx: number) => {
    setDeskStep(idx);
    setWrongMsg('');
  };

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setShakeKey(null);
    setRevealAnswers(false);
    if (slide === 1) {
      setDeskStep(0);
      setGreenCells({});
      setRedPlacements([]);
      setRedRot(0);
      setBlueCells({});
      setAnsGreen(null);
      setAnsRed(null);
      setAnsBlue(null);
      setAbcStep(0);
      setPlacedShapes({});
      setCountedCells({ A: [], B: [], C: [] });
      setBcCompare(null);
      setLargestShape(null);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setDeskStep(0);
      setGreenCells({});
      setRedPlacements([]);
      setRedRot(0);
      setBlueCells({});
      setAnsGreen(null);
      setAnsRed(null);
      setAnsBlue(null);
    } else if (slide === 3) {
      setAbcStep(0);
      setPlacedShapes({});
      setCountedCells({ A: [], B: [], C: [] });
      setBcCompare(null);
      setLargestShape(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) goToSlide(2);
    else if (slide === 2) {
      if (deskStep < 2) goDeskStep(deskStep + 1);
      else goToSlide(3);
    } else if (slide === 3) {
      if (abcStep === 0) {
        setAbcStep(1);
        setWrongMsg('');
      } else {
        markCompleted('page-4');
        nextTopic();
      }
    }
  };

  const handlePrev = () => {
    if (slide === 2 && deskStep > 0) goDeskStep(deskStep - 1);
    else if (slide === 3 && abcStep > 0) {
      setAbcStep(0);
      setWrongMsg('');
    } else if (slide > 1) goToSlide(slide - 1);
    else prevTopic();
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const activeDeskKind: 'green' | 'red' | 'blue' =
    deskStep === 0 ? 'green' : deskStep === 1 ? 'red' : 'blue';

  const deskPreviewCell =
    dragState &&
    dragState.moved &&
    (dragState.kind === 'green' || dragState.kind === 'red' || dragState.kind === 'blue')
      ? getDeskHoverCell(dragState.clientX, dragState.clientY, dragState.kind)
      : null;

  const redPreviewResolved =
    deskPreviewCell && dragState?.kind === 'red'
      ? resolveRedCandidate(deskPreviewCell.r, deskPreviewCell.c, redPlacements, false)
      : null;

  const redPreviewBlocked =
    Boolean(deskPreviewCell && dragState?.kind === 'red' && !redPreviewResolved);

  const abcPreviewCell =
    dragState &&
    dragState.moved &&
    (dragState.kind === 'A' || dragState.kind === 'B' || dragState.kind === 'C')
      ? getAbcHoverCell(dragState.clientX, dragState.clientY, dragState.kind)
      : null;

  const trayShapesForStep: Array<'A' | 'B' | 'C'> =
    abcStep === 0
      ? (['B', 'C'] as const).filter((s) => !placedShapes[s])
      : (['A', 'B', 'C'] as const).filter((s) => !placedShapes[s]);

  const placedGreenCount = ansGreen === 80
    ? 80
    : Object.values(greenCells).reduce<number>((sum, v) => sum + v, 0);
  const placedRedCount =
    ansRed === '8-gap' ? (redPlacements.length > 0 ? redPlacements.length : 4) : redPlacements.length;
  const placedBlueCount = ansBlue === 40 ? 40 : Object.keys(blueCells).length;
  const activeDeskPlacedCount =
    deskStep === 0 ? placedGreenCount : deskStep === 1 ? placedRedCount : placedBlueCount;

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Comparing Shapes"
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `(${['a', 'b', 'c'][deskStep]})`
            : abcStep === 0
            ? 'B vs C'
            : 'A, B, C'
        }
        subtitle={
          slide === 1
            ? "Preetha's Desk Tiles & Comparing Shapes"
            : slide === 2
            ? 'Place the shape on the 8 × 5 desk grid and answer'
            : 'Drag shapes onto the square grid and tap boxes to count'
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
            ? deskStep === 0
              ? 'Drag the Green triangle onto a desk box. 2 Green triangles fill 1 box, and the desk has 40 boxes!'
              : deskStep === 1
              ? 'Rotate and drag the Large Red triangle onto the desk. Notice it always leaves empty white squares!'
              : 'Drag the Blue square onto a box. 1 Blue square fills 1 box on the 8 × 5 desk!'
            : 'Drag each shape onto the empty square grid, then tap the unit squares inside it to count 1, 2, 3...'
        }
        answerText={
          slide === 2
            ? '(a) 80 Green triangles · (b) About 8 Red triangles fit (leaves empty gaps) · (c) 40 Blue squares.'
            : 'C (10) is larger than B (8); Rectangle A (12 unit squares) is the largest overall.'
        }
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="curious"
          visual={
            <svg viewBox="0 0 210 150" className="w-56 h-auto" aria-hidden="true">
              <rect x="14" y="20" width="84" height="100" rx="4" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" />
              <text x="56" y="78" textAnchor="middle" fontSize="22" fontWeight="700" fill="#713F12">A</text>
              <rect x="114" y="34" width="42" height="86" rx="4" fill="#F9A8D4" stroke="#DB2777" strokeWidth="3" />
              <text x="135" y="82" textAnchor="middle" fontSize="18" fontWeight="700" fill="#831843">B</text>
              <rect x="164" y="14" width="38" height="106" rx="4" fill="#C084FC" stroke="#7E22CE" strokeWidth="3" />
              <text x="183" y="72" textAnchor="middle" fontSize="18" fontWeight="700" fill="#4C1D95">C</text>
            </svg>
          }
          headline={
            <>
              Preetha&apos;s <span className="text-blue-600">Desk Tiles</span> &amp; Shapes A, B, C
            </>
          }
          body="Place shapes onto the empty grid yourself to count how many cover the desk, then compare Shapes A, B, and C."
        />
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            Preetha is playing with tiles. She covers her desk with different shapes as shown below. Look at the different tiles on her desk and answer how many of the following shapes will cover the desk.
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* LEFT — Empty 8x5 Desk Grid + Live Count + 1 Single Draggable Tile Below */}
            <div className="col-span-6 flex flex-col items-center justify-center gap-2.5">
              <div className="w-full max-w-[490px] flex items-center justify-between text-[15px] font-semibold tabular-nums">
                <span className="text-slate-800">Desk Grid: 8 × 5 (40 boxes)</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-0.5 rounded-full text-sm font-semibold border tabular-nums ${
                      deskStepDone[deskStep]
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : deskStep === 0
                        ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200'
                        : deskStep === 1
                        ? 'bg-rose-50/80 text-rose-800 border-rose-200'
                        : 'bg-sky-50/80 text-sky-800 border-sky-200'
                    }`}
                  >
                    Placed: {activeDeskPlacedCount}{' '}
                    {deskStep === 0
                      ? 'Green'
                      : deskStep === 1
                      ? 'Red (whole)'
                      : 'Blue'}
                  </span>
                  {activeDeskPlacedCount > 0 && !deskStepDone[deskStep] && (
                    <button
                      type="button"
                      onClick={() => {
                        if (deskStep === 0) setGreenCells({});
                        else if (deskStep === 1) setRedPlacements([]);
                        else setBlueCells({});
                        setWrongMsg('');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <svg
                ref={deskSvgRef}
                viewBox="0 0 340 220"
                className="w-full max-w-[490px] max-h-[264px] h-auto touch-none"
                aria-label="8 by 5 empty desk grid"
              >
                {Array.from({ length: 5 }).map((_, r) =>
                  Array.from({ length: 8 }).map((__, c) => {
                    const x = 10 + c * 40;
                    const y = 10 + r * 40;
                    const key = `${r}-${c}`;
                    const greenCount = deskStep === 0 ? (ansGreen === 80 ? 2 : greenCells[key] || 0) : 0;
                    const blueFilled = deskStep === 2 && (ansBlue === 40 || blueCells[key]);

                    return (
                      <g
                        key={key}
                        onClick={() => {
                          if (!deskStepDone[deskStep]) {
                            placeDeskTile(activeDeskKind, r, c, true);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <rect
                          x={x}
                          y={y}
                          width="40"
                          height="40"
                          fill={blueFilled ? '#0EA5E9' : '#FFFFFF'}
                          fillOpacity={blueFilled ? 0.88 : 1}
                          stroke="#475569"
                          strokeWidth="1.2"
                        />
                        {greenCount >= 1 && (
                          <polygon
                            points={`${x},${y} ${x + 40},${y} ${x + 40},${y + 40}`}
                            fill="#16A34A"
                            fillOpacity="0.86"
                            stroke="#FFFFFF"
                            strokeWidth="1"
                          />
                        )}
                        {greenCount === 2 && (
                          <polygon
                            points={`${x},${y} ${x},${y + 40} ${x + 40},${y + 40}`}
                            fill="#22C55E"
                            fillOpacity="0.78"
                            stroke="#FFFFFF"
                            strokeWidth="1"
                          />
                        )}
                      </g>
                    );
                  })
                )}

                {/* Step (b) Red Triangles: user-placed (clamped & rotated, zero overlap) or filled on right answer */}
                {deskStep === 1 &&
                  (ansRed === '8-gap' && redPlacements.length === 0
                    ? [0, 3].map((ox) => (
                        <g key={`filled-red-${ox}`} stroke="#FFFFFF" strokeWidth="1.8" className="pointer-events-none">
                          <polygon
                            points={getRedTrianglePoints(10 + ox * 40, 10, 120, 0)}
                            fill="#DC2626"
                            fillOpacity="0.9"
                          />
                          <polygon
                            points={getRedTrianglePoints(10 + ox * 40, 10, 120, 2)}
                            fill="#EF4444"
                            fillOpacity="0.88"
                          />
                        </g>
                      ))
                    : redPlacements.map((p, idx) => (
                        <polygon
                          key={`placed-red-${idx}`}
                          points={getRedTrianglePoints(10 + p.c * 40, 10 + p.r * 40, 120, p.rot)}
                          fill={idx % 2 === 0 ? '#DC2626' : '#EF4444'}
                          fillOpacity="0.88"
                          stroke="#FFFFFF"
                          strokeWidth="1.6"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!deskStepDone[1]) {
                              setWrongMsg('');
                              setRedPlacements((prev) => prev.filter((_, i) => i !== idx));
                            }
                          }}
                          className={deskStepDone[1] ? 'pointer-events-none' : 'cursor-pointer'}
                        />
                      )))}

                {/* Live snap preview while dragging */}
                {deskPreviewCell && dragState?.kind === 'green' && (
                  <polygon
                    points={`${10 + deskPreviewCell.c * 40},${10 + deskPreviewCell.r * 40} ${50 + deskPreviewCell.c * 40},${10 + deskPreviewCell.r * 40} ${50 + deskPreviewCell.c * 40},${50 + deskPreviewCell.r * 40}`}
                    fill="#16A34A"
                    fillOpacity="0.4"
                    stroke="#15803D"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                    className="pointer-events-none"
                  />
                )}
                {deskPreviewCell && dragState?.kind === 'red' && (
                  <polygon
                    points={getRedTrianglePoints(
                      10 + (redPreviewResolved ? redPreviewResolved.c : deskPreviewCell.c) * 40,
                      10 + (redPreviewResolved ? redPreviewResolved.r : deskPreviewCell.r) * 40,
                      120,
                      redPreviewResolved ? redPreviewResolved.rot : redRot
                    )}
                    fill={redPreviewBlocked ? '#F59E0B' : '#DC2626'}
                    fillOpacity="0.32"
                    stroke={redPreviewBlocked ? '#D97706' : '#B91C1C'}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    className="pointer-events-none"
                  />
                )}
                {deskPreviewCell && dragState?.kind === 'blue' && (
                  <rect
                    x={10 + deskPreviewCell.c * 40}
                    y={10 + deskPreviewCell.r * 40}
                    width="40"
                    height="40"
                    fill="#0EA5E9"
                    fillOpacity="0.38"
                    stroke="#0369A1"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                    className="pointer-events-none"
                  />
                )}
              </svg>

              {/* Single draggable shape tray below — ONLY ONE shape for the active step */}
              <div className="w-full max-w-[490px] rounded-2xl bg-white/80 border border-dashed border-slate-300 px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    onPointerDown={(e) => startDrag(activeDeskKind, e)}
                    className="p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-400 cursor-grab active:cursor-grabbing touch-none flex items-center justify-center"
                    title="Drag onto the desk grid"
                  >
                    {deskStep === 0 && (
                      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                        <polygon points="2,2 38,2 38,38" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
                      </svg>
                    )}
                    {deskStep === 1 && (
                      <svg width="56" height="56" viewBox="0 0 60 60" aria-hidden="true">
                        <polygon
                          points={getRedTrianglePoints(3, 3, 54, redRot)}
                          fill="#DC2626"
                          stroke="#991B1B"
                          strokeWidth="2"
                        />
                      </svg>
                    )}
                    {deskStep === 2 && (
                      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                        <rect x="2" y="2" width="36" height="36" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
                      </svg>
                    )}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      <GripHorizontal size={15} className="text-slate-400" />
                      <span>
                        {deskStep === 0
                          ? 'Green Triangle'
                          : deskStep === 1
                          ? 'Large Red Triangle (3 × 3)'
                          : 'Blue Square'}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-600">
                      {deskStep === 1
                        ? 'Drag onto grid · Tap placed triangle to remove'
                        : 'Drag onto any box on the desk above'}
                    </div>
                  </div>
                </div>

                {deskStep === 1 ? (
                  <button
                    type="button"
                    disabled={deskStepDone[1]}
                    onClick={() => setRedRot((r) => ((r + 1) % 4) as RedRot)}
                    className={`px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      deskStepDone[1]
                        ? 'opacity-50 cursor-default'
                        : 'hover:border-blue-400 cursor-pointer'
                    }`}
                  >
                    <RotateCw size={13} className="text-blue-600" />
                    <span>Rotate</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 shrink-0">
                    Placed: {activeDeskPlacedCount}
                  </span>
                )}
              </div>
            </div>

            {/* RIGHT — Active Step Question */}
            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-7">
              {deskStep === 0 && (
                <div className="space-y-4">
                  <div className="text-base font-semibold text-emerald-700 tabular-nums">
                    2 Green triangles fill 1 square box
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    (a) How many Green triangles cover all 40 squares of the desk?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[40, 60, 80].map((n) => {
                      const isRight = ansGreen === n && n === 80;
                      const isWrong = ansGreen === n && n !== 80;
                      const isShaking = shakeKey === `green-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsGreen(n);
                            if (n === 80) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `green-${n}`,
                                'Each square holds 2 green triangles, so 40 × 2 = 80 green triangles!'
                              );
                            }
                          }}
                          className={`min-h-[60px] rounded-xl border text-base font-semibold cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {deskStep === 1 && (
                <div className="space-y-4">
                  <div className="text-xl font-bold text-slate-900">
                    (b) Look at the large Red triangle — how does it fit on the desk?
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { k: '8-gap', label: 'About 8 fit (leaves empty gaps)' },
                      { k: '10', label: '10 fit with zero gaps' },
                      { k: '40', label: '40 fit with zero gaps' },
                    ].map((opt) => {
                      const isRight = ansRed === opt.k && opt.k === '8-gap';
                      const isWrong = ansRed === opt.k && opt.k !== '8-gap';
                      const isShaking = shakeKey === `red-${opt.k}`;
                      return (
                        <button
                          key={opt.k}
                          type="button"
                          onClick={() => {
                            setAnsRed(opt.k);
                            if (opt.k === '8-gap') {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `red-${opt.k}`,
                                'Big red triangles do not fit evenly — empty white squares are left behind!'
                              );
                            }
                          }}
                          className={`w-full min-h-[58px] px-4 rounded-xl border text-left text-base font-semibold cursor-pointer flex items-center justify-between transition-colors ${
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

              {deskStep === 2 && (
                <div className="space-y-4">
                  <div className="text-base font-semibold text-blue-700 tabular-nums">
                    1 Blue square fills 1 box on the 8 × 5 desk
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    (c) How many Blue squares cover the whole desk?
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[20, 40, 80].map((n) => {
                      const isRight = ansBlue === n && n === 40;
                      const isWrong = ansBlue === n && n !== 40;
                      const isShaking = shakeKey === `blue-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnsBlue(n);
                            if (n === 40) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `blue-${n}`,
                                '8 across × 5 down = 40 blue squares!'
                              );
                            }
                          }}
                          className={`min-h-[60px] rounded-xl border text-base font-semibold cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={deskStep}
            total={3}
            completedFlags={deskStepDone}
            onSelect={goDeskStep}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            Which of the above rectangles has the largest area? Let us put these rectangles on a square grid. Now, can you identify the rectangle that has the largest area?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* LEFT — Empty 12x5 Square Grid + Live Tapped Count + Draggable Shapes Below */}
            <div className="col-span-7 flex flex-col items-center justify-center gap-2.5">
              <div className="w-full max-w-[540px] flex items-center justify-between gap-2">
                <span className="text-[15px] font-semibold text-slate-900">
                  1-Unit Square Grid (12 × 5)
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  {(['A', 'B', 'C'] as const).map((sh) => {
                    if (!placedShapes[sh]) return null;
                    const count = countedCells[sh].length;
                    return (
                      <span
                        key={sh}
                        className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-slate-200 bg-white/90 text-slate-800"
                      >
                        {sh}: {count} counted
                      </span>
                    );
                  })}
                  {(placedShapes.A || placedShapes.B || placedShapes.C) && !slide3Done && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlacedShapes({});
                        setCountedCells({ A: [], B: [], C: [] });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <svg
                ref={abcSvgRef}
                viewBox="0 0 390 180"
                className="w-full max-w-[540px] max-h-[245px] h-auto touch-none"
                aria-label="1-unit square grid for comparing shapes A, B, and C"
              >
                {Array.from({ length: 5 }).map((_, r) =>
                  Array.from({ length: 12 }).map((__, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={15 + c * 30}
                      y={15 + r * 30}
                      width="30"
                      height="30"
                      fill="#FFFFFF"
                      stroke="#94A3B8"
                      strokeWidth="1"
                    />
                  ))
                )}

                {/* Live snap preview while dragging A, B, or C */}
                {abcPreviewCell &&
                  (dragState?.kind === 'A' || dragState?.kind === 'B' || dragState?.kind === 'C') && (
                    <rect
                      x={15 + abcPreviewCell.c * 30}
                      y={15 + abcPreviewCell.r * 30}
                      width={SHAPE_DIMS[dragState.kind].cols * 30}
                      height={SHAPE_DIMS[dragState.kind].rows * 30}
                      fill={SHAPE_DIMS[dragState.kind].fill}
                      fillOpacity="0.45"
                      stroke={SHAPE_DIMS[dragState.kind].stroke}
                      strokeWidth="2.5"
                      strokeDasharray="5 3"
                      className="pointer-events-none"
                    />
                  )}

                {/* Render placed shapes with tappable unit squares for counting */}
                {(['A', 'B', 'C'] as const).map((sh) => {
                  const pos = placedShapes[sh];
                  if (!pos) return null;
                  const dims = SHAPE_DIMS[sh];
                  const x = 15 + pos.c * 30;
                  const y = 15 + pos.r * 30;
                  const w = dims.cols * 30;
                  const h = dims.rows * 30;
                  const showCount =
                    (sh === 'A' && largestShape === 'A') ||
                    ((sh === 'B' || sh === 'C') && (bcCompare === 'C' || largestShape === 'A'));
                  const sqCount = dims.cols * dims.rows;

                  return (
                    <g key={sh}>
                      {Array.from({ length: dims.rows }).map((_, lr) =>
                        Array.from({ length: dims.cols }).map((__, lc) => {
                          const cellKey = `${lr}-${lc}`;
                          const orderIdx = countedCells[sh].indexOf(cellKey);
                          const isCounted = orderIdx !== -1;
                          const cx = x + lc * 30;
                          const cy = y + lr * 30;
                          return (
                            <g
                              key={cellKey}
                              onPointerDown={(e) => startDrag(sh, e, cellKey)}
                              className="cursor-pointer"
                            >
                              <rect
                                x={cx}
                                y={cy}
                                width="30"
                                height="30"
                                fill={dims.fill}
                                fillOpacity={isCounted ? 0.92 : 0.6}
                                stroke={dims.gridStroke}
                                strokeWidth="1.1"
                                strokeDasharray={isCounted ? undefined : '3 2'}
                              />
                              {isCounted && (
                                <text
                                  x={cx + 15}
                                  y={cy + 20}
                                  textAnchor="middle"
                                  fontSize="13"
                                  fontWeight="700"
                                  fill={dims.textFill}
                                  className="pointer-events-none"
                                >
                                  {orderIdx + 1}
                                </text>
                              )}
                            </g>
                          );
                        })
                      )}
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill="none"
                        stroke={dims.stroke}
                        strokeWidth="2.5"
                        className="pointer-events-none"
                      />
                      <rect
                        x={x + 3}
                        y={y + 3}
                        width={showCount ? 42 : 18}
                        height="16"
                        rx="4"
                        fill="#FFFFFF"
                        fillOpacity="0.9"
                        className="pointer-events-none"
                      />
                      <text
                        x={x + (showCount ? 24 : 12)}
                        y={y + 15}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={dims.textFill}
                        className="pointer-events-none"
                      >
                        {sh}
                        {showCount ? ` (${sqCount})` : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Tray below grid showing unplaced shapes to drag onto grid */}
              <div className="w-full max-w-[540px] min-h-[78px] rounded-2xl bg-white/80 border border-dashed border-slate-300 px-4 py-2 flex items-center justify-center gap-5">
                {trayShapesForStep.length > 0 ? (
                  <>
                    <span className="text-xs font-semibold text-slate-600 shrink-0">
                      Drag onto grid:
                    </span>
                    <div className="flex items-center gap-4">
                      {trayShapesForStep.map((sh) => {
                        const dims = SHAPE_DIMS[sh];
                        const w = dims.cols * 14;
                        const h = dims.rows * 14;
                        return (
                          <button
                            key={sh}
                            type="button"
                            onPointerDown={(e) => startDrag(sh, e)}
                            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-400 cursor-grab active:cursor-grabbing touch-none flex items-center gap-2.5"
                          >
                            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
                              <rect
                                x="1"
                                y="1"
                                width={w - 2}
                                height={h - 2}
                                rx="2"
                                fill={dims.fill}
                                stroke={dims.stroke}
                                strokeWidth="2"
                              />
                              <text
                                x={w / 2}
                                y={h / 2 + 5}
                                textAnchor="middle"
                                fontSize="13"
                                fontWeight="700"
                                fill={dims.textFill}
                              >
                                {sh}
                              </text>
                            </svg>
                            <span className="text-sm font-semibold text-slate-800">
                              Shape {sh}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <span className="text-sm font-medium text-emerald-700">
                    Tap squares inside any placed shape to count 1, 2, 3... or drag to move it!
                  </span>
                )}
              </div>
            </div>

            {/* RIGHT — Questions */}
            <div className="col-span-5 flex flex-col justify-center gap-3 border-l border-slate-200 pl-7">
              {abcStep === 0 ? (
                <div className="space-y-3">
                  <div className="text-xl font-bold text-slate-900">
                    1. Between B and C, which has a larger area?
                  </div>
                  {(['B', 'C'] as const).map((sh) => {
                    const isRight = bcCompare === sh && sh === 'C';
                    const isWrong = bcCompare === sh && sh !== 'C';
                    const isShaking = shakeKey === `bc-${sh}`;
                    return (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => {
                          setBcCompare(sh);
                          if (sh === 'C') {
                            setWrongMsg('');
                            setPlacedShapes((prev) => ({
                              ...prev,
                              B: prev.B ?? { r: 0, c: 5 },
                              C: prev.C ?? { r: 0, c: 8 },
                            }));
                          } else {
                            triggerVibrate(
                              `bc-${sh}`,
                              'Place both on the grid and tap their squares to count: B has 8, C has 10!'
                            );
                          }
                        }}
                        className={`w-full min-h-[60px] px-4 rounded-xl border text-left font-semibold text-base flex items-center justify-between cursor-pointer transition-colors ${
                          isShaking ? 'animate-vibrate ' : ''
                        }${
                          isRight
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : isWrong
                            ? 'bg-rose-100 border-rose-500 text-rose-900'
                            : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        <span>Rectangle {sh}</span>
                        {isRight && <CheckCircle2 size={19} />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xl font-bold text-slate-900">
                    2. Which shape has the largest area?
                  </div>
                  {(['A', 'B', 'C'] as const).map((sh) => {
                    const isRight = largestShape === sh && sh === 'A';
                    const isWrong = largestShape === sh && sh !== 'A';
                    const isShaking = shakeKey === `abc-${sh}`;
                    return (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => {
                          setLargestShape(sh);
                          if (sh === 'A') {
                            setWrongMsg('');
                            setPlacedShapes((prev) => ({
                              A: prev.A ?? { r: 0, c: 1 },
                              B: prev.B ?? { r: 0, c: 5 },
                              C: prev.C ?? { r: 0, c: 8 },
                            }));
                          } else {
                            triggerVibrate(
                              `abc-${sh}`,
                              `Count the squares on the grid! A covers 12 squares, whereas ${sh} covers ${
                                sh === 'B' ? 8 : 10
                              }.`
                            );
                          }
                        }}
                        className={`w-full min-h-[58px] px-4 rounded-xl border text-left font-semibold text-base flex items-center justify-between cursor-pointer transition-colors ${
                          isShaking ? 'animate-vibrate ' : ''
                        }${
                          isRight
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : isWrong
                            ? 'bg-rose-100 border-rose-500 text-rose-900'
                            : 'bg-white/85 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                        }`}
                      >
                        <span>Rectangle {sh}</span>
                        {isRight && <CheckCircle2 size={19} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={abcStep}
            total={2}
            completedFlags={[bcCompare === 'C', largestShape === 'A']}
            onSelect={(i) => {
              setAbcStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={
          wrongMsg
            ? 'sad'
            : (slide === 2 && slide2Done) || (slide === 3 && slide3Done)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && slide2Done) || (slide === 3 && slide3Done)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'Start Activity to place tiles on Preetha’s desk.'
            : wrongMsg
            ? wrongMsg
            : slide === 2
            ? deskStepDone[deskStep]
              ? 'Great! The desk is filled — continue to the next step.'
              : 'Drag the shape onto the desk grid, or pick your answer directly.'
            : slide3Done
            ? 'Great! A (12) > C (10) > B (8) unit squares!'
            : 'Drag the shapes onto the grid and tap boxes to count.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : (slide === 2 && deskStep < 2) || (slide === 3 && abcStep === 0)
            ? 'Next Step'
            : slide === 2
            ? 'Next Part'
            : 'Next Page'
        }
        onNext={handleNext}
      />

      {/* Portal floating drag ghost so scaled StageScaler parent never offsets fixed coords */}
      {dragState &&
        dragState.moved &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 opacity-90"
            style={{ left: dragState.clientX, top: dragState.clientY }}
          >
            {dragState.kind === 'green' && (
              <svg width="46" height="46" viewBox="0 0 40 40">
                <polygon points="2,2 38,2 38,38" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
              </svg>
            )}
            {dragState.kind === 'red' && (
              <svg width="96" height="96" viewBox="0 0 90 90">
                <polygon
                  points={getRedTrianglePoints(3, 3, 84, redRot)}
                  fill="#DC2626"
                  fillOpacity="0.88"
                  stroke="#991B1B"
                  strokeWidth="2.5"
                />
              </svg>
            )}
            {dragState.kind === 'blue' && (
              <svg width="46" height="46" viewBox="0 0 40 40">
                <rect x="2" y="2" width="36" height="36" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
              </svg>
            )}
            {(dragState.kind === 'A' || dragState.kind === 'B' || dragState.kind === 'C') && (
              <svg
                width={SHAPE_DIMS[dragState.kind].cols * 26}
                height={SHAPE_DIMS[dragState.kind].rows * 26}
                viewBox={`0 0 ${SHAPE_DIMS[dragState.kind].cols * 30} ${SHAPE_DIMS[dragState.kind].rows * 30}`}
              >
                <rect
                  x="2"
                  y="2"
                  width={SHAPE_DIMS[dragState.kind].cols * 30 - 4}
                  height={SHAPE_DIMS[dragState.kind].rows * 30 - 4}
                  fill={SHAPE_DIMS[dragState.kind].fill}
                  fillOpacity="0.8"
                  stroke={SHAPE_DIMS[dragState.kind].stroke}
                  strokeWidth="2.5"
                />
                <text
                  x={(SHAPE_DIMS[dragState.kind].cols * 30) / 2}
                  y={(SHAPE_DIMS[dragState.kind].rows * 30) / 2 + 6}
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="700"
                  fill={SHAPE_DIMS[dragState.kind].textFill}
                >
                  {dragState.kind}
                </text>
              </svg>
            )}
          </div>,
          document.body
        )}
    </LessonStage>
  );
};
