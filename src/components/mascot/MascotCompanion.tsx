import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Mascot3D } from './Mascot3D';
import { useMascot } from '../../context/MascotContext';
import { MascotMood } from './mascotTypes';

export const MascotCompanion: React.FC = () => {
  const { mood, visible, corner, toggleCorner, timer } = useMascot();

  const [isRunning, setIsRunning] = useState(false);
  const [runDir, setRunDir] = useState<-1 | 0 | 1>(0);
  const [tempMood, setTempMood] = useState<MascotMood | null>(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const runTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const checkSize = () => setIsMobile(window.innerWidth < 768);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  useEffect(() => {
    return () => {
      if (runTimerRef.current) window.clearTimeout(runTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  if (!visible) return null;

  const activeMood: MascotMood = isRunning ? 'run' : tempMood ?? mood;

  const handleMascotTouch = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isRunning) return;

    if (runTimerRef.current) window.clearTimeout(runTimerRef.current);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);

    const direction: -1 | 1 = corner === 'bottom-right' ? -1 : 1;

    setRunDir(direction);
    setIsRunning(true);
    setTempMood('run');
    toggleCorner();

    // Arrive at opposite corner after smooth sprint
    runTimerRef.current = window.setTimeout(() => {
      setIsRunning(false);
      setRunDir(0);
      setTempMood(timer.active ? null : 'wave');

      // Settle back into the live lesson mood/timer
      settleTimerRef.current = window.setTimeout(() => {
        setTempMood(null);
      }, 950);
    }, 780);
  };

  const isRight = corner === 'bottom-right';

  return (
    <div
      className={`fixed bottom-14 md:bottom-4 left-0 md:left-14 right-0 z-30 px-2 md:px-5 flex pointer-events-none select-none ${
        isRight ? 'justify-end' : 'justify-start'
      }`}
    >
      <motion.div
        layout
        transition={{ duration: 0.76, ease: [0.32, 0.72, 0, 1] }}
        className="pointer-events-auto"
        title="Tap me to move to the other side!"
      >
        <Mascot3D
          mood={activeMood}
          runDirection={runDir}
          timerActive={timer.active}
          timerSeconds={timer.secondsLeft}
          timerTotal={timer.totalSeconds}
          width={isMobile ? 120 : 158}
          height={isMobile ? 128 : 168}
          onClick={handleMascotTouch}
        />
      </motion.div>
    </div>
  );
};
