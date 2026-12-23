import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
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

type PalmId = 'yours' | 'friend' | 'sister';
type LeafId = 'banana' | 'peepal' | 'mango' | 'tulsi';
type CellKind = 'full' | 'more' | 'half' | 'less' | 'outside';
type MarkKind = 'full' | 'more' | 'half';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'How to Count?' },
  { id: 3, label: 'Q2 Palm Trace' },
  { id: 4, label: 'Q3 Leaves Area' },
];

interface PalmSpec {
  id: PalmId;
  label: string;
  scale: number;
}

const PALM_SPECS: Record<PalmId, PalmSpec> = {
  yours: { id: 'yours', label: 'Your Palm', scale: 1.0 },
  friend: { id: 'friend', label: "Friend's Palm", scale: 0.88 },
  sister: { id: 'sister', label: "Sister's Palm", scale: 1.2 },
};

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function isInsidePalmPoint(gridX: number, gridY: number, scale: number): boolean {
  const svgX = 12 + gridX * 20;
  const svgY = 12 + gridY * 20;
  const x = 132 + (svgX - 132) / scale;
  const y = 132 + (svgY - 132) / scale;
  const inPalm = x >= 92 && x <= 164 && y >= 116 && y <= 196;
  const inThumb = distToSegment(x, y, 95, 160, 62, 128) <= 10.5;
  const inIndex = distToSegment(x, y, 100, 118, 95, 60) <= 8.2;
  const inMid = distToSegment(x, y, 120, 116, 120, 48) <= 8.4;
  const inRing = distToSegment(x, y, 140, 116, 144, 58) <= 8.2;
  const inPinky = distToSegment(x, y, 158, 122, 168, 78) <= 7.4;
  return inPalm || inThumb || inIndex || inMid || inRing || inPinky;
}

function classifyPalmCell(r: number, c: number, scale: number): CellKind {
  let hit = 0;
  for (let sr = 0; sr < 5; sr++) {
    for (let sc = 0; sc < 5; sc++) {
      if (isInsidePalmPoint(c + (sc + 0.5) / 5, r + (sr + 0.5) / 5, scale)) hit++;
    }
  }
  if (hit >= 22) return 'full';
  if (hit >= 14) return 'more';
  if (hit >= 9) return 'half';
  if (hit >= 2) return 'less';
  return 'outside';
}

function computePalmStats(scale: number) {
  let fullSq = 0;
  let moreSq = 0;
  let halfSq = 0;
  let lessSq = 0;
  const grid: CellKind[][] = [];
  for (let r = 0; r < 12; r++) {
    const row: CellKind[] = [];
    for (let c = 0; c < 12; c++) {
      const kind = classifyPalmCell(r, c, scale);
      row.push(kind);
      if (kind === 'full') fullSq++;
      else if (kind === 'more') moreSq++;
      else if (kind === 'half') halfSq++;
      else if (kind === 'less') lessSq++;
    }
    grid.push(row);
  }
  return {
    grid,
    fullSq,
    moreSq,
    halfSq,
    lessSq,
    totalArea: fullSq + moreSq + halfSq / 2,
  };
}

const PALM_COMPUTED: Record<PalmId, PalmSpec & ReturnType<typeof computePalmStats>> = {
  yours: { ...PALM_SPECS.yours, ...computePalmStats(PALM_SPECS.yours.scale) },
  friend: { ...PALM_SPECS.friend, ...computePalmStats(PALM_SPECS.friend.scale) },
  sister: { ...PALM_SPECS.sister, ...computePalmStats(PALM_SPECS.sister.scale) },
};

interface LeafSpec {
  id: LeafId;
  name: string;
}

const LEAF_BASE: LeafSpec[] = [
  { id: 'banana', name: 'Banana Leaf' },
  { id: 'peepal', name: 'Peepal Leaf' },
  { id: 'mango', name: 'Mango Leaf' },
  { id: 'tulsi', name: 'Tulsi Leaf' },
];

function isInsideLeafPoint(kind: LeafId, px: number, py: number): boolean {
  const dx = px - 120;
  const dy = py - 100;
  if (kind === 'banana') {
    return ((dx - 4) * (dx - 4)) / (95 * 95) + (dy * dy) / (56 * 56) <= 1.0;
  }
  if (kind === 'peepal') {
    const nx = (dx - 4) / 62;
    const ny = dy / 52;
    return (
      nx >= -0.88 &&
      nx <= 1.1 &&
      Math.abs(ny) <=
        0.92 *
          Math.sqrt(Math.max(0, 1 - Math.pow((nx - 0.04) / 1.04, 2))) *
          (nx > 0.35 ? 0.85 : 1.02)
    );
  }
  if (kind === 'mango') {
    return ((dx - 4) * (dx - 4)) / (76 * 76) + (dy * dy) / (26 * 26) <= 1.0;
  }
  return ((dx - 4) * (dx - 4)) / (32 * 32) + (dy * dy) / (22 * 22) <= 1.0;
}

function classifyLeafCell(r: number, c: number, kind: LeafId): CellKind {
  let hit = 0;
  for (let sr = 0; sr < 5; sr++) {
    for (let sc = 0; sc < 5; sc++) {
      if (isInsideLeafPoint(kind, (c + (sc + 0.5) / 5) * 20, (r + (sr + 0.5) / 5) * 20)) hit++;
    }
  }
  if (hit >= 22) return 'full';
  if (hit >= 14) return 'more';
  if (hit >= 9) return 'half';
  if (hit >= 2) return 'less';
  return 'outside';
}

function computeLeafStats(kind: LeafId) {
  let fullSq = 0;
  let moreSq = 0;
  let halfSq = 0;
  let lessSq = 0;
  const grid: CellKind[][] = [];
  for (let r = 0; r < 10; r++) {
    const row: CellKind[] = [];
    for (let c = 0; c < 12; c++) {
      const cell = classifyLeafCell(r, c, kind);
      row.push(cell);
      if (cell === 'full') fullSq++;
      else if (cell === 'more') moreSq++;
      else if (cell === 'half') halfSq++;
      else if (cell === 'less') lessSq++;
    }
    grid.push(row);
  }
  return {
    grid,
    fullSq,
    moreSq,
    halfSq,
    lessSq,
    area: fullSq + moreSq + halfSq / 2,
  };
}

const LEAVES = LEAF_BASE.map((leaf) => ({
  ...leaf,
  ...computeLeafStats(leaf.id),
}));

const WARMUP_GRID: CellKind[][] = [
  ['outside', 'more', 'more', 'outside'],
  ['half', 'full', 'full', 'less'],
  ['half', 'full', 'full', 'less'],
  ['outside', 'less', 'less', 'outside'],
];

