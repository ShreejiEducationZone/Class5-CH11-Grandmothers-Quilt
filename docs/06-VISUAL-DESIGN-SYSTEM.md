# 06 — Visual Design System & UI Tokens

Every screen looks cohesive, clean, crisp, and textbook-grade because the codebase obeys strict visual tokens using **Tailwind CSS v4** (`@import "tailwindcss";` in `src/index.css`) and **`motion/react`**.

---

## 1. Canvas & Background Palette

| Element | Exact Classes / CSS | Usage |
| :--- | :--- | :--- |
| **App Graph Canvas** | `.bg-graph` (`40px × 40px`, `rgba(59, 130, 246, 0.08)` lines over `#F9FAFB`) | Default workspace grid behind all centered pages |
| **Open-Sky Worlds** | `bg-gradient-to-b from-[#CBEBFF] via-[#E6F5FF] to-[#F4FAFF]` or `from-sky-200 via-sky-100 to-cyan-100` | `Page6` (Bridge), `Page7` (Train), `Page8` (Mountain), `Page18` (River) |
| **Soft Concept Tints** | `bg-gradient-to-b from-slate-50 via-white to-sky-50/40` | `Page11`, `Page12`, `Page14`, `Page19` |
| **Shell Chrome** | `bg-white/80 backdrop-blur-xl border-blue-100/60` | `Sidebar` (`w-14`) & `TopNavbar` (`min-h-[44px]`) |

---

## 2. Semantic State & Feedback Colors

Never invent random rainbow colors. Stick strictly to these semantic meanings:

| Meaning | Container Classes | Text / Icon Accent |
| :--- | :--- | :--- |
| **Primary Action / Active Step** | `bg-blue-600 hover:bg-blue-700 text-white` | Highlighted span: `text-blue-600` |
| **Correct / Solved / Mastered** | `bg-emerald-50 border-emerald-500` (or `border-emerald-200` for banners) | `text-emerald-800`, `CheckCircle2` (`text-emerald-600`) |
| **Wrong / Hazard / Alert** | `bg-rose-50 border-rose-400` (or `border-rose-200` for banners) | `text-rose-700`, `XCircle` (`text-rose-600`) |
| **Clue / Blank `?` / Hint** | `bg-amber-50 border-amber-300` (blanks use `border-dashed border-amber-500`) | `text-amber-950`, `Lightbulb` (`text-amber-500`) |
| **Secondary Concept / Regrouping** | `bg-indigo-50 border-indigo-200` | `text-indigo-700` (used for 2nd character like Suma/Descending) |
| **Neutral Card / Tray** | `bg-white border border-slate-200 shadow-xs` (interactive cards `rounded-2xl` or `rounded-3xl`) | `text-slate-900` heading, `text-slate-600` body |

---

## 3. Place-Value Color Coding (Consistent Across All Number Pages)

Used across Base-10 blocks (`Page4`), Arcade Tokens (`Page5`), Train Coaches (`Page7`), and Digit Cards (`Page10`):

| Place Value | Color Family | Hex / Tailwind |
| :--- | :--- | :--- |
| **Ten Thousands (`TTh`)** | Purple / Violet | `#7E22CE` / `purple-500` / `bg-purple-50 border-purple-300 text-purple-800` |
| **Thousands (`Th`)** | Lime / Emerald | `#65A30D` / `lime-500` / `bg-lime-50 border-lime-300 text-lime-800` |
| **Hundreds (`H`)** | Orange / Amber | `#EA580C` / `orange-500` / `bg-orange-50 border-orange-300 text-orange-800` |
| **Tens (`T`)** | Sky / Blue | `#0284C7` / `sky-500` / `bg-sky-50 border-sky-300 text-sky-800` |
| **Ones (`O`)** | Pink / Rose | `#DB2777` / `pink-500` / `bg-pink-50 border-pink-300 text-pink-800` |

---

## 4. Typography & Numeric Discipline (Strict Rules)

Font stack: `Inter` (`font-sans`). Always obey these 3 numeric typography rules:
1. **`tabular-nums` Everywhere Numbers Appear:** Prevents numbers from jittering during live counters, odometer rolls, car door badges, and comparison tables. (In SVG `<text>`, use `style={{ fontVariantNumeric: 'tabular-nums' }}`.)
2. **`whitespace-nowrap` on Numbers + Units:** Always wrap `15 km`, `10,000`, `9,990`, `₹500 notes`, `5 digits` in `whitespace-nowrap` so a line break never separates a number from its unit or splits across a comma.
3. **`text-balance` on Big Display Headlines:** Keeps `text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight` headlines balanced across 2 lines without orphan words.

---

## 5. Tactile Button & Card Anatomy

### 3D Pressable Tiles / Digit Cards / Keypad Keys
Notice the subtle bottom lip that makes interactive tiles look clickable on smartboards:
```tsx
className="rounded-2xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white active:translate-y-0.5 transition-all cursor-pointer"
```

### Standard Game Viewport Anatomy (3-Tier Stack inside `1040×590`)
1. **Top HUD Bar (`shrink-0 z-30`):**
   - Left: Topic badge pill + quick level switcher pills (`1..N`) + crisp 1-line question headline.
   - Right: `[Clue]` `[Answer]` `[Undo]` `[Reset]` buttons + floating `Clue` / `Answer` sky ribbons below.
2. **Center Play Stage (`flex-1` or fixed `h-[300..396px]`):**
   - Clean framed `rounded-3xl` simulation OR full-bleed scenic trail (`h-[330px]`).
3. **Bottom Dock (`shrink-0 z-30`):**
   - Either **Draggable Tray + Primary CTA (`Check Answer` / `Cross River`)** OR **Sezy Compact Footer (`52×56`) + Live Explanation Tip**.

---

## 6. Motion & Animation Standards (`motion/react`)

- **Stage Cross-Fades:**
  ```tsx
  <AnimatePresence mode="wait">
    <motion.div
      key={stage}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
    >
  ```
- **Wrong Option Shake:**
  ```tsx
  animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
  transition={{ duration: 0.3 }}
  ```
- **Character / Sprite Springs:**
  `transition={{ x: { type: 'spring', stiffness: 210, damping: 23 } }}`
- **Drawer / Popover Reveals:**
  `initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}`
- **Zero Continuous Heavy Blur/Filters:** Keep animations strictly to GPU-composited `transform`, `opacity`, and lightweight SVG `pathLength` / `strokeDashoffset`.
