import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MousePointer2,
  Info,
  Expand,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TopNavbar: React.FC = () => {
  const {
    revealAnswers,
    isPointerMode,
    toggleRevealAnswers,
    togglePointerMode,
    nextTopic,
    prevTopic,
    currentTopicId,
    completedTopics,
    setCurrentTopic,
  } = useAppContext();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const currentIdx = roadmap.findIndex((t) => t.id === currentTopicId);
  const canPrev = currentIdx > 0;
  const canNext = currentIdx < roadmap.length - 1;

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <>
      <header
        data-no-tap="true"
        className="sticky top-0 z-20 min-h-[44px] bg-white/45 backdrop-blur-xl border-b border-white/65 px-3 sm:px-4 py-1.5 flex items-center justify-between shrink-0"
      >
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[13px] font-medium whitespace-nowrap overflow-x-auto no-scrollbar flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setCurrentTopic('page-1')}
            className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer transition-colors"
          >
            NCERT
          </button>
          <span className="text-slate-400">•</span>
          <span className="text-slate-600">Class 5</span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-500 truncate">Ch 11 Grandmother&apos;s Quilt</span>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-white/65 p-0.5 rounded-full border border-white/80 shrink-0 mx-1.5">
          <ControlButton
            icon={<Eye size={14} />}
            active={revealAnswers}
            onClick={toggleRevealAnswers}
            label={revealAnswers ? 'Hide Answers' : 'Reveal Answers'}
          />
          <div className="w-px h-4 bg-slate-200/80 mx-0.5 hidden sm:block" />
          <ControlButton
            icon={<MousePointer2 size={14} />}
            active={isPointerMode}
            onClick={togglePointerMode}
            label="Pointer Mode"
          />
          <ControlButton
            icon={<Info size={14} />}
            active={isDrawerOpen}
            onClick={() => setIsDrawerOpen(true)}
            label="Topic Index"
          />
        </div>

        <div className="flex items-center gap-1.5 ml-1.5 shrink-0">
          <div className="flex items-center gap-0.5 bg-white/65 rounded-full border border-white/80 p-0.5">
            <button
              type="button"
              onClick={prevTopic}
              disabled={!canPrev}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default"
              title="Previous Page"
              aria-label="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={nextTopic}
              disabled={!canNext}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default"
              title="Next Page"
              aria-label="Next Page"
            >
              <ChevronRight size={14} />
            </button>
            <div className="w-px h-3.5 bg-slate-200/80 mx-0.5" />
            <button
              type="button"
              onClick={handleFullscreen}
              className="p-1.5 rounded-full text-slate-600 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
              title="Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <Expand size={14} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-xs z-50"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              className="fixed top-0 right-0 h-full w-88 bg-white shadow-2xl z-50 flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Chapter 11 Index</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick by red textbook label or page number
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close Index"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-1.5 custom-scrollbar">
                {roadmap.map((topic, idx) => {
                  const isActive = currentTopicId === topic.id;
                  const isDone = completedTopics.includes(topic.id);
                  const prevTopicItem = idx > 0 ? roadmap[idx - 1] : null;
                  const isNewSection = !prevTopicItem || prevTopicItem.sectionLabel !== topic.sectionLabel;

                  return (
                    <React.Fragment key={topic.id}>
                      {isNewSection && (
                        <div className={`flex items-center gap-2 px-1 ${idx === 0 ? 'pt-0.5 pb-1' : 'pt-3 pb-1'}`}>
                          <span className="bg-red-600 text-white rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0">
                            {topic.sectionLabel}
                          </span>
                          <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTopic(topic.id);
                          setIsDrawerOpen(false);
                        }}
                        className={`w-full flex items-start gap-2.5 text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-blue-50 text-blue-800 font-semibold'
                            : 'bg-transparent hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 mt-0.5 rounded-full text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-blue-600 text-white'
                              : isDone
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="leading-snug truncate font-medium">
                            {topic.title}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums truncate mt-0.5">
                            {topic.partLabel} · Book p. {topic.bookPage}
                          </div>
                        </div>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

const ControlButton: React.FC<{
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  label: string;
}> = ({ icon, active, onClick, label }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
      active
        ? 'bg-white text-blue-600 ring-1 ring-slate-200/80'
        : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
    }`}
  >
    {icon}
  </button>
);
