import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Page1 } from '../topics/Page1';
import { Page2 } from '../topics/Page2';
import { Page3 } from '../topics/Page3';
import { Page4 } from '../topics/Page4';
import { Page5 } from '../topics/Page5';
import { Page6 } from '../topics/Page6';
import { Page7 } from '../topics/Page7';
import { Page8 } from '../topics/Page8';
import { Page9 } from '../topics/Page9';
import { Page10 } from '../topics/Page10';
import { Page11 } from '../topics/Page11';
import { Page12 } from '../topics/Page12';
import { Page13 } from '../topics/Page13';
import { Page14 } from '../topics/Page14';
import { Page15 } from '../topics/Page15';
import { Page16 } from '../topics/Page16';
import { MascotCompanion } from '../mascot/MascotCompanion';
import { StageScaler } from './StageScaler';

export const ContentArea: React.FC = () => {
  const { currentTopicId, isPointerMode } = useAppContext();
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);

  const renderTopic = () => {
    switch (currentTopicId) {
      case 'page-16':
        return <Page16 />;
      case 'page-15':
        return <Page15 />;
      case 'page-14':
        return <Page14 />;
      case 'page-13':
        return <Page13 />;
      case 'page-12':
        return <Page12 />;
      case 'page-11':
        return <Page11 />;
      case 'page-10':
        return <Page10 />;
      case 'page-9':
        return <Page9 />;
      case 'page-8':
        return <Page8 />;
      case 'page-7':
        return <Page7 />;
      case 'page-6':
        return <Page6 />;
      case 'page-5':
        return <Page5 />;
      case 'page-4':
        return <Page4 />;
      case 'page-3':
        return <Page3 />;
      case 'page-2':
        return <Page2 />;
      case 'page-1':
      default:
        return <Page1 />;
    }
  };

  return (
    <div
      onMouseMove={(e) => {
        if (!isPointerMode) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPointerPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPointerPos(null)}
      className="flex-1 min-h-0 relative overflow-hidden flex flex-col"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTopicId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="absolute inset-0 flex flex-col overflow-hidden"
        >
          <StageScaler>{renderTopic()}</StageScaler>
        </motion.div>
      </AnimatePresence>

      {isPointerMode && pointerPos && (
        <div
          className="pointer-events-none absolute z-40 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/75 ring-4 ring-rose-300/50"
          style={{ left: pointerPos.x, top: pointerPos.y }}
          aria-hidden="true"
        />
      )}
      <MascotCompanion />
    </div>
  );
};
