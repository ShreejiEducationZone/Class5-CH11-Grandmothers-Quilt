# 04 — 3D Mascot System ("Sezy")

One of the strongest emotional anchors of this applet is **Sezy**, a custom procedural WebGL 3D clay-vinyl companion built in pure Three.js (`src/components/mascot/Mascot3D.tsx`) with zero `.glb` downloads. This guide explains how Sezy works and how to use it in future chapters.

---

## 1. Architecture & Files

| File | Responsibility |
| :--- | :--- |
| `src/components/mascot/mascotTypes.ts` | Defines `MascotMood`, `MascotCorner`, `MascotTimerState`, `MascotState` |
| `src/components/mascot/Mascot3D.tsx` | Pure Three.js procedural clay sculpture, 9 mood choreographies, particles, curved timer face, WebGL fallback |
| `src/components/mascot/MascotCompanion.tsx` | Global floating corner overlay that sprints (`run` mood) between `'bottom-left'` and `'bottom-right'` when clicked |
| `src/context/MascotContext.tsx` | Global context (`mood`, `visible`, `corner`, `timer`, `setMascot`, `setMascotVisible`, `startTimer`, `stopTimer`) |

---

## 2. All 9 Mascot Moods & Exact Usage Rules

```ts
export type MascotMood =
  | 'idle'
  | 'curious'
  | 'thinking'
  | 'happy'
  | 'dance'
  | 'sad'
  | 'wave'
  | 'beat'
  | 'run';
```

| Mood | Visual Behavior & Props | When To Trigger |
| :--- | :--- | :--- |
| `'wave'` | Cheerful waving arm + bouncy head tilt | Every **`intro` stage** greeting students (`width={132..160}`) |
| `'curious'` | Slight head tilt + attentive eye tracking | Default **waiting-for-input** state during active gameplay (`Page12`, `Page16`, `Page19`, `Page22`, `Page23`) |
| `'thinking'` | Floating 3D `?` orb above head + contemplative bob | When student clicks `Clue` or during reflection (`Page4` chart exploration) |
| `'happy'` | Bright smile + cheerful bounce + raised arms | Intermediate correct steps (e.g., placing 1 block, filling 1st blank of Q8, rolling car) |
| `'dance'` | Energetic celebratory spin/hop + golden star sparkles | Winning a round, solving final question, or on **`complete` victory screens** |
| `'sad'` | Drooping arms + rolling 3D teardrop | Wrong choice, broken step (`Page3`), failed sort check (`Page8`/`Page22`), rollback (`Page12`) |
| `'beat'` | Rhythmic musical head-bob + groove | Counting rhythms, timer-active beats |
| `'run'` | Fast forward lean + dusty puffs trail | Automatically used by `MascotCompanion` when sprinting across corners, or bridge/trail run |
| `'idle'` | Gentle breathing + natural random blinking + cursor eye-tracking | Neutral resting state |

---

## 3. Two Ways to Render Sezy (Critical Toggle Rule)

Sezy can operate in **two mutually exclusive modes** so you never see two Sezys floating awkwardly on screen:

### Mode A: Corner Companion (Default for Quiz / Card Pages)
Used by `Page4`, `Page14`, `Page16`, `Page21`, `Page22`, `Page23`.
- Keep global `<MascotCompanion />` visible and update its mood via `useMascot()`:
```tsx
const { setMascot, setMascotVisible, stopTimer } = useMascot();

useEffect(() => {
  setMascotVisible(stage !== 'complete'); // Hide corner companion on victory if page renders center Mascot3D
  stopTimer();
  if (stage !== 'complete') setMascot('curious');
  return () => {
    stopTimer();
    setMascotVisible(true);
  };
}, [stage, setMascot, setMascotVisible, stopTimer]);
```
- **Interactive Easter Egg (`MascotCompanion.tsx`):** If a student clicks corner Sezy, Sezy switches to `'run'` mood and sprints smoothly (`0.55s` cubic-bezier) to the opposite bottom corner (`bottom-right` ↔ `bottom-left`), keeping itself out of the way of buttons while delighting students.

### Mode B: Embedded Scene Actor (`setMascotVisible(false)`)
Used when Sezy is part of the game world (`Page1` hero, `Page3` staircase climber, `Page6` bridge walker, `Page7` train cab driver, `Page8` mountain hiker, `Page11` hungry carrot hopper, `Page12` footer coach, `Page13` verdict coach, `Page18` river boat, `Page19` Nim opponent).
- **Mandatory Rule:** Call `setMascotVisible(false)` on mount and restore `setMascotVisible(true)` on unmount, then render `<Mascot3D />` directly inside your layout:
```tsx
useEffect(() => {
  setMascotVisible(false);
  stopTimer();
  return () => {
    stopTimer();
    setMascotVisible(true);
  };
}, [setMascotVisible, stopTimer]);
```
- **Sizing Presets:**
  - Intro Hero / Victory Centerpiece: `width={128..160} height={136..170}`
  - Game Sprite (on stairs, bridge, number line, train cab): `width={58..76} height={66..80}`
  - Compact Footer Coach (`Page12`, `Page13`): `width={52} height={56}`

---

## 4. Curved Face Countdown Timer (`startTimer` / `stopTimer`)

`Mascot3D` includes a special curved `CanvasTexture` mapped directly onto Sezy's cream faceplate that displays an animated circular countdown (`40s` default) when MCQ mode starts:
- Call `startTimer(40)` when starting a timed MCQ round (e.g., `Page4` MCQ phase, `Page5` MCQ phase).
- Color shifts dynamically inside `Mascot3D` as time drops (`emerald` → `amber` → `rose`).
- **Always call `stopTimer()`** as soon as the user answers or leaves the page.

---

## 5. Technical Highlights Inside `Mascot3D.tsx` (Why It Never Breaks)

- **Zero External Assets:** Clay head/body (`#b996fa` lavender `MeshPhysicalMaterial` with clearcoat + sheen), cream faceplate (`#fff4e4`), rosy cheeks, catchlight eyes, spring-physics antenna bobble (`#b996fa` stem + glowing coral/gold tip).
- **Interactive Hover/Click:** Hovering `Mascot3D` triggers eye curiosity; pointer movement across the window shifts Sezy's pupils subtly toward the cursor.
- **Always Cleanup-Safe:** Respects React StrictMode mount/unmount and automatically throttles FPS via `gl.fenceSync` + `80ms` pacing if `detectSoftwareGl()` detects software WebGL (SwiftShader / llvmpipe).
