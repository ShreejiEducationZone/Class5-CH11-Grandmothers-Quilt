import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bot, CheckCircle2, Dices, RotateCcw, Trophy, User } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import { Dice3D } from './Dice3D';
import { Mascot3D } from '../mascot/Mascot3D';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  QuestionHeader,
  SlideMeta,
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Ready?' },
  { id: 2, label: 'Play Game' },
];

const GRID_R = 7;
const GRID_C = 9;
const CELL = 42;
const OX = 22;
const OY = 22;
const VB_W = OX * 2 + GRID_C * CELL; // 422
const VB_H = OY * 2 + GRID_R * CELL; // 338

type Owner = 'you' | 'ai';
type TurnPhase = 'roll' | 'place' | 'count' | 'ai-turn' | 'over';

interface BoundaryEdge {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number;
  ny: number;
}

interface AiCursorState {
  visible: boolean;
  x: number;
  y: number;
  clicking: boolean;
}

function calcPerimeter(cells: ReadonlySet<string>): number {
  let p = 0;
  for (const key of cells) {
    const [r, c] = key.split(',').map(Number);
    if (!cells.has(`${r - 1},${c}`)) p++;
    if (!cells.has(`${r + 1},${c}`)) p++;
    if (!cells.has(`${r},${c - 1}`)) p++;
    if (!cells.has(`${r},${c + 1}`)) p++;
  }
  return p;
}

function getBoundaryEdges(cells: ReadonlySet<string>): BoundaryEdge[] {
  const edges: BoundaryEdge[] = [];
  for (const key of cells) {
    const [r, c] = key.split(',').map(Number);
    if (!cells.has(`${r - 1},${c}`)) {
      edges.push({ id: `${r},${c},t`, x1: c, y1: r, x2: c + 1, y2: r, nx: 0, ny: -1 });
    }
    if (!cells.has(`${r + 1},${c}`)) {
      edges.push({ id: `${r},${c},b`, x1: c, y1: r + 1, x2: c + 1, y2: r + 1, nx: 0, ny: 1 });
    }
    if (!cells.has(`${r},${c - 1}`)) {
      edges.push({ id: `${r},${c},l`, x1: c, y1: r, x2: c, y2: r + 1, nx: -1, ny: 0 });
    }
    if (!cells.has(`${r},${c + 1}`)) {
      edges.push({ id: `${r},${c},r`, x1: c + 1, y1: r, x2: c + 1, y2: r + 1, nx: 1, ny: 0 });
    }
  }
  return edges;
}

function isAdjacentToSet(cells: ReadonlySet<string>, r: number, c: number): boolean {
  if (cells.size === 0) return true;
  return (
    cells.has(`${r - 1},${c}`) ||
    cells.has(`${r + 1},${c}`) ||
    cells.has(`${r},${c - 1}`) ||
    cells.has(`${r},${c + 1}`)
  );
}

function isAdjacentToBoard(board: ReadonlyMap<string, Owner>, r: number, c: number): boolean {
  if (board.size === 0) return true;
  return (
    board.has(`${r - 1},${c}`) ||
    board.has(`${r + 1},${c}`) ||
    board.has(`${r},${c - 1}`) ||
    board.has(`${r},${c + 1}`)
  );
}

