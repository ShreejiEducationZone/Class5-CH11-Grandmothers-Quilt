# 01 — Architecture & Performance Blueprint

This document explains the core application shell, state management, responsive canvas scaling, touch/smartboard navigation, and rendering optimizations that make the applet fast and responsive across laptops, tablets, phones, and classroom smartboards.

---

## 1. Application Shell Hierarchy

```
src/App.tsx
├── AppErrorBoundary                  # Graceful crash fallback with Reload button
├── SplashScreen                      # 1.6s animated chapter intro (2.6s hard fail-safe timeout)
└── AppProvider (AppContext)          # Global topic routing, Teacher Mode, completion tracking
    └── MascotProvider (MascotContext)# Global corner mascot mood, corner position, timer
        ├── Sidebar                   # Left 56px (w-14) numbered roadmap rail (bottom bar on mobile)
        └── Main Column
            ├── TopNavbar             # Breadcrumb, Reveal Answers, Pointer, Index Drawer, Prev/Next, Fullscreen
            └── ContentArea           # AnimatePresence cross-fade router + MascotCompanion overlay + Pointer halo
```

### Key Shell Files
- **`src/types.ts`**: Defines `TopicId` (`'page-1' | ... | 'page-24'`), `Topic` (`id`, `title`, `isSubpage?`), and `AppState`.
- **`src/data/roadmap.ts`**: Ordered array of all chapter pages (`roadmap`). Drives `Sidebar`, `TopNavbar` Index drawer, and `nextTopic()` / `prevTopic()`.
- **`src/context/AppContext.tsx`**:
  - `currentTopicId`: Active page ID.
  - `completedTopics`: Array of completed `TopicId`s (turns Sidebar circles green).
  - `revealAnswers`: Global Teacher Mode flag toggled from `TopNavbar` eye icon. Auto-resets to `false` on every `setCurrentTopic`, `nextTopic`, `prevTopic` call.
  - `isPointerMode`: Toggles spotlight/pointer cursor mode inside `ContentArea`.
  - `markCompleted(id)`: Marks a page finished when the student solves the final round or reaches the `complete` stage.
- **`src/components/layout/ContentArea.tsx`**:
  - Hosts the `.bg-graph` canvas container (`40px × 40px` subtle blue graph grid).
  - Maps `currentTopicId` to `<Page1 /> ... <PageN />` wrapped in `<AnimatePresence mode="wait">` with a crisp `0.3s` opacity cross-fade (`initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}`).
  - Renders `<MascotCompanion />` globally unless a page hides it via `setMascotVisible(false)`.

---

## 2. Canonical Scaled Stage Pattern (`1040 × 590` & `780 × 590`)

Complex interactive worlds (trains, river crossing, number lines, mountain trails, bridges, Chopat boards) **must never reflow or break alignment** across screen sizes. Instead of responsive flex-wrapping that ruins SVG coordinates, pages use a **fixed canonical coordinate board** scaled proportionally via `ResizeObserver`:

### Reference Implementation (used in Pages 3, 4, 5, 6, 7, 8, 11, 12, 13, 18, 19, 24)
```tsx
const BOARD_WIDTH = 1040; // Use 780 for tighter 1-card layouts like Page 12
const BOARD_HEIGHT = 590;

const viewportRef = useRef<HTMLDivElement | null>(null);
const [boardScale, setBoardScale] = useState<number>(1);

useEffect(() => {
  const el = viewportRef.current;
  if (!el) return;

  const updateScale = () => {
    const rect = el.getBoundingClientRect();
    const padX = rect.width < 520 ? 12 : 24;
    const padY = rect.height < 420 ? 10 : 18;
    const availW = Math.max(200, rect.width - padX);
    const availH = Math.max(160, rect.height - padY);
    setBoardScale(Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT, 1.15));
  };

  updateScale();
  const ro = new ResizeObserver(updateScale);
  ro.observe(el);
  window.addEventListener('resize', updateScale);
  return () => {
    ro.disconnect();
    window.removeEventListener('resize', updateScale);
  };
}, [stage]);
```

### JSX Wrapper Pattern
```tsx
{/* Outer placeholder reserves the exact visual footprint */}
<div
  className="relative z-10 overflow-visible shrink-0"
  style={{
    width: BOARD_WIDTH * boardScale,
    height: BOARD_HEIGHT * boardScale,
  }}
>
  {/* Inner board uses exact pixel math and scales uniformly */}
  <div
    style={{
      width: BOARD_WIDTH,
      height: BOARD_HEIGHT,
      transform: `scale(${boardScale})`,
      transformOrigin: 'top left',
    }}
    className="absolute top-0 left-0 flex flex-col justify-between px-4 py-3"
  >
    {/* Top HUD + Middle Interactive SVG/Canvas + Bottom Action Dock */}
  </div>
</div>
```

