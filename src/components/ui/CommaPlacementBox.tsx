import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface CommaPlacementBoxProps {
  roundKey: string | number;
  raw: string;
  formatted: string;
  words: string;
  correctGapIndex: number;
  solved: boolean;
  wrongGapIdx: number | null;
  hint: string;
  onGapClick: (gapIdx: number) => void;
  progressLabel?: string;
}

/**
 * Interactive comma-placement strip:
 * - Unsolved: digits sit with clean unboxed gaps; comma only highlights on hover/focus.
 * - Wrong click: shakes the gap and displays clear "Wrong!" feedback.
 * - Solved: gaps collapse smoothly so the full number renders together with its comma.
 */
export const CommaPlacementBox: React.FC<CommaPlacementBoxProps> = ({
  roundKey,
  raw,
  formatted,
  words,
  solved,
  wrongGapIdx,
  hint,
  onGapClick,
  progressLabel,
}) => {
  return (
    <>
      {progressLabel && (
        <div className="mb-3">
          <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold tabular-nums">
            {progressLabel}
          </span>
        </div>
      )}

      <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-3 text-balance">
        Where does the comma go in{' '}
        <span className="text-blue-600 tabular-nums whitespace-nowrap">{raw}</span>?
      </h1>
      <p className="text-sm sm:text-lg text-gray-600 mb-8">
        Hover between the digits and tap the right spot for the comma.
      </p>

      <div
        onClick={(e) => {
          if (!solved) e.stopPropagation();
        }}
        className={`bg-white border border-gray-200 rounded-2xl px-6 sm:px-10 py-6 sm:py-8 mb-6 shadow-xs min-w-[260px] sm:min-w-[340px] flex items-center justify-center ${
          solved ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <AnimatePresence mode="wait">
          {!solved ? (
            <motion.div
              key={`unsolved-${roundKey}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center flex-nowrap"
            >
              {raw.split('').map((digit, idx, arr) => {
                const isLast = idx === arr.length - 1;
                const isWrongGap = wrongGapIdx === idx;

                return (
                  <React.Fragment key={`${roundKey}-${idx}`}>
                    <div className="w-11 h-14 sm:w-14 sm:h-18 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-3xl sm:text-4xl font-bold text-gray-900 tabular-nums">
                      {digit}
                    </div>

                    {!isLast && (
                      <motion.button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onGapClick(idx);
                        }}
                        animate={isWrongGap ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.3 }}
                        aria-label={`Place comma after digit ${idx + 1}`}
                        className="group relative w-5 sm:w-7 h-14 sm:h-18 mx-0.5 flex items-center justify-center text-3xl sm:text-4xl font-extrabold bg-transparent cursor-pointer focus-visible:outline-none"
                      >
                        {isWrongGap ? (
                          <span className="leading-none text-rose-500 scale-110 transition-transform">
                            ×
                          </span>
                        ) : (
                          <span className="leading-none text-emerald-300 group-hover:text-emerald-600 group-hover:scale-125 group-focus-visible:text-emerald-600 group-focus-visible:scale-125 transition-all duration-150 translate-y-1">
                            ,
                          </span>
                        )}
                      </motion.button>
                    )}
                  </React.Fragment>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key={`solved-${roundKey}`}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-1.5 select-none"
            >
              <div className="text-4xl sm:text-6xl font-extrabold text-gray-900 tabular-nums">
                {formatted}
              </div>
              <div className="text-sm sm:text-xl font-semibold text-blue-600">
                {words}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="min-h-[84px] flex flex-col items-center justify-start gap-3">
        <AnimatePresence mode="wait">
          {hint && !solved && (
            <motion.div
              key="comma-wrong"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold"
            >
              <XCircle size={17} className="shrink-0" />
              <span>{hint}</span>
            </motion.div>
          )}

          {solved && (
            <motion.div
              key="comma-solved"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="flex flex-col items-center gap-2.5"
            >
              <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                <span className="text-xs sm:text-base font-medium">
                  Great!{' '}
                  <strong className="tabular-nums text-emerald-800 whitespace-nowrap">
                    {formatted}
                  </strong>{' '}
                  is read as{' '}
                  <strong className="text-emerald-900 whitespace-nowrap">{words}</strong>.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};
