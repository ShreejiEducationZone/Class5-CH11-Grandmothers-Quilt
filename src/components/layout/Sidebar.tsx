import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import { BookOpen } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { currentTopicId, completedTopics, setCurrentTopic } = useAppContext();

  return (
    <aside
      data-no-tap="true"
      className="w-full md:w-14 h-12 md:h-screen shrink-0 bg-white/45 backdrop-blur-xl border-t md:border-t-0 md:border-r border-white/70 flex flex-row md:flex-col items-center z-30 order-last md:order-first"
    >
      <div className="hidden md:flex flex-col items-center justify-center pt-3 pb-2 w-full shrink-0 border-b border-white/60">
        <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-blue-600">
          <BookOpen size={18} strokeWidth={2.25} />
        </div>
      </div>

      <div className="flex-1 w-full flex flex-row md:flex-col items-center md:py-2.5 px-2.5 md:px-0 gap-1.5 md:gap-2 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto custom-scrollbar">
        {roadmap.map((topic, index) => {
          const isActive = currentTopicId === topic.id;
          const isCompleted = completedTopics.includes(topic.id);
          const num = index + 1;

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setCurrentTopic(topic.id)}
              title={`${num}. ${topic.sectionLabel} · ${topic.partLabel} — ${topic.title} (Book p. ${topic.bookPage})`}
              aria-label={`Page ${num}: ${topic.sectionLabel} ${topic.partLabel} — ${topic.title}`}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold tabular-nums transition-colors shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#2563eb] text-white'
                  : isCompleted
                  ? 'bg-green-100/90 text-green-700 border border-green-200 hover:bg-green-200/80'
                  : 'bg-white/80 text-gray-600 border border-white/90 hover:bg-white hover:text-gray-900'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