### Why This Works
1. **Zero Layout Thrashing:** SVG `viewBox` coordinates and DOM button coordinates (`left`, `top`) map 1:1 to `1040×590`.
2. **Zero Scrollbars:** Every interactive game fits 100% inside the viewport at once.
3. **Hit-Testing Compatibility:** Because `getBoundingClientRect()` returns the *already scaled* viewport coordinates during pointer drag-and-drop, pointer hit-testing works accurately at any `boardScale` without manual scale division! (Only SVG-internal pointer drag like `Page12` converts `clientX` via `((clientX - rect.left) / rect.width) * VIEW_W`.)

### When NOT to Use `1040×590`
Simple centered reading/MCQ/card stages (`Page9`, `Page10`, `Page14`, `Page16`, `Page17`, `Page20`, `Page21`, `Page22`, `Page23`) use standard centered Flexbox/Grid (`w-full max-w-3xl mx-auto` or `max-w-5xl` 2-column grid) with `overflow-y-auto` fallback for mobile phones.

---

## 3. Tap-Everywhere Smartboard Navigation (`useDoubleTapHandler`)

In classrooms, teachers and students often present on **touch smartboards** or tablets without wanting to hunt for tiny corner "Next" arrows. `src/hooks/useTapNavigation.ts` provides `useDoubleTapHandler`:

```tsx
const handleRootTap = useDoubleTapHandler(
  () => {
    // Single tap on empty background -> advance stage/step (or wait if recently won)
  },
  () => {
    // Double tap within 240ms -> step backward (or prevTopic())
  }
);
```

### Critical Guard Rules Built Into `useDoubleTapHandler`
1. **Interactive Element Exclusion:** Automatically ignores clicks originating inside:
   `button, a, input, select, textarea, [role="button"], [data-no-tap]`
2. **Custom Div Exclusion:** Whenever creating a clickable `<div>` (like drag trays, interactive tables, drop slots, or clue ribbons), **always add `data-no-tap="true"`** or `onClick={(e) => e.stopPropagation()}` so clicking inside interactive widgets never accidentally triggers stage advance.
3. **Post-Win Cool-down Guard (`wonAtRef`):** In drag-and-drop or fast tap games (`Page10`, `Page22`, `Page23`, `Page11`), store `wonAtRef.current = Date.now()` upon winning and ignore single-tap advance for `800ms` (`if (Date.now() - wonAtRef.current < 800) return;`) so an extra tap or pointer release doesn't skip the victory celebration.

---

## 4. Performance & GPU Safety Architecture

### A. WebGL Software-Renderer Detection (`Mascot3D.tsx`)
Three.js runs inside `<Mascot3D />` (`100%` procedural geometry, zero `.glb`/`.gltf` downloads). On low-end Chromebooks or headless/VM browsers without hardware GPU acceleration, high-DPR MSAA `requestAnimationFrame` loops can lag the UI. `Mascot3D` prevents this via:
1. **`detectSoftwareGl()` (cached globally once):** Probes `WEBGL_debug_renderer_info` for `swiftshader`, `llvmpipe`, `softpipe`, `software`, `mesa offscreen`, `microsoft basic render`.
2. **Adaptive Quality:**
   - Hardware GL: `antialias: true`, `dpr = Math.min(window.devicePixelRatio, 2)`, standard 60fps `rAF` loop.
   - Software GL: `antialias: false`, `dpr = 1`, `powerPreference: 'default'`, **GPU backpressure pacing** using `gl.fenceSync` + `setTimeout(..., 80)` (~12fps cap, zero frame queue buildup).
3. **Shared Procedural Geometry & Canvas Textures:** No network image fetches for the mascot; even its blush, pupils, mouth, and curved countdown timer are drawn on lightweight `CanvasTexture`s.
4. **Pause When Offscreen:** Uses `IntersectionObserver` + `document.visibilityState` to pause rendering when hidden.

### B. Zero External Asset Bloat
- Almost all illustrations (trains, suspension bridges, hills, cars, lion/sheep/grass, boats, bikes, mountains, Rupee notes, Base-10 blocks) are **inline crisp SVGs** with clean Tailwind colors.
- Raster images in `/public/images/` are used **only** for historical storytelling (`Page1`, `Page15`) or richly textured story characters (`Page24` King & Horse PNGs), loaded via `${import.meta.env.BASE_URL}images/...` so Vite `base: './'` builds never break paths.

### C. Clean Timer & rAF Cleanup
Every animation timer (`setTimeout`, `setInterval`, `requestAnimationFrame`) is stored in a `useRef` array/handle and cleared unconditionally in:
1. `useEffect` unmount cleanup.
2. Reset / level-switch handlers.
3. `stopTimer()` on page exit (critical so `MascotContext`'s countdown doesn't bleed into the next page).

---

## 5. Global Scrollbar Suppression & Graph Background

In `src/index.css`:
- `.bg-graph` renders a `40px × 40px` blue graph-paper background (`rgba(59, 130, 246, 0.08)`), immediately giving the entire app a crisp, friendly math-notebook feel.
- Custom scrollbars are hidden globally (`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`) so even fallback scrollable containers remain visually distraction-free.