/** Transparent inside (fill="none") + crisp dark outline so Green, Blue, and Yellow grid squares show cleanly */
function getLeafDarkOutline(id: LeafId) {
  const strokeColor = '#0F172A';
  const veinOpacity = 0.35;
  if (id === 'banana') {
    return (
      <g transform="translate(136 112)">
        <path
          d="M -95 0 C -92 -42, -45 -56, 4 -56 C 55 -56, 92 -34, 95 0 C 92 34, 55 56, 4 56 C -45 56, -92 42, -95 0 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <line
          x1="-108"
          y1="0"
          x2="92"
          y2="0"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
        <path
          d="M -55 0 Q -44 -28 -35 -44 M -20 0 Q -10 -32 0 -48 M 20 0 Q 30 -30 40 -42 M 55 0 Q 64 -20 72 -28 M -55 0 Q -44 28 -35 44 M -20 0 Q -10 32 0 48 M 20 0 Q 30 30 40 42 M 55 0 Q 64 20 72 28"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.3"
          strokeOpacity={veinOpacity}
        />
      </g>
    );
  }
  if (id === 'peepal') {
    return (
      <g transform="translate(136 112)">
        <path
          d="M -50 0 C -58 -24, -44 -48, -14 -48 C 18 -48, 42 -26, 70 0 C 42 26, 18 48, -14 48 C -44 48, -58 24, -50 0 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <line
          x1="-68"
          y1="0"
          x2="66"
          y2="0"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
        <path
          d="M -28 0 Q -14 -24 -2 -38 M -4 0 Q 10 -22 22 -32 M 22 0 Q 34 -14 44 -20 M -28 0 Q -14 24 -2 38 M -4 0 Q 10 22 22 32 M 22 0 Q 34 14 44 20"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.3"
          strokeOpacity={veinOpacity}
        />
      </g>
    );
  }
  if (id === 'mango') {
    return (
      <g transform="translate(136 112)">
        <path
          d="M -76 0 C -55 -24, -18 -26, 12 -25 C 44 -24, 65 -14, 76 0 C 65 14, 44 24, 12 25 C -18 26, -55 24, -76 0 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <line
          x1="-90"
          y1="0"
          x2="72"
          y2="0"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
        <path
          d="M -42 0 Q -32 -14 -22 -20 M -12 0 Q -2 -14 8 -20 M 18 0 Q 28 -12 38 -17 M -42 0 Q -32 14 -22 20 M -12 0 Q -2 14 8 20 M 18 0 Q 28 12 38 17"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.3"
          strokeOpacity={veinOpacity}
        />
      </g>
    );
  }
  return (
    <g transform="translate(136 112)">
      <path
        d="M -32 0 C -30 -16, -15 -22, 2 -22 C 18 -22, 29 -12, 32 0 C 29 12, 18 22, 2 22 C -15 22, -30 16, -32 0 Z"
        fill="none"
        stroke={strokeColor}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <line
        x1="-44"
        y1="0"
        x2="29"
        y2="0"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
    </g>
  );
}

const PALM_PATH =
  'M 92 196 L 92 167 L 54.6 135.4 A 10.5 10.5 0 0 1 69.4 120.6 L 92 142 L 92 116 L 86.8 60.7 A 8.2 8.2 0 0 1 103.2 59.3 L 108.2 116 L 111.6 116 L 111.6 48 A 8.4 8.4 0 0 1 128.4 48 L 128.4 116 L 131.8 116 L 135.8 57.4 A 8.2 8.2 0 0 1 152.2 58.6 L 148.2 116 L 150.8 120.4 L 160.8 76.4 A 7.4 7.4 0 0 1 175.2 79.6 L 164 129 L 164 196 Z';

const ColorRuleSpecBar: React.FC<{
  fullSq?: number;
  moreSq?: number;
  halfSq?: number;
  lessSq?: number;
  showHalf?: boolean;
  compact?: boolean;
}> = ({ fullSq, moreSq, halfSq, lessSq, showHalf = true, compact = false }) => (
  <div
    className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 tabular-nums ${
      compact ? 'text-sm' : 'text-[15px]'
    } font-semibold`}
  >
    <span className="inline-flex items-center gap-1.5 text-emerald-800">
      <span className="w-4 h-4 rounded-xs bg-[#6EE7B7] border border-emerald-600 inline-block shrink-0" />
      <span>
        Green = Full (1)
        {fullSq !== undefined ? `: ${fullSq}` : ''}
      </span>
    </span>
    <span className="inline-flex items-center gap-1.5 text-sky-800">
      <span className="w-4 h-4 rounded-xs bg-[#7DD3FC] border border-sky-600 inline-block shrink-0" />
      <span>
        Blue = &gt; Half (1)
        {moreSq !== undefined ? `: ${moreSq}` : ''}
      </span>
    </span>
    {showHalf && (
      <span className="inline-flex items-center gap-1.5 text-amber-800">
        <span className="w-4 h-4 rounded-xs bg-[#FDE047] border border-amber-600 inline-block shrink-0" />
        <span>
          Yellow = Half (2 = 1)
          {halfSq !== undefined ? `: ${halfSq}` : ''}
        </span>
      </span>
    )}
    {lessSq !== undefined && (
      <span className="inline-flex items-center gap-1.5 text-slate-600">
        <span className="w-4 h-4 rounded-xs bg-[#E2E8F0] border border-slate-400 inline-block shrink-0" />
        <span>Gray = &lt; Half (0): {lessSq}</span>
      </span>
    )}
  </div>
);

const MARK_META: Record<
  MarkKind,
  {
    label: string;
    fill: string;
    border: string;
    text: string;
    badge: string;
    activeCls: string;
  }
> = {
  full: {
    label: 'Green · Full (1)',
    fill: '#6EE7B7',
    border: '#059669',
    text: '#065F46',
    badge: '1',
    activeCls: 'bg-emerald-100 border-emerald-600 text-emerald-950 ring-2 ring-emerald-500/25',
  },
  more: {
    label: 'Blue · > Half (1)',
    fill: '#7DD3FC',
    border: '#0284C7',
    text: '#075985',
    badge: '1',
    activeCls: 'bg-sky-100 border-sky-600 text-sky-950 ring-2 ring-sky-500/25',
  },
  half: {
    label: 'Yellow · Half (½)',
    fill: '#FDE047',
    border: '#D97706',
    text: '#92400E',
    badge: '½',
    activeCls: 'bg-amber-100 border-amber-600 text-amber-950 ring-2 ring-amber-500/25',
  },
};

function countMarks(marks: Record<string, MarkKind>) {
  let full = 0;
  let more = 0;
  let half = 0;
  for (const kind of Object.values(marks)) {
    if (kind === 'full') full++;
    else if (kind === 'more') more++;
    else if (kind === 'half') half++;
  }
  return {
    full,
    more,
    half,
    totalCount: full + more + half,
    approxArea: full + more + half / 2,
  };
}

const MarkBrushBar: React.FC<{
  active: MarkKind;
  onSelect: (kind: MarkKind) => void;
}> = ({ active, onSelect }) => (
  <div className="flex flex-wrap items-center justify-center gap-2">
    {(['full', 'more', 'half'] as MarkKind[]).map((kind) => {
      const m = MARK_META[kind];
      const isSelected = active === kind;
      return (
        <button
          key={kind}
          type="button"
          onClick={() => onSelect(kind)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[13px] font-semibold cursor-pointer transition-colors ${
            isSelected
              ? m.activeCls
              : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300'
          }`}
        >
          <span
            className="w-3.5 h-3.5 rounded-xs inline-block shrink-0"
            style={{ backgroundColor: m.fill, border: `1.5px solid ${m.border}` }}
          />
          <span>{m.label}</span>
        </button>
      );
    })}
  </div>
);