function pickAiMove(existingBoard: Map<string, Owner>, roll: number): string[] | null {
  const working = new Set<string>(existingBoard.keys());
  const added: string[] = [];

  for (let i = 0; i < roll; i++) {
    const remainingAfter = roll - i - 1;
    const candidates: Array<{ key: string; newP: number; score: number }> = [];

    for (let r = 0; r < GRID_R; r++) {
      for (let c = 0; c < GRID_C; c++) {
        const key = `${r},${c}`;
        if (working.has(key)) continue;
        if (working.size === 0 && (r !== 3 || c !== 4)) continue;
        if (working.size === 0 || isAdjacentToSet(working, r, c)) {
          const test = new Set(working);
          test.add(key);
          const newP = calcPerimeter(test);
          let score = 0;
          if (newP > 24) {
            score = 10000 + (newP - 24);
          } else if (remainingAfter === 0) {
            score = newP === 24 ? -1000 : 24 - newP;
          } else {
            score = Math.abs(24 - (newP + remainingAfter * 1.2));
          }
          candidates.push({ key, newP, score });
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.score - b.score);
    const chosen = candidates[0];
    working.add(chosen.key);
    added.push(chosen.key);
  }

  return calcPerimeter(working) <= 24 ? added : null;
}

function buildPerimeterChoices(truePerim: number): number[] {
  if (truePerim <= 4) return [4, 6, 8];
  if (truePerim >= 24) return [20, 22, 24];
  return [truePerim - 2, truePerim, truePerim + 2];
}

export const Page16: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const {
    revealAnswers,
    setRevealAnswers,
    markCompleted,
    prevTopic,
  } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [chapterCompleted, setChapterCompleted] = useState<boolean>(false);

  // Game state on Slide 2
  const [board, setBoard] = useState<Map<string, Owner>>(() => new Map());
  const [turn, setTurn] = useState<Owner>('you');
  const [phase, setPhase] = useState<TurnPhase>('roll');
  const [turnTiles, setTurnTiles] = useState<string[]>([]);
  const [pendingSquares, setPendingSquares] = useState<number>(0);
  const [lastRoll, setLastRoll] = useState<Record<Owner, number | null>>({ you: null, ai: null });
  const [youRollTrigger, setYouRollTrigger] = useState<number>(0);
  const [aiRollTrigger, setAiRollTrigger] = useState<number>(0);
  const [countedEdgeIds, setCountedEdgeIds] = useState<string[]>([]);
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [winner, setWinner] = useState<Owner | null>(null);
  const [aiMessage, setAiMessage] = useState<string>('Waiting for your first move.');
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  // Visual AI Cursor & click highlight state
  const [aiCursor, setAiCursor] = useState<AiCursorState>({
    visible: false,
    x: 0,
    y: 0,
    clicking: false,
  });
  const [aiClickingCell, setAiClickingCell] = useState<string | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const aiDieRef = useRef<HTMLDivElement | null>(null);
  const gridSvgRef = useRef<SVGSVGElement | null>(null);

  const shakeTimerRef = useRef<number | null>(null);
  const aiTimersRef = useRef<number[]>([]);
  const aiSeqRef = useRef<number>(0);

  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const sharedKeys = new Set<string>(board.keys());
  const sharedPerim = calcPerimeter(sharedKeys);
  const sharedEdges = getBoundaryEdges(sharedKeys);
  const youCount = Array.from(board.values()).filter((v) => v === 'you').length;
  const aiCount = Array.from(board.values()).filter((v) => v === 'ai').length;

  const clearAiTimers = useCallback(() => {
    aiSeqRef.current += 1;
    aiTimersRef.current.forEach((id) => window.clearTimeout(id));
    aiTimersRef.current = [];
  }, []);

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
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
      clearAiTimers();
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, [setMascotVisible, stopTimer, clearAiTimers]);

  useEffect(() => {
    if (winner !== null) markCompleted('page-16');
  }, [winner, markCompleted]);

  useEffect(() => {
    if (!revealAnswers) return;
    if (slide === 2) {
      clearAiTimers();
      setShowClue(false);
      setShowAnswer(true);
      const cleanBoard = new Map<string, Owner>();
      ['1,3', '1,4', '1,5', '2,3'].forEach((k) => cleanBoard.set(k, 'you'));
      cleanBoard.set('0,4', 'ai');
      ['3,3', '3,4', '4,4', '4,5', '5,4', '6,4'].forEach((k) => cleanBoard.set(k, 'you'));
      setBoard(cleanBoard);
      setTurn('you');
      setPhase('over');
      setTurnTiles([]);
      setPendingSquares(0);
      setLastRoll({ you: 6, ai: 1 });
      setCountedEdgeIds([]);
      setWrongChoice(null);
      setAiCursor({ visible: false, x: 0, y: 0, clicking: false });
      setAiClickingCell(null);
      setWinner('you');
      setAiMessage('Shared figure reached Perimeter 24!');
      setWrongMsg('');
    }
  }, [revealAnswers, slide, clearAiTimers]);

  const goToSlide = useCallback(
    (id: number) => {
      clearAiTimers();
      setAiCursor({ visible: false, x: 0, y: 0, clicking: false });
      setAiClickingCell(null);
      setSlide(id);
      setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setShowClue(false);
      setShowAnswer(false);
      setWrongMsg('');
    },
    [clearAiTimers]
  );

  const resetGame = useCallback(() => {
    clearAiTimers();
    setBoard(new Map());
    setTurn('you');
    setPhase('roll');
    setTurnTiles([]);
    setPendingSquares(0);
    setLastRoll({ you: null, ai: null });
    setYouRollTrigger(0);
    setAiRollTrigger(0);
    setCountedEdgeIds([]);
    setWrongChoice(null);
    setWinner(null);
    setAiMessage('Waiting for your first move.');
    setHoveredCell(null);
    setAiCursor({ visible: false, x: 0, y: 0, clicking: false });
    setAiClickingCell(null);
    setWrongMsg('');
  }, [clearAiTimers]);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setRevealAnswers(false);
    resetGame();
    if (slide === 1) {
      setVisitedSlides([1]);
    }
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else {
      clearAiTimers();
      markCompleted('page-16');
      setChapterCompleted(true);
    }
  };

  const handlePrev = () => {
    if (slide > 1) goToSlide(1);
    else prevTopic();
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  // Compute target (x, y) relative to arenaRef for AI's die or a grid cell
  const getAiDieCoords = (): { x: number; y: number } => {
    const arena = arenaRef.current?.getBoundingClientRect();
    const die = aiDieRef.current?.getBoundingClientRect();
    if (!arena || !die) return { x: 860, y: 180 };
    return {
      x: die.left - arena.left + die.width / 2,
      y: die.top - arena.top + die.height / 2,
    };
  };

  const getCellCoords = (r: number, c: number): { x: number; y: number } => {
    const arena = arenaRef.current?.getBoundingClientRect();
    const svg = gridSvgRef.current?.getBoundingClientRect();
    if (!arena || !svg) return { x: 500, y: 200 };
    const scale = Math.min(svg.width / VB_W, svg.height / VB_H);
    const offsetX = (svg.width - VB_W * scale) / 2;
    const offsetY = (svg.height - VB_H * scale) / 2;
    const svgX = OX + (c + 0.5) * CELL;
    const svgY = OY + (r + 0.5) * CELL;
    return {
      x: svg.left - arena.left + offsetX + svgX * scale,
      y: svg.top - arena.top + offsetY + svgY * scale,
    };
  };

  const runAiSequence = useCallback(
    async (startingBoard: Map<string, Owner>) => {
      clearAiTimers();
      const seqId = aiSeqRef.current;

      const wait = (ms: number) =>
        new Promise<boolean>((resolve) => {
          const id = window.setTimeout(() => {
            resolve(aiSeqRef.current === seqId);
          }, ms);
          aiTimersRef.current.push(id);
        });

      setTurn('ai');
      setPhase('ai-turn');
      setAiMessage('AI is moving to roll its 3D die...');

      // 1. Move AI arrow over AI's 3D Die
      const diePos = getAiDieCoords();
      setAiCursor({ visible: true, x: diePos.x + 42, y: diePos.y - 38, clicking: false });
      if (!(await wait(70))) return;
      setAiCursor({ visible: true, x: diePos.x, y: diePos.y, clicking: false });
      if (!(await wait(340))) return;

      // 2. Click AI's 3D Die!
      setAiCursor({ visible: true, x: diePos.x, y: diePos.y, clicking: true });
      const roll = Math.floor(Math.random() * 6) + 1;
      setLastRoll((prev) => ({ ...prev, ai: roll }));
      setAiRollTrigger((n) => n + 1);
      setAiMessage(`AI clicked & rolled ${roll}!`);
      if (!(await wait(200))) return;
      setAiCursor({ visible: true, x: diePos.x, y: diePos.y, clicking: false });

      // Let 3D die tumble & land
      if (!(await wait(680))) return;

      // 3. Pick AI tiles & click-place them one by one on the center grid!
      const addedKeys = pickAiMove(startingBoard, roll);
      if (!addedKeys) {
        setAiCursor({ visible: false, x: diePos.x, y: diePos.y, clicking: false });
        setAiMessage(`AI rolled ${roll}, can't stay ≤ 24 — Your turn!`);
        setTurn('you');
        setPhase('roll');
        return;
      }

      const workingBoard = new Map(startingBoard);
      for (let i = 0; i < addedKeys.length; i++) {
        const key = addedKeys[i];
        const [r, c] = key.split(',').map(Number);
        const cellPos = getCellCoords(r, c);

        setAiCursor({ visible: true, x: cellPos.x, y: cellPos.y, clicking: false });
        setAiMessage(`AI placing tile ${i + 1} of ${addedKeys.length}...`);
        if (!(await wait(320))) return;

        // Click ripple & drop blue tile
        setAiCursor({ visible: true, x: cellPos.x, y: cellPos.y, clicking: true });
        setAiClickingCell(key);
        workingBoard.set(key, 'ai');
        setBoard(new Map(workingBoard));
        if (!(await wait(190))) return;

        setAiCursor({ visible: true, x: cellPos.x, y: cellPos.y, clicking: false });
        setAiClickingCell(null);
        if (!(await wait(100))) return;
      }

      const nextP = calcPerimeter(new Set(workingBoard.keys()));
      if (!(await wait(220))) return;
      setAiCursor({ visible: false, x: 0, y: 0, clicking: false });

      if (nextP === 24) {
        setWinner('ai');
        setPhase('over');
        setAiMessage(`AI rolled ${roll} and hit Perimeter = 24!`);
        markCompleted('page-16');
      } else {
        setAiMessage(`AI rolled ${roll} → New Perimeter = ${nextP}. Your turn!`);
        setTurn('you');
        setPhase('roll');
      }
    },
    [clearAiTimers, markCompleted]
  );

  const handleRollYou = () => {
    if (winner || turn !== 'you' || phase !== 'roll') return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setLastRoll((prev) => ({ ...prev, you: roll }));
    setYouRollTrigger((n) => n + 1);
    setPendingSquares(roll);
    setTurnTiles([]);
    setCountedEdgeIds([]);
    setWrongChoice(null);
    setWrongMsg('');
    setPhase('place');
  };

  const handleClearTurnAndPass = () => {
    const reverted = new Map(board);
    turnTiles.forEach((k) => reverted.delete(k));
    setBoard(reverted);
    setTurnTiles([]);
    setPendingSquares(0);
    setHoveredCell(null);
    setWrongMsg('');
    void runAiSequence(reverted);
  };

  const handleClickCell = (r: number, c: number) => {
    if (winner || turn !== 'you' || phase !== 'place') return;
    const key = `${r},${c}`;

    // Pick back up a tile placed during THIS turn
    if (turnTiles.includes(key)) {
      const nextBoard = new Map(board);
      nextBoard.delete(key);
      setBoard(nextBoard);
      setTurnTiles((prev) => prev.filter((k) => k !== key));
      setPendingSquares((p) => p + 1);
      setWrongMsg('');
      return;
    }

    if (pendingSquares <= 0 || board.has(key)) return;

    if (board.size > 0 && !isAdjacentToBoard(board, r, c)) {
      setWrongMsg('Attach each tile edge-to-edge to the shared figure.');
      return;
    }

    const nextBoard = new Map(board);
    nextBoard.set(key, 'you');
    const newP = calcPerimeter(new Set(nextBoard.keys()));
    const rem = pendingSquares - 1;

    setBoard(nextBoard);
    setTurnTiles((prev) => [...prev, key]);
    setPendingSquares(rem);
    setWrongMsg('');

    if (rem === 0) {
      setHoveredCell(null);
      if (newP > 24) {
        setWrongMsg(
          `Perimeter jumped to ${newP} (> 24)! Tap a dashed coral tile to move it into a corner, or Clear & Pass.`
        );
      } else {
        setTurnTiles([]);
        setCountedEdgeIds([]);
        setWrongChoice(null);
        setPhase('count');
      }
    }
  };

  const handleToggleEdgeCount = (edgeId: string) => {
    if (phase !== 'count') return;
    setCountedEdgeIds((prev) =>
      prev.includes(edgeId) ? prev.filter((id) => id !== edgeId) : [...prev, edgeId]
    );
  };

  const handlePickPerimeter = (choice: number) => {
    if (phase !== 'count') return;
    if (choice === sharedPerim) {
      setWrongChoice(null);
      setWrongMsg('');
      setCountedEdgeIds([]);
      if (sharedPerim === 24) {
        setWinner('you');
        setPhase('over');
        setAiMessage('You reached Perimeter 24 first!');
        markCompleted('page-16');
      } else {
        void runAiSequence(board);
      }
    } else {
      setWrongChoice(choice);
      triggerVibrate(
        `perim-${choice}`,
        `Not ${choice}! Count each 1 along the outer border (tap edges on the grid to count them).`
      );
    }
  };

  // Hover preview while placing tiles
  let previewPerim: number | null = null;
  if (hoveredCell && phase === 'place' && pendingSquares > 0 && !board.has(hoveredCell)) {
    const testSet = new Set(sharedKeys);
    testSet.add(hoveredCell);
    previewPerim = calcPerimeter(testSet);
  }

  const perimChoices = buildPerimeterChoices(sharedPerim);

  if (chapterCompleted) {
    return (
      <LessonStage>
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-6 px-6 text-center">
          <Mascot3D mood="dance" width={260} height={280} />
          <h1 className="text-6xl font-bold text-slate-900 tracking-tight">
            Chapter Completed!
          </h1>
        </div>
      </LessonStage>
    );
  }

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Play"
        partLabel={slide === 1 ? 'Intro' : 'Perimeter 24'}
        subtitle={
          slide === 1
            ? 'Are you ready to play?'
            : 'You vs AI · Build the shared figure to Perimeter = 24'
        }
        slides={SLIDES}
        currentSlide={slide}
        visitedSlides={visitedSlides}
        completedSlides={winner !== null ? [2] : []}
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
        clueText="Tip: Stretching a tile onto 1 edge adds +2 to perimeter; tucking into an inside corner (2 edges) adds +0!"
        answerText="Attach tiles edge-to-edge without moving old tiles, count the outer 1s, and hit exact Perimeter = 24 to win."
      />

      {slide === 1 ? (
        /* Slide 1: "Are you ready to play?" + 3D Die + Clear Rules */
        <div className="flex-1 min-h-0 flex flex-col justify-center items-center gap-6 px-8">
          <div className="flex items-center gap-8 max-w-4xl">
            <div className="flex items-center gap-4 shrink-0">
              <Dice3D value={null} rollTrigger={0} variant="you" size={116} />
              <svg viewBox="0 0 116 116" className="w-28 h-28 shrink-0" aria-hidden="true">
                <rect x="38" y="8" width="32" height="32" fill="#7DD3FC" stroke="#0369A1" strokeWidth="2.2" />
                {[0, 1, 2].map((c) => (
                  <rect
                    key={c}
                    x={6 + c * 32}
                    y="40"
                    width="32"
                    height="32"
                    fill="#FDA4AF"
                    stroke="#9F1239"
                    strokeWidth="2.2"
                  />
                ))}
                <rect x="6" y="72" width="32" height="32" fill="#FDA4AF" stroke="#9F1239" strokeWidth="2.2" />
              </svg>
            </div>

            <div className="space-y-2">
              <h1 className="text-[40px] font-bold text-slate-900 tracking-tight leading-tight">
                Are you ready to play <span className="text-rose-600">Perimeter 24?</span>
              </h1>
              <p className="text-lg text-slate-700 font-medium">
                You and AI take turns rolling 3D dice and building one shared figure on the board.
              </p>
            </div>
          </div>

          <div className="w-full max-w-4xl grid grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl bg-white/85 border border-slate-200 space-y-1.5">
              <div className="text-base font-bold text-rose-700">1. Roll &amp; Place Tiles</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Click your <strong>3D Die</strong> or <strong>Roll Die</strong> and attach that many tiles edge-to-edge on the center grid.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white/85 border border-slate-200 space-y-1.5">
              <div className="text-base font-bold text-sky-700">2. Count &amp; Watch AI</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Count the outer <strong>1s</strong> to find your new perimeter, then watch AI roll its 3D die and click tiles on the grid!
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white/85 border border-slate-200 space-y-1.5">
              <div className="text-base font-bold text-emerald-700">3. First to 24 Wins</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Never move placed tiles. Whoever makes the shared perimeter <strong>24</strong> first wins!
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Slide 2: You (Left) — Shared Grid (Center) — AI with Visual Cursor (Right) */
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            Roll the die and pick the number of tiles equal to the dots on the die. Take turns and add tiles to the same figure till the perimeter becomes 24.
          </QuestionHeader>

          <div
            ref={arenaRef}
            data-no-tap="true"
            className="relative flex-1 min-h-0 grid grid-cols-12 gap-5 items-stretch py-1"
          >
            {/* LEFT: YOU */}
            <div
              className={`col-span-3 rounded-2xl border-2 p-4 flex flex-col justify-between bg-white/90 transition-colors ${
                winner === 'you'
                  ? 'border-emerald-500 bg-emerald-50/70'
                  : turn === 'you' && !winner
                  ? 'border-rose-400'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                    <User size={18} />
                  </span>
                  <div>
                    <div className="text-base font-bold text-slate-900 leading-tight">You</div>
                    <div className="text-xs font-semibold text-rose-700 tabular-nums">
                      {youCount} coral tiles
                    </div>
                  </div>
                </div>
                {turn === 'you' && !winner && (
                  <span className="text-xs font-bold text-rose-700">Your Turn</span>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-center items-center gap-3 py-2">
                {winner === 'you' ? (
                  <div className="space-y-3 text-center w-full">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto">
                      <Trophy size={26} />
                    </div>
                    <div className="text-xl font-bold text-emerald-800">You Won!</div>
                    <p className="text-sm text-emerald-700">
                      You hit exact Perimeter = 24 first!
                    </p>
                    <button
                      type="button"
                      onClick={resetGame}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer transition-colors"
                    >
                      <RotateCcw size={15} />
                      <span>Play Again</span>
                    </button>
                  </div>
                ) : winner === 'ai' ? (
                  <div className="flex flex-col items-center gap-2 text-center">
                    <Dice3D value={lastRoll.you} rollTrigger={youRollTrigger} variant="you" size={96} />
                    <p className="text-sm text-slate-600">
                      AI reached 24 first this round.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Player 3D Die */}
                    <Dice3D
                      value={lastRoll.you}
                      rollTrigger={youRollTrigger}
                      variant="you"
                      size={98}
                      interactive={turn === 'you' && phase === 'roll'}
                      onClick={handleRollYou}
                      ariaLabel="Roll your 3D die"
                    />

                    {turn !== 'you' ? (
                      <div className="text-center space-y-1">
                        <div className="text-sm font-semibold text-slate-500">
                          Watching AI play...
                        </div>
                        {lastRoll.you && (
                          <div className="text-xs text-slate-500 tabular-nums">
                            Your last roll: {lastRoll.you}
                          </div>
                        )}
                      </div>
                    ) : phase === 'roll' ? (
                      <div className="w-full space-y-2.5">
                        <button
                          type="button"
                          onClick={handleRollYou}
                          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-base cursor-pointer transition-colors"
                        >
                          <Dices size={18} />
                          <span>Roll Die</span>
                        </button>
                        <p className="text-xs text-slate-600 text-center">
                          Click the 3D die or button to roll!
                        </p>
                      </div>
                    ) : phase === 'place' ? (
                      <div className="w-full space-y-2 text-center">
                        <div className="text-base font-bold text-rose-800 tabular-nums">
                          Rolled {lastRoll.you}!
                        </div>
                        <div className="text-sm font-semibold text-slate-700 tabular-nums">
                          {pendingSquares > 0
                            ? `Tap ${pendingSquares} yellow square${pendingSquares > 1 ? 's' : ''} on the grid`
                            : 'Perimeter over 24!'}
                        </div>
                        {pendingSquares === 0 && sharedPerim > 24 ? (
                          <button
                            type="button"
                            onClick={handleClearTurnAndPass}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 font-semibold text-sm cursor-pointer transition-colors"
                          >
                            Clear Turn &amp; Pass
                          </button>
                        ) : (
                          <p className="text-xs text-slate-600 leading-snug">
                            {turnTiles.length > 0
                              ? 'Tap a dashed coral tile to move it.'
                              : board.size === 0
                              ? 'Tap any square to place your first tile.'
                              : 'Attach tiles edge-to-edge.'}
                          </p>
                        )}
                      </div>
                    ) : (
                      /* phase === 'count' */
                      <div className="w-full space-y-2.5">
                        <div className="text-center space-y-0.5">
                          <div className="text-base font-bold text-slate-900">
                            What is the perimeter?
                          </div>
                          <p className="text-xs text-slate-600 tabular-nums">
                            Count outer <strong>1s</strong> (tapped:{' '}
                            <span className="font-bold text-emerald-700">
                              {countedEdgeIds.length}
                            </span>
                            )
                          </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {perimChoices.map((n) => {
                            const isWrong = wrongChoice === n;
                            const isShaking = shakeKey === `perim-${n}`;
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() => handlePickPerimeter(n)}
                                className={`min-h-[48px] rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                                  isShaking ? 'animate-vibrate ' : ''
                                }${
                                  isWrong
                                    ? 'bg-rose-100 border-rose-500 text-rose-900'
                                    : 'bg-white border-slate-200 text-slate-900 hover:bg-emerald-50 hover:border-emerald-500'
                                }`}
                              >
                                {n}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-200 text-xs text-slate-600 leading-snug">
                Corner tuck = <strong>+0</strong> · Straight out = <strong>+2</strong>
              </div>
            </div>

            {/* CENTER: SHARED GAME GRID */}
            <div className="col-span-6 flex flex-col justify-between items-center gap-2">
              <div className="w-full flex items-center justify-between px-2 text-base font-bold tabular-nums">
                <span
                  className={
                    sharedPerim === 24 && phase !== 'count'
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }
                >
                  Shared Perimeter: {phase === 'count' ? '?' : sharedPerim} / 24
                  {previewPerim !== null && (
                    <span
                      className={`ml-2 text-sm font-semibold ${
                        previewPerim === 24
                          ? 'text-emerald-700'
                          : previewPerim > 24
                          ? 'text-rose-600'
                          : 'text-amber-700'
                      }`}
                    >
                      (Next: {previewPerim})
                    </span>
                  )}
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  Area: {board.size} tiles
                </span>
              </div>

              <svg
                ref={gridSvgRef}
                viewBox={`0 0 ${VB_W} ${VB_H}`}
                className="w-full flex-1 min-h-0 max-h-[430px] h-auto select-none"
                aria-label="Center shared Perimeter 24 grid board"
              >
                {Array.from({ length: GRID_R }).map((_, r) =>
                  Array.from({ length: GRID_C }).map((__, c) => {
                    const key = `${r},${c}`;
                    const owner = board.get(key);
                    const isThisTurnTile = turnTiles.includes(key);
                    const isAiJustClicked = aiClickingCell === key;
                    const canPlace =
                      !owner &&
                      turn === 'you' &&
                      phase === 'place' &&
                      pendingSquares > 0 &&
                      !winner &&
                      (board.size === 0 || isAdjacentToBoard(board, r, c));

                    const fill =
                      owner === 'you'
                        ? '#FB7185'
                        : owner === 'ai'
                        ? isAiJustClicked
                          ? '#0EA5E9'
                          : '#38BDF8'
                        : canPlace
                        ? hoveredCell === key
                          ? '#FDE68A'
                          : '#FEF3C7'
                        : '#FFFFFF';

                    return (
                      <rect
                        key={key}
                        x={OX + c * CELL}
                        y={OY + r * CELL}
                        width={CELL}
                        height={CELL}
                        fill={fill}
                        stroke={
                          isThisTurnTile
                            ? '#0F172A'
                            : isAiJustClicked
                            ? '#0369A1'
                            : canPlace
                            ? '#D97706'
                            : '#CBD5E1'
                        }
                        strokeWidth={
                          isThisTurnTile || isAiJustClicked ? '2.5' : canPlace ? '1.8' : '1'
                        }
                        strokeDasharray={isThisTurnTile ? '4 2' : undefined}
                        className={canPlace || isThisTurnTile ? 'cursor-pointer' : ''}
                        onMouseEnter={() => canPlace && setHoveredCell(key)}
                        onMouseLeave={() => hoveredCell === key && setHoveredCell(null)}
                        onClick={() => handleClickCell(r, c)}
                      />
                    );
                  })
                )}

                {/* Outer perimeter border + "1" unit labels */}
                {sharedEdges.map((e) => {
                  const x1 = OX + e.x1 * CELL;
                  const y1 = OY + e.y1 * CELL;
                  const x2 = OX + e.x2 * CELL;
                  const y2 = OY + e.y2 * CELL;
                  const mx = (x1 + x2) / 2 + e.nx * 10;
                  const my = (y1 + y2) / 2 + e.ny * 10;
                  const isCounted = countedEdgeIds.includes(e.id);
                  return (
                    <g key={e.id}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={isCounted ? '#059669' : '#881337'}
                        strokeWidth={isCounted ? '4.5' : '3.4'}
                        strokeLinecap="round"
                        className="pointer-events-none"
                      />
                      <text
                        x={mx}
                        y={my + 3.5}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={isCounted ? '#059669' : '#881337'}
                        className="pointer-events-none"
                      >
                        1
                      </text>
                      {phase === 'count' && (
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="transparent"
                          strokeWidth="16"
                          className="cursor-pointer"
                          onClick={() => handleToggleEdgeCount(e.id)}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* RIGHT: AI */}
            <div
              className={`col-span-3 rounded-2xl border-2 p-4 flex flex-col justify-between bg-white/90 transition-colors ${
                winner === 'ai'
                  ? 'border-emerald-500 bg-emerald-50/70'
                  : turn === 'ai' && !winner
                  ? 'border-sky-400'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Bot size={18} />
                  </span>
                  <div>
                    <div className="text-base font-bold text-slate-900 leading-tight">
                      AI Partner
                    </div>
                    <div className="text-xs font-semibold text-sky-700 tabular-nums">
                      {aiCount} blue tiles
                    </div>
                  </div>
                </div>
                {turn === 'ai' && !winner && (
                  <span className="text-xs font-bold text-sky-700">AI Turn</span>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-center items-center gap-3 py-2">
                {winner === 'ai' ? (
                  <div className="space-y-3 text-center w-full">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 mx-auto">
                      <Trophy size={26} />
                    </div>
                    <div className="text-xl font-bold text-sky-900">AI Won!</div>
                    <p className="text-sm text-sky-800">{aiMessage}</p>
                    <button
                      type="button"
                      onClick={resetGame}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm cursor-pointer transition-colors"
                    >
                      <RotateCcw size={15} />
                      <span>Play Again</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div ref={aiDieRef} className="flex items-center justify-center">
                      <Dice3D
                        value={lastRoll.ai}
                        rollTrigger={aiRollTrigger}
                        variant="ai"
                        size={98}
                      />
                    </div>
                    <div className="text-sm font-semibold text-slate-700 tabular-nums text-center">
                      {lastRoll.ai ? `AI rolled: ${lastRoll.ai}` : 'AI ready to roll'}
                    </div>
                    <div className="w-full p-3 rounded-xl bg-sky-50/75 border border-sky-200 text-sm text-sky-950 font-medium leading-snug text-center">
                      {aiMessage}
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-200 text-xs text-slate-600 leading-snug flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>
                  Goal: Make shared perimeter <strong>24</strong>
                </span>
              </div>
            </div>

            {/* Animated AI Pointer Arrow + Click Ripple Overlay */}
            {aiCursor.visible && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translate3d(${aiCursor.x}px, ${aiCursor.y}px, 0)`,
                }}
                className="pointer-events-none absolute top-0 left-0 z-30 transition-transform duration-300 ease-out"
              >
                {aiCursor.clicking && (
                  <span className="absolute -left-4 -top-4 w-8 h-8 rounded-full border-2 border-sky-500 bg-sky-400/25" />
                )}
                <div
                  className={`relative -left-1 -top-1 transition-transform duration-150 ${
                    aiCursor.clicking ? 'scale-90' : 'scale-100'
                  }`}
                >
                  <svg width="30" height="30" viewBox="0 0 28 28">
                    <path
                      d="M4 3 L23 13 L14 16 L11 25 Z"
                      fill="#0F172A"
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="absolute left-5 top-4 px-1.5 py-0.5 rounded bg-sky-600 text-white text-[11px] font-bold shadow-sm">
                    AI
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={wrongMsg ? 'sad' : winner ? 'dance' : 'happy'}
        tone={wrongMsg ? 'error' : winner ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Tap Start Game when you are ready!'
            : wrongMsg
            ? wrongMsg
            : winner === 'you'
            ? 'Awesome! You made Perimeter = 24 and won the game!'
            : winner === 'ai'
            ? 'AI reached Perimeter = 24 first — click Play Again to rematch!'
            : turn === 'ai'
            ? aiMessage
            : phase === 'roll'
            ? 'Click your 3D die or Roll Die on the left to start your turn.'
            : phase === 'place'
            ? `Place ${pendingSquares} more tile${pendingSquares > 1 ? 's' : ''} on the center grid.`
            : 'Count the outer 1s and choose the new perimeter on the left!'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Game' : 'Finish Chapter'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};