export const Page6: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);

  // Slide 2: Concept Warmup (0..4)
  const [curveStep, setCurveStep] = useState<number>(0);

  // Slide 3: One-by-One Palm Trace (0..4)
  const [palmStep, setPalmStep] = useState<number>(0);
  const [friendScanned, setFriendScanned] = useState<boolean>(false);
  const [markBrush, setMarkBrush] = useState<MarkKind>('full');
  const [palmMarks, setPalmMarks] = useState<Record<'yours' | 'friend', Record<string, MarkKind>>>({
    yours: {},
    friend: {},
  });
  const [yourPalmAnswer, setYourPalmAnswer] = useState<number | null>(null);
  const [friendPalmAnswer, setFriendPalmAnswer] = useState<number | null>(null);
  const [biggerPalmAnswer, setBiggerPalmAnswer] = useState<PalmId | null>(null);

  // Slide 4: Leaves Area (0 = Inspect 1-by-1, 1 = All 4 together for Largest, 2 = All 4 together for Smallest)
  const [leafStep, setLeafStep] = useState<number>(0);
  const [activeLeaf, setActiveLeaf] = useState<LeafId>('banana');
  const [scannedLeaves, setScannedLeaves] = useState<Record<LeafId, boolean>>({
    banana: false,
    peepal: false,
    mango: false,
    tulsi: false,
  });
  const [leafMarks, setLeafMarks] = useState<Record<LeafId, Record<string, MarkKind>>>({
    banana: {},
    peepal: {},
    mango: {},
    tulsi: {},
  });
  const [largestLeafAns, setLargestLeafAns] = useState<LeafId | null>(null);
  const [smallestLeafAns, setSmallestLeafAns] = useState<LeafId | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const warmupDone = curveStep === 4;
  const palmDone =
    yourPalmAnswer === PALM_COMPUTED.yours.totalArea &&
    friendPalmAnswer === PALM_COMPUTED.friend.totalArea &&
    biggerPalmAnswer === 'sister';
  const leavesDone = largestLeafAns === 'banana' && smallestLeafAns === 'tulsi';

  const completedSlides = [
    ...(warmupDone ? [2] : []),
    ...(palmDone ? [3] : []),
    ...(leavesDone ? [4] : []),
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
    if (palmDone && leavesDone) markCompleted('page-6');
  }, [palmDone, leavesDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      setShowClue(false);
      setShowAnswer(true);
      setCurveStep(4);
      setWrongMsg('');
    } else if (slide === 3) {
      setShowClue(false);
      setShowAnswer(true);
      setFriendScanned(true);
      setYourPalmAnswer(PALM_COMPUTED.yours.totalArea);
      setFriendPalmAnswer(PALM_COMPUTED.friend.totalArea);
      setBiggerPalmAnswer('sister');
      setWrongMsg('');
    } else if (slide === 4) {
      setShowClue(false);
      setShowAnswer(true);
      setScannedLeaves({ banana: true, peepal: true, mango: true, tulsi: true });
      setLargestLeafAns('banana');
      setSmallestLeafAns('tulsi');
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
      setCurveStep(0);
      setPalmStep(0);
      setFriendScanned(false);
      setMarkBrush('full');
      setPalmMarks({ yours: {}, friend: {} });
      setYourPalmAnswer(null);
      setFriendPalmAnswer(null);
      setBiggerPalmAnswer(null);
      setLeafStep(0);
      setActiveLeaf('banana');
      setScannedLeaves({ banana: false, peepal: false, mango: false, tulsi: false });
      setLeafMarks({ banana: {}, peepal: {}, mango: {}, tulsi: {} });
      setLargestLeafAns(null);
      setSmallestLeafAns(null);
      setVisitedSlides([1]);
    } else if (slide === 2) {
      setCurveStep(0);
    } else if (slide === 3) {
      setPalmStep(0);
      setFriendScanned(false);
      setMarkBrush('full');
      setPalmMarks({ yours: {}, friend: {} });
      setYourPalmAnswer(null);
      setFriendPalmAnswer(null);
      setBiggerPalmAnswer(null);
    } else if (slide === 4) {
      setLeafStep(0);
      setActiveLeaf('banana');
      setScannedLeaves({ banana: false, peepal: false, mango: false, tulsi: false });
      setMarkBrush('full');
      setLeafMarks({ banana: {}, peepal: {}, mango: {}, tulsi: {} });
      setLargestLeafAns(null);
      setSmallestLeafAns(null);
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (slide === 2) {
      if (curveStep < 4) setCurveStep((s) => s + 1);
      else goToSlide(3);
    } else if (slide === 3) {
      if (palmStep < 4) {
        setPalmStep((s) => s + 1);
        setWrongMsg('');
      } else {
        goToSlide(4);
      }
    } else if (slide === 4) {
      if (leafStep < 2) {
        if (leafStep === 1 && !revealAnswers && largestLeafAns !== 'banana') {
          triggerVibrate(
            'need-largest',
            'Please select the leaf with the largest area first!'
          );
          return;
        }
        setLeafStep((s) => s + 1);
        setWrongMsg('');
      } else {
        if (!revealAnswers && smallestLeafAns !== 'tulsi') {
          triggerVibrate(
            'need-smallest',
            'Please select the leaf with the smallest area first!'
          );
          return;
        }
        markCompleted('page-6');
        nextTopic();
      }
    }
  };

  const handlePrev = () => {
    if (slide === 2 && curveStep > 0) {
      setCurveStep((s) => s - 1);
    } else if (slide === 3 && palmStep > 0) {
      setPalmStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide === 4 && leafStep > 0) {
      setLeafStep((s) => s - 1);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(slide - 1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);
  const currentLeaf = LEAVES.find((l) => l.id === activeLeaf) || LEAVES[0];

  const activePalmMode: 'yours' | 'friend' = palmStep <= 2 ? 'yours' : 'friend';
  const activePalmData = PALM_COMPUTED[activePalmMode];
  const activePalmCounts = countMarks(palmMarks[activePalmMode]);
  const activeLeafCounts = countMarks(leafMarks[activeLeaf]);

  const togglePalmCell = (key: string) => {
    setWrongMsg('');
    setPalmMarks((prev) => {
      const current = prev[activePalmMode];
      const next = { ...current };
      if (next[key] === markBrush) delete next[key];
      else next[key] = markBrush;
      return { ...prev, [activePalmMode]: next };
    });
  };

  const toggleLeafCell = (key: string) => {
    setWrongMsg('');
    setLeafMarks((prev) => {
      const current = prev[activeLeaf];
      const next = { ...current };
      if (next[key] === markBrush) delete next[key];
      else next[key] = markBrush;
      return { ...prev, [activeLeaf]: next };
    });
  };

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel={slide <= 2 ? 'Chapter 11' : 'Let Us Do'}
        partLabel={
          slide === 1
            ? 'Intro'
            : slide === 2
            ? `Area · Step ${curveStep + 1}`
            : slide === 3
            ? `Q2 · Step ${palmStep + 1}`
            : leafStep === 0
            ? 'Q3 · Step 1'
            : leafStep === 1
            ? 'Q3 (a)'
            : 'Q3 (b)'
        }
        subtitle={
          slide === 1
            ? 'Approximate Area of Curved Shapes'
            : slide === 2
            ? 'Approximate Area on a 1 cm² Grid'
            : slide === 3
            ? 'Approximate Palm Area Step-by-Step'
            : 'Approximate Leaf Area on 1 cm² Grid'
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
            ? 'Green = Full (1), Blue = More than half (1), Yellow = Half (2 halves = 1), Gray = Less than half (0).'
            : slide === 3
            ? 'Count Green (Full = 1) + Blue (> Half = 1) + Yellow (2 halves = 1) step by step for an approximate area!'
            : 'Green = Full (1), Blue = > Half (1), Yellow = Half (2 halves = 1). Compare all 4 leaves side by side!'
        }
        answerText={
          slide === 2
            ? 'Approximate area: 4 Green + 2 Blue + 1 (from 2 Yellow halves) ≈ 7 cm².'
            : slide === 3
            ? `Approximate areas: Your Palm ≈ ${PALM_COMPUTED.yours.totalArea} cm² · Friend's Palm ≈ ${PALM_COMPUTED.friend.totalArea} cm² · Sister's Palm ≈ ${PALM_COMPUTED.sister.totalArea} cm² (biggest).`
            : `Approximate areas: (a) Banana Leaf (~${LEAVES[0].area} cm²) is largest · (b) Tulsi Leaf (~${LEAVES[3].area} cm²) is smallest.`
        }
      />

      {slide === 1 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center gap-12 px-10">
          <div className="shrink-0 flex items-center gap-6">
            <Mascot3D mood="curious" width={176} height={190} />
            <svg viewBox="0 0 210 180" className="w-56 h-auto shrink-0" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, r) =>
                Array.from({ length: 7 }).map((__, c) => {
                  const highlight =
                    r >= 1 && r <= 4 && c >= 1 && c <= 5
                      ? (r === 2 || r === 3) && c >= 2 && c <= 4
                        ? '#6EE7B7'
                        : '#7DD3FC'
                      : '#FFFFFF';
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={17 + c * 25}
                      y={15 + r * 25}
                      width="25"
                      height="25"
                      fill={highlight}
                      fillOpacity={highlight === '#FFFFFF' ? 1 : 0.82}
                      stroke="#CBD5E1"
                      strokeWidth="1.2"
                    />
                  );
                })
              )}
              <path
                d="M 48 90 C 52 50, 102 38, 162 90 C 102 142, 52 130, 48 90 Z"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3.2"
              />
              <line x1="34" y1="90" x2="156" y2="90" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <div className="max-w-2xl text-left space-y-4">
            <h1 className="text-[52px] font-bold text-slate-900 tracking-tight leading-tight">
              Approximate Area of <span className="text-emerald-600">Curved Shapes</span>
            </h1>
            <p className="text-[22px] text-slate-700 leading-relaxed font-medium">
              Curved shapes don&apos;t fill exact whole boxes, so we count squares on a 1 cm² grid to find their{' '}
              <strong className="text-slate-900">approximate area</strong>!
            </p>
          </div>
        </div>
      ) : slide === 2 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <div
            data-no-tap="true"
            onClick={() => {
              if (curveStep < 4) setCurveStep((s) => s + 1);
            }}
            className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center cursor-pointer"
          >
            {/* Left Open Canvas: 4x4 Curved Shape Warmup with Transparent Dark Outline */}
            <div className="col-span-6 flex flex-col items-center justify-center gap-2">
              <svg
                viewBox="0 0 300 280"
                className="w-full max-w-[430px] max-h-[370px] h-auto"
                aria-label="Curved shape on a 4 by 4 centimeter square grid"
              >
                {WARMUP_GRID.map((row, r) =>
                  row.map((kind, c) => {
                    const x = 40 + c * 55;
                    const y = 30 + r * 55;
                    let fill = '#FFFFFF';
                    let badge: string | null = null;
                    let badgeColor = '#0F172A';

                    if (curveStep >= 1 && kind === 'full') {
                      fill = '#6EE7B7';
                      badge = '1';
                      badgeColor = '#065F46';
                    } else if (curveStep >= 1 && kind === 'more') {
                      fill = '#7DD3FC';
                      badge = '1';
                      badgeColor = '#0369A1';
                    } else if (curveStep >= 2 && kind === 'half') {
                      fill = '#FDE047';
                      badge = '½';
                      badgeColor = '#92400E';
                    } else if (curveStep >= 3 && kind === 'less') {
                      fill = '#E2E8F0';
                      badge = '0';
                      badgeColor = '#64748B';
                    }

                    return (
                      <g key={`${r}-${c}`}>
                        <rect
                          x={x}
                          y={y}
                          width="55"
                          height="55"
                          fill={fill}
                          stroke="#94A3B8"
                          strokeWidth="1.5"
                        />
                        {badge && (
                          <text
                            x={x + 27.5}
                            y={y + 34}
                            textAnchor="middle"
                            fontSize="20"
                            fontWeight="700"
                            fill={badgeColor}
                          >
                            {badge}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}

                <path
                  d="M 67.5 140 C 67.5 104, 72 90, 95 76 C 110 54, 128 42, 150 42 C 172 42, 190 54, 205 74 C 214 86, 218 106, 218 140 C 218 174, 212 195, 202 204 C 190 212, 172 212, 150 212 C 128 212, 110 212, 95 202 C 74 188, 67.5 170, 67.5 140 Z"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="4"
                />

                {curveStep >= 2 && curveStep < 4 && (
                  <g>
                    <path
                      d="M 35 112 L 24 112 L 24 168 L 35 168"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <text x="18" y="145" textAnchor="middle" fontSize="13" fontWeight="700" fill="#B45309">
                      1
                    </text>
                  </g>
                )}

                <text
                  x="150"
                  y="270"
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="700"
                  fill={curveStep === 4 ? '#047857' : '#334155'}
                >
                  {curveStep === 0
                    ? '1 square = 1 cm²'
                    : curveStep === 1
                    ? '4 Green + 2 Blue'
                    : curveStep === 2
                    ? '2 Yellow halves = 1'
                    : curveStep === 3
                    ? '4 + 2 + 1 + 0 ≈ ?'
                    : 'Approximate Area ≈ 7 cm²'}
                </text>
              </svg>

              {curveStep >= 1 && (
                <ColorRuleSpecBar
                  fullSq={4}
                  moreSq={2}
                  showHalf={curveStep >= 2}
                  halfSq={curveStep >= 2 ? 2 : undefined}
                  lessSq={curveStep >= 3 ? 4 : undefined}
                  compact
                />
              )}
            </div>

            {/* Right Open Teaching Panel */}
            <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-10">
              {curveStep === 0 && (
                <div key="c-0" className="space-y-4 animate-step-in">
                  <h2 className="text-[36px] font-bold text-slate-900 leading-tight">
                    How do we find <span className="text-emerald-600">approximate area</span>?
                  </h2>
                  <p className="text-[21px] font-medium text-slate-700 leading-relaxed">
                    Curved shapes do not cover exact straight boxes, so we estimate an{' '}
                    <strong className="text-slate-900">approximate area</strong> using 3 colors:{' '}
                    <strong className="text-emerald-700">Green</strong> (full),{' '}
                    <strong className="text-sky-700">Blue</strong> (&gt; half), and{' '}
                    <strong className="text-amber-700">Yellow</strong> (half)!
                  </p>
                </div>
              )}

              {curveStep === 1 && (
                <div key="c-1" className="space-y-4 animate-step-in">
                  <div className="text-[42px] font-bold leading-none tabular-nums">
                    <span className="text-emerald-600">4 Green</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-sky-600">2 Blue</span>
                  </div>
                  <p className="text-[22px] font-medium text-slate-700 leading-relaxed pt-1">
                    Count <strong className="text-emerald-700">Green</strong> (Full) squares as{' '}
                    <strong className="text-slate-900">1 each</strong>, and{' '}
                    <strong className="text-sky-700">Blue</strong> (More than half) squares as{' '}
                    <strong className="text-slate-900">1 each</strong>!
                  </p>
                </div>
              )}

              {curveStep === 2 && (
                <div key="c-2" className="space-y-4 animate-step-in">
                  <div className="text-[44px] font-bold text-amber-600 leading-none tabular-nums">
                    2 Yellow Halves = 1
                  </div>
                  <p className="text-[22px] font-medium text-slate-700 leading-relaxed pt-1">
                    Two <strong className="text-amber-700">Yellow</strong> (Half) squares join together to make{' '}
                    <strong className="text-slate-900">1 whole square</strong>!
                  </p>
                </div>
              )}

              {curveStep === 3 && (
                <div key="c-3" className="space-y-4 animate-step-in">
                  <div className="text-[32px] font-bold text-slate-500 leading-none">
                    Gray Tiny Corners (&lt; Half) = <span className="text-slate-800">0</span>
                  </div>
                  <div className="text-[48px] font-bold leading-none tabular-nums pt-1">
                    <span className="text-emerald-600">4</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-sky-600">2</span>
                    <span className="text-slate-400 mx-2">+</span>
                    <span className="text-amber-600">1</span>
                  </div>
                  <h2 className="text-[28px] font-bold text-slate-900 leading-snug">
                    Skip tiny corners! What is the approximate area?
                  </h2>
                </div>
              )}

              {curveStep === 4 && (
                <div key="c-4" className="space-y-3 animate-step-in">
                  <div className="text-[16px] font-semibold text-emerald-700">
                    Approximate Area (for curved shapes)
                  </div>
                  <div className="text-[48px] font-bold leading-tight tabular-nums text-slate-900">
                    4 + 2 + 1 ≈ <span className="text-emerald-600">7 cm²</span>
                  </div>
                  <p className="text-[21px] font-medium text-slate-700 leading-relaxed">
                    This square-counting rule gives an <strong className="text-slate-900">approximate</strong> area (not exact like straight rectangles).
                  </p>
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={curveStep}
            total={5}
            completedFlags={[
              curveStep > 0,
              curveStep > 1,
              curveStep > 2,
              curveStep > 3,
              curveStep === 4,
            ]}
            onSelect={(idx) => setCurveStep(idx)}
          />
        </div>
      ) : slide === 3 ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            2. Trace your palm on the square grid given below and find the approximate area of your palm. Compare the area of your palm with your friend&apos;s palm. Who has a bigger palm?
          </QuestionHeader>

          {palmStep < 4 ? (
            <div
              data-no-tap="true"
              className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center"
            >
              {/* LEFT — Big Clean Single Palm Grid (Transparent Inside + Dark Outline) */}
              <div className="col-span-6 flex flex-col items-center justify-center gap-2">
                <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold text-slate-900">
                    {activePalmData.label}
                  </span>
                  <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 tabular-nums">
                    {palmStep === 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFriendScanned((prev) => !prev);
                          setWrongMsg('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
                      >
                        <Sparkles size={14} />
                        <span>{friendScanned ? 'Squares Highlighted' : 'Highlight Squares'}</span>
                      </button>
                    )}
                    {palmStep >= 2 && activePalmCounts.totalCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPalmMarks((prev) => ({ ...prev, [activePalmMode]: {} }))
                        }
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <RotateCcw size={13} />
                        <span>Clear ({activePalmCounts.totalCount})</span>
                      </button>
                    )}
                  </div>
                </div>

                {palmStep >= 2 && (
                  <MarkBrushBar active={markBrush} onSelect={setMarkBrush} />
                )}

                <svg
                  viewBox="0 0 264 264"
                  onClick={() => {
                    if (palmStep < 2) setPalmStep((s) => s + 1);
                  }}
                  className="w-full max-w-[375px] max-h-[340px] h-auto cursor-pointer"
                  aria-label={`${activePalmData.label} traced on 1 cm square grid`}
                >
                  {activePalmData.grid.map((row, r) =>
                    row.map((kind, c) => {
                      const key = `${r}-${c}`;
                      const isTappable = kind !== 'outside' && palmStep >= 2;
                      const userMark = palmStep >= 2 ? palmMarks[activePalmMode][key] : undefined;

                      const showFull =
                        (palmStep <= 2 && palmStep >= 0) ||
                        (palmStep === 3 && (friendScanned || revealAnswers));
                      const showMore =
                        (palmStep <= 2 && palmStep >= 1) ||
                        (palmStep === 3 && (friendScanned || revealAnswers));
                      const showHalf =
                        (palmStep <= 2 && palmStep >= 2) ||
                        (palmStep === 3 && (friendScanned || revealAnswers));

                      const showKind =
                        (kind === 'full' && showFull) ||
                        (kind === 'more' && showMore) ||
                        (kind === 'half' && showHalf);

                      const effectiveKind: MarkKind | null = userMark
                        ? userMark
                        : showKind && (kind === 'full' || kind === 'more' || kind === 'half')
                        ? kind
                        : null;
                      const meta = effectiveKind ? MARK_META[effectiveKind] : null;
                      const fill = meta ? meta.fill : '#FFFFFF';
                      const strokeColor = userMark && meta ? meta.border : '#CBD5E1';

                      return (
                        <g
                          key={key}
                          onClick={(e) => {
                            if (isTappable) {
                              e.stopPropagation();
                              togglePalmCell(key);
                            }
                          }}
                        >
                          <rect
                            x={12 + c * 20}
                            y={12 + r * 20}
                            width="20"
                            height="20"
                            fill={fill}
                            stroke={strokeColor}
                            strokeWidth={userMark ? '1.8' : '1'}
                          />
                          {userMark && meta && (
                            <text
                              x={12 + c * 20 + 10}
                              y={12 + r * 20 + 14}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="700"
                              fill={meta.text}
                              className="pointer-events-none"
                            >
                              {meta.badge}
                            </text>
                          )}
                        </g>
                      );
                    })
                  )}
                  <g
                    transform={`translate(132 132) scale(${activePalmData.scale}) translate(-132 -132)`}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                    className="pointer-events-none"
                  >
                    <path d={PALM_PATH} />
                  </g>
                </svg>

                <ColorRuleSpecBar
                  fullSq={
                    palmStep <= 2 || friendScanned || revealAnswers
                      ? activePalmData.fullSq
                      : undefined
                  }
                  moreSq={
                    palmStep === 1 || palmStep === 2 || (palmStep === 3 && (friendScanned || revealAnswers))
                      ? activePalmData.moreSq
                      : undefined
                  }
                  halfSq={
                    palmStep === 2 || (palmStep === 3 && (friendScanned || revealAnswers))
                      ? activePalmData.halfSq
                      : undefined
                  }
                  compact
                />
              </div>

              {/* RIGHT — Clean 1-by-1 Teaching & Questions */}
              <div className="col-span-6 flex flex-col justify-center gap-5 border-l border-slate-200 pl-10">
                {palmStep === 0 && (
                  <div key="p-0" className="space-y-4 animate-step-in">
                    <div className="text-[18px] font-semibold text-emerald-700">
                      Your Palm · Step 1
                    </div>
                    <div className="text-[50px] font-bold text-emerald-600 leading-none tabular-nums">
                      {PALM_COMPUTED.yours.fullSq} Green Squares
                    </div>
                    <p className="text-[22px] font-medium text-slate-700 leading-relaxed">
                      <strong className="text-emerald-700">Green</strong> means a{' '}
                      <strong className="text-slate-900">Full</strong> square. Each green square counts as{' '}
                      <strong className="text-slate-900">1 cm²</strong>!
                    </p>
                  </div>
                )}

                {palmStep === 1 && (
                  <div key="p-1" className="space-y-4 animate-step-in">
                    <div className="text-[18px] font-semibold text-sky-700">
                      Your Palm · Step 2
                    </div>
                    <div className="text-[44px] font-bold leading-none tabular-nums">
                      <span className="text-emerald-600">{PALM_COMPUTED.yours.fullSq} Green</span>
                      <span className="text-slate-400 mx-2.5">+</span>
                      <span className="text-sky-600">{PALM_COMPUTED.yours.moreSq} Blue</span>
                    </div>
                    <p className="text-[22px] font-medium text-slate-700 leading-relaxed">
                      <strong className="text-sky-700">Blue</strong> means{' '}
                      <strong className="text-slate-900">More than half</strong> full — count each blue square as{' '}
                      <strong className="text-slate-900">1 cm²</strong> too!
                    </p>
                  </div>
                )}

                {palmStep === 2 && (
                  <div key="p-2" className="space-y-4 animate-step-in">
                    <div className="text-[18px] font-semibold text-amber-700">
                      Your Palm · Step 3
                    </div>
                    <div className="text-[42px] font-bold leading-none tabular-nums">
                      <span className="text-emerald-600">{PALM_COMPUTED.yours.fullSq}</span>
                      <span className="text-slate-400 mx-2">+</span>
                      <span className="text-sky-600">{PALM_COMPUTED.yours.moreSq}</span>
                      <span className="text-slate-400 mx-2">+</span>
                      <span className="text-amber-600">{PALM_COMPUTED.yours.halfSq / 2}</span>
                      <span className="text-lg font-semibold text-amber-700 ml-2">
                        ({PALM_COMPUTED.yours.halfSq} Yellow halves)
                      </span>
                    </div>
                    <div className="text-[22px] font-bold text-slate-900">
                      Add them up! What is Your Palm&apos;s approximate area?
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[24, 31, 44].map((n) => {
                        const isRight = yourPalmAnswer === n && n === PALM_COMPUTED.yours.totalArea;
                        const isWrong = yourPalmAnswer === n && n !== PALM_COMPUTED.yours.totalArea;
                        const isShaking = shakeKey === `palm1-${n}`;
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              setYourPalmAnswer(n);
                              if (n === PALM_COMPUTED.yours.totalArea) setWrongMsg('');
                              else
                                triggerVibrate(
                                  `palm1-${n}`,
                                  `Add ${PALM_COMPUTED.yours.fullSq} Green + ${PALM_COMPUTED.yours.moreSq} Blue + ${PALM_COMPUTED.yours.halfSq / 2} (from ${PALM_COMPUTED.yours.halfSq} Yellow halves)!`
                                );
                            }}
                            className={`min-h-[60px] rounded-xl border font-semibold text-xl cursor-pointer tabular-nums transition-colors ${
                              isShaking ? 'animate-vibrate ' : ''
                            }${
                              isRight
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : isWrong
                                ? 'bg-rose-100 border-rose-500 text-rose-900'
                                : 'bg-white/90 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                            }`}
                          >
                            ~{n} cm²
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {palmStep === 3 && (
                  <div key="p-3" className="space-y-4 animate-step-in">
                    <div className="text-[18px] font-semibold text-orange-700">
                      Friend&apos;s Palm · Step 4
                    </div>
                    {friendScanned || revealAnswers ? (
                      <div className="text-[40px] font-bold leading-none tabular-nums">
                        <span className="text-emerald-600">{PALM_COMPUTED.friend.fullSq} Green</span>
                        <span className="text-slate-400 mx-2">+</span>
                        <span className="text-sky-600">{PALM_COMPUTED.friend.moreSq} Blue</span>
                        <span className="text-slate-400 mx-2">+</span>
                        <span className="text-amber-600">{PALM_COMPUTED.friend.halfSq / 2}</span>
                        <span className="text-lg font-semibold text-amber-700 ml-2">
                          ({PALM_COMPUTED.friend.halfSq} Yellow)
                        </span>
                      </div>
                    ) : (
                      <p className="text-[21px] font-medium text-slate-700 leading-relaxed">
                        Click <strong className="text-amber-700">Highlight Squares</strong> above the grid to see Friend&apos;s Green, Blue, and Yellow squares!
                      </p>
                    )}
                    <div className="text-[22px] font-bold text-slate-900">
                      What is Friend&apos;s Palm&apos;s approximate area?
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[18, 24, 31].map((n) => {
                        const isRight = friendPalmAnswer === n && n === PALM_COMPUTED.friend.totalArea;
                        const isWrong = friendPalmAnswer === n && n !== PALM_COMPUTED.friend.totalArea;
                        const isShaking = shakeKey === `palm2-${n}`;
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              setFriendScanned(true);
                              setFriendPalmAnswer(n);
                              if (n === PALM_COMPUTED.friend.totalArea) setWrongMsg('');
                              else
                                triggerVibrate(
                                  `palm2-${n}`,
                                  "Add Green + Blue + (Yellow halves ÷ 2) on Friend's Palm!"
                                );
                            }}
                            className={`min-h-[60px] rounded-xl border font-semibold text-xl cursor-pointer tabular-nums transition-colors ${
                              isShaking ? 'animate-vibrate ' : ''
                            }${
                              isRight
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : isWrong
                                ? 'bg-rose-100 border-rose-500 text-rose-900'
                                : 'bg-white/90 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                            }`}
                          >
                            ~{n} cm²
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Step 4: Clear Prompt + Big 3-Palm Interactive Cards (No duplicate button row) */
            <div data-no-tap="true" className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xl font-bold text-slate-900">
                  Compare all 3 palms — tap the palm with the biggest approximate area:
                </span>
                <ColorRuleSpecBar compact />
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-3 gap-5 items-stretch">
                {(['friend', 'yours', 'sister'] as PalmId[]).map((pid) => {
                  const p = PALM_COMPUTED[pid];
                  const isRight = biggerPalmAnswer === pid && pid === 'sister';
                  const isWrong = biggerPalmAnswer === pid && pid !== 'sister';
                  const isShaking = shakeKey === `bigpalm-${pid}`;
                  const showArea =
                    biggerPalmAnswer === 'sister' ||
                    revealAnswers ||
                    (pid === 'yours' && yourPalmAnswer === PALM_COMPUTED.yours.totalArea) ||
                    (pid === 'friend' && friendPalmAnswer === PALM_COMPUTED.friend.totalArea);

                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        setBiggerPalmAnswer(pid);
                        if (pid === 'sister') setWrongMsg('');
                        else
                          triggerVibrate(
                            `bigpalm-${pid}`,
                            "Compare all 3 palms' Green, Blue, and Yellow counts — pick the biggest palm!"
                          );
                      }}
                      className={`p-3.5 rounded-2xl border flex flex-col items-center justify-between gap-2 cursor-pointer transition-colors text-left ${
                        isShaking ? 'animate-vibrate ' : ''
                      }${
                        isRight
                          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400'
                          : 'bg-white/85 border-slate-200 hover:bg-white hover:border-blue-400'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between gap-2 px-1">
                        <span className="text-lg font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{p.label}</span>
                          {isRight && <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />}
                        </span>
                        <span className="text-base font-bold text-emerald-700 tabular-nums">
                          {showArea ? `≈ ${p.totalArea} cm²` : '? cm²'}
                        </span>
                      </div>

                      <svg viewBox="0 0 264 264" className="w-full max-h-[280px] h-auto" aria-label={p.label}>
                        {p.grid.map((row, r) =>
                          row.map((kind, c) => {
                            const fill =
                              kind === 'full'
                                ? '#6EE7B7'
                                : kind === 'more'
                                ? '#7DD3FC'
                                : kind === 'half'
                                ? '#FDE047'
                                : '#FFFFFF';
                            return (
                              <rect
                                key={`${r}-${c}`}
                                x={12 + c * 20}
                                y={12 + r * 20}
                                width="20"
                                height="20"
                                fill={fill}
                                stroke="#CBD5E1"
                                strokeWidth="0.9"
                              />
                            );
                          })
                        )}
                        <g
                          transform={`translate(132 132) scale(${p.scale}) translate(-132 -132)`}
                          fill="none"
                          stroke="#0F172A"
                          strokeWidth="3.2"
                          strokeLinejoin="round"
                        >
                          <path d={PALM_PATH} />
                        </g>
                      </svg>

                      <div className="w-full flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[15px] font-bold tabular-nums">
                        <span className="text-emerald-700">Green: {p.fullSq}</span>
                        <span className="text-sky-700">Blue: {p.moreSq}</span>
                        <span className="text-amber-700">
                          Yellow: {p.halfSq} (={p.halfSq / 2})
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <StepDots
            current={palmStep}
            total={5}
            completedFlags={[
              palmStep > 0,
              palmStep > 1,
              yourPalmAnswer === PALM_COMPUTED.yours.totalArea,
              friendPalmAnswer === PALM_COMPUTED.friend.totalArea,
              biggerPalmAnswer === 'sister',
            ]}
            onSelect={(i) => {
              setPalmStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            3. Collect leaves of different kinds. Put them on a square grid and find their area. (a) Name the leaf with the largest area. (b) Name the leaf with the smallest area.
          </QuestionHeader>

          {leafStep === 0 ? (
            /* Step 0: Inspect Leaves One-by-One with Transparent Dark Outline + Clear Color Specification */
            <div
              data-no-tap="true"
              className="flex-1 min-h-0 grid grid-cols-12 gap-8 items-center"
            >
              <div className="col-span-6 flex flex-col items-center justify-center gap-2">
                <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {LEAVES.map((leaf) => (
                      <button
                        key={leaf.id}
                        type="button"
                        onClick={() => {
                          setActiveLeaf(leaf.id);
                          setWrongMsg('');
                        }}
                        className={`px-3 py-1 rounded-full border text-sm font-semibold cursor-pointer transition-colors ${
                          activeLeaf === leaf.id
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white/85 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        {leaf.name}
                      </button>
                    ))}
                  </div>
                </div>

                <MarkBrushBar active={markBrush} onSelect={setMarkBrush} />

                <svg
                  viewBox="0 0 264 224"
                  className="w-full max-w-[420px] max-h-[305px] h-auto"
                  aria-label={`${currentLeaf.name} on 1 cm square grid`}
                >
                  {currentLeaf.grid.map((row, r) =>
                    row.map((kind, c) => {
                      const key = `${r}-${c}`;
                      const isTappable = kind !== 'outside';
                      const userMark = leafMarks[activeLeaf][key];
                      const scanned = scannedLeaves[activeLeaf] || revealAnswers;

                      const effectiveKind: MarkKind | null = userMark
                        ? userMark
                        : scanned && (kind === 'full' || kind === 'more' || kind === 'half')
                        ? kind
                        : null;
                      const meta = effectiveKind ? MARK_META[effectiveKind] : null;
                      const fill = meta ? meta.fill : '#FFFFFF';
                      const strokeColor = userMark && meta ? meta.border : '#CBD5E1';

                      return (
                        <g
                          key={key}
                          onClick={() => {
                            if (isTappable) toggleLeafCell(key);
                          }}
                          className={isTappable ? 'cursor-pointer' : ''}
                        >
                          <rect
                            x={12 + c * 20}
                            y={12 + r * 20}
                            width="20"
                            height="20"
                            fill={fill}
                            stroke={strokeColor}
                            strokeWidth={userMark ? '1.8' : '1'}
                          />
                          {userMark && meta && (
                            <text
                              x={12 + c * 20 + 10}
                              y={12 + r * 20 + 14}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="700"
                              fill={meta.text}
                              className="pointer-events-none"
                            >
                              {meta.badge}
                            </text>
                          )}
                        </g>
                      );
                    })
                  )}
                  <g className="pointer-events-none">{getLeafDarkOutline(currentLeaf.id)}</g>
                </svg>

                <div className="w-full max-w-[460px] flex items-center justify-between gap-2 text-sm tabular-nums">
                  <div className="flex items-center gap-3 font-semibold text-slate-700">
                    <span>
                      Marked: <span className="text-emerald-700">{activeLeafCounts.full}G</span> ·{' '}
                      <span className="text-sky-700">{activeLeafCounts.more}B</span> ·{' '}
                      <span className="text-amber-700">{activeLeafCounts.half}Y</span>
                    </span>
                    {activeLeafCounts.totalCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLeafMarks((prev) => ({ ...prev, [activeLeaf]: {} }))
                        }
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <RotateCcw size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setScannedLeaves((s) => ({ ...s, [activeLeaf]: !s[activeLeaf] }));
                      setWrongMsg('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
                  >
                    <Sparkles size={14} />
                    <span>
                      {scannedLeaves[activeLeaf] ? 'Squares Highlighted' : 'Highlight Squares'}
                    </span>
                  </button>
                </div>
              </div>

              {/* RIGHT — Color Meaning + Exact Green/Blue/Yellow Specification */}
              <div className="col-span-6 flex flex-col justify-center gap-4 border-l border-slate-200 pl-10">
                <div className="text-xl font-bold text-slate-900">
                  {currentLeaf.name} · Square Count
                </div>

                <div className="space-y-2.5 text-base tabular-nums">
                  <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="flex items-center gap-2.5 font-semibold text-emerald-900">
                      <span className="w-4 h-4 rounded-xs bg-[#6EE7B7] border border-emerald-600 inline-block" />
                      <span>Green squares (Full = 1 each)</span>
                    </span>
                    <span className="text-lg font-bold text-emerald-700">
                      {scannedLeaves[activeLeaf] || revealAnswers
                        ? currentLeaf.fullSq
                        : activeLeafCounts.totalCount > 0
                        ? activeLeafCounts.full
                        : '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200">
                    <span className="flex items-center gap-2.5 font-semibold text-sky-900">
                      <span className="w-4 h-4 rounded-xs bg-[#7DD3FC] border border-sky-600 inline-block" />
                      <span>Blue squares (&gt; Half = 1 each)</span>
                    </span>
                    <span className="text-lg font-bold text-sky-700">
                      {scannedLeaves[activeLeaf] || revealAnswers
                        ? currentLeaf.moreSq
                        : activeLeafCounts.totalCount > 0
                        ? activeLeafCounts.more
                        : '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
                    <span className="flex items-center gap-2.5 font-semibold text-amber-900">
                      <span className="w-4 h-4 rounded-xs bg-[#FDE047] border border-amber-600 inline-block" />
                      <span>Yellow squares (2 halves = 1)</span>
                    </span>
                    <span className="text-lg font-bold text-amber-700">
                      {scannedLeaves[activeLeaf] || revealAnswers
                        ? `${currentLeaf.halfSq} (= ${currentLeaf.halfSq / 2})`
                        : activeLeafCounts.totalCount > 0
                        ? `${activeLeafCounts.half} (= ${activeLeafCounts.half / 2})`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/90 border border-slate-200 text-lg font-bold text-slate-900 tabular-nums">
                  <span>Approximate Area</span>
                  <span className="text-emerald-700">
                    {scannedLeaves[activeLeaf] || revealAnswers
                      ? `≈ ${currentLeaf.area} cm²`
                      : activeLeafCounts.totalCount > 0
                      ? `≈ ${activeLeafCounts.approxArea} cm²`
                      : 'Select brush & tap or Highlight'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Steps 1 & 2: Top Question + Big Center Box with All 4 Leaves Together + Bottom Option Buttons */
            <div data-no-tap="true" className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
              <ColorRuleSpecBar />

              <div className="flex-1 min-h-0 grid grid-cols-4 gap-3.5 items-stretch">
                {LEAVES.map((leaf) => {
                  const pickedLargest = leafStep === 1 && largestLeafAns === leaf.id;
                  const pickedSmallest = leafStep === 2 && smallestLeafAns === leaf.id;
                  const isRight =
                    (leafStep === 1 && pickedLargest && leaf.id === 'banana') ||
                    (leafStep === 2 && pickedSmallest && leaf.id === 'tulsi');
                  const isWrong = (pickedLargest && leaf.id !== 'banana') || (pickedSmallest && leaf.id !== 'tulsi');

                  return (
                    <div
                      key={leaf.id}
                      onClick={() => {
                        if (leafStep === 1) {
                          setLargestLeafAns(leaf.id);
                          if (leaf.id === 'banana') setWrongMsg('');
                          else
                            triggerVibrate(
                              `lbig-${leaf.id}`,
                              'Check the Green, Blue, and Yellow squares — pick the leaf covering the most squares!'
                            );
                        } else {
                          setSmallestLeafAns(leaf.id);
                          if (leaf.id === 'tulsi') setWrongMsg('');
                          else
                            triggerVibrate(
                              `lsmall-${leaf.id}`,
                              'Look at all 4 grids — pick the tiniest leaf covering the fewest squares!'
                            );
                        }
                      }}
                      className={`p-2.5 rounded-2xl border flex flex-col items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        isRight
                          ? 'bg-emerald-50 border-emerald-500'
                          : isWrong
                          ? 'bg-rose-50 border-rose-400'
                          : 'bg-white/85 border-slate-200 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between px-1">
                        <span className="text-base font-bold text-slate-900">{leaf.name}</span>
                        <span className="text-sm font-bold text-emerald-700 tabular-nums">
                          {leavesDone ||
                          revealAnswers ||
                          (leafStep === 2 && leaf.id === 'banana' && largestLeafAns === 'banana')
                            ? `≈ ${leaf.area} cm²`
                            : '? cm²'}
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 264 224"
                        className="w-full max-h-[215px] h-auto"
                        aria-label={`${leaf.name} on 1 cm square grid`}
                      >
                        {leaf.grid.map((row, r) =>
                          row.map((kind, c) => {
                            const fill =
                              kind === 'full'
                                ? '#6EE7B7'
                                : kind === 'more'
                                ? '#7DD3FC'
                                : kind === 'half'
                                ? '#FDE047'
                                : '#FFFFFF';
                            return (
                              <rect
                                key={`${r}-${c}`}
                                x={12 + c * 20}
                                y={12 + r * 20}
                                width="20"
                                height="20"
                                fill={fill}
                                stroke="#CBD5E1"
                                strokeWidth="0.9"
                              />
                            );
                          })
                        )}
                        <g>{getLeafDarkOutline(leaf.id)}</g>
                      </svg>

                      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[13px] font-bold tabular-nums">
                        <span className="text-emerald-700">Green: {leaf.fullSq}</span>
                        <span className="text-sky-700">Blue: {leaf.moreSq}</span>
                        <span className="text-amber-700">
                          Yellow: {leaf.halfSq} (={leaf.halfSq / 2})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* BOTTOM — Clear Answer Choice Buttons */}
              <div className="grid grid-cols-4 gap-3.5 shrink-0">
                {LEAVES.map((l) => {
                  const isRight =
                    leafStep === 1
                      ? largestLeafAns === l.id && l.id === 'banana'
                      : smallestLeafAns === l.id && l.id === 'tulsi';
                  const isWrong =
                    leafStep === 1
                      ? largestLeafAns === l.id && l.id !== 'banana'
                      : smallestLeafAns === l.id && l.id !== 'tulsi';
                  const isShaking =
                    leafStep === 1 ? shakeKey === `lbig-${l.id}` : shakeKey === `lsmall-${l.id}`;

                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        if (leafStep === 1) {
                          setLargestLeafAns(l.id);
                          if (l.id === 'banana') setWrongMsg('');
                          else
                            triggerVibrate(
                              `lbig-${l.id}`,
                              'Check the Green, Blue, and Yellow squares — pick the leaf covering the most squares!'
                            );
                        } else {
                          setSmallestLeafAns(l.id);
                          if (l.id === 'tulsi') setWrongMsg('');
                          else
                            triggerVibrate(
                              `lsmall-${l.id}`,
                              'Look at all 4 grids — pick the tiniest leaf covering the fewest squares!'
                            );
                        }
                      }}
                      className={`min-h-[54px] px-3 rounded-xl border font-semibold text-base cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                        isShaking ? 'animate-vibrate ' : ''
                      }${
                        isRight
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : isWrong
                          ? 'bg-rose-100 border-rose-500 text-rose-900'
                          : 'bg-white/90 border-slate-200 text-slate-900 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      <span>{l.name}</span>
                      {isRight && <CheckCircle2 size={18} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <StepDots
            current={leafStep}
            total={3}
            completedFlags={[
              Object.values(scannedLeaves).some(Boolean) || leafStep > 0,
              largestLeafAns === 'banana',
              smallestLeafAns === 'tulsi',
            ]}
            onSelect={(i) => {
              if (i > 1 && leafStep === 1 && !revealAnswers && largestLeafAns !== 'banana') {
                triggerVibrate(
                  'need-largest',
                  'Please select the leaf with the largest area first!'
                );
                return;
              }
              setLeafStep(i);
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
            : (slide === 2 && warmupDone) ||
              (slide === 3 && (palmDone || (palmStep === 4 && biggerPalmAnswer === 'sister'))) ||
              (slide === 4 && leavesDone)
            ? 'dance'
            : 'curious'
        }
        tone={
          wrongMsg
            ? 'error'
            : (slide === 2 && warmupDone) ||
              (slide === 3 && (palmDone || (palmStep === 4 && biggerPalmAnswer === 'sister'))) ||
              (slide === 4 && leavesDone)
            ? 'success'
            : 'neutral'
        }
        message={
          slide === 1
            ? 'Learn how Green, Blue, and Yellow squares give an approximate area!'
            : slide === 2
            ? curveStep === 0
              ? 'Tap the grid or Next Step to learn the Green, Blue, and Yellow rules.'
              : curveStep === 1
              ? 'Green (Full) = 1 and Blue (> Half) = 1! Tap Next Step for Yellow halves.'
              : curveStep === 2
              ? '2 Yellow halves make 1 whole square! Tap Next Step for tiny corners.'
              : curveStep === 3
              ? 'Add 4 + 2 + 1! Tap Next Step to see the approximate area.'
              : 'Approximate area ≈ 7 cm²! Ready to measure palms on the next slide.'
            : wrongMsg
            ? wrongMsg
            : slide === 3
            ? palmStep === 0
              ? 'Step 1: Count Green (Full) squares on Your Palm, then tap Next Step.'
              : palmStep === 1
              ? 'Step 2: Now add Blue (> Half) squares, then tap Next Step.'
              : palmStep === 2
              ? 'Step 3: Add 2 Yellow halves (= 1) and choose Your Palm approximate area!'
              : palmStep === 3
              ? "Step 4: Highlight Friend's Palm squares and find its approximate area."
              : palmDone || biggerPalmAnswer === 'sister'
              ? `All 3 palms compared! Sister's Palm (~${PALM_COMPUTED.sister.totalArea} cm²) has the biggest approximate area.`
              : 'Compare all 3 palms side by side and tap the biggest one!'
            : leafStep === 0
            ? 'Tap each leaf and click Highlight Squares to inspect its Green, Blue, and Yellow squares.'
            : leafStep === 1
            ? largestLeafAns === 'banana'
              ? `Correct! Banana Leaf (~${LEAVES[0].area} cm²) has the largest approximate area.`
              : 'Compare all 4 leaves in the big grid box and tap the largest one below!'
            : leavesDone
            ? `Solved! Banana Leaf (~${LEAVES[0].area} cm²) is largest and Tulsi Leaf (~${LEAVES[3].area} cm²) is smallest.`
            : 'Compare all 4 leaves in the big grid box and tap the smallest one below!'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={
          slide === 1
            ? 'Start Activity'
            : slide === 2
            ? curveStep < 4
              ? 'Next Step'
              : 'Next Part'
            : slide === 3
            ? palmStep < 4
              ? 'Next Step'
              : 'Next Part'
            : leafStep < 2
            ? 'Next Step'
            : 'Next Page'
        }
        onNext={handleNext}
      />
    </LessonStage>
  );
};
