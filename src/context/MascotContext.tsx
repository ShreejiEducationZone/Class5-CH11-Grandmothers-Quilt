import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import {
  MascotCorner,
  MascotMood,
  MascotState,
  MascotTimerState,
} from '../components/mascot/mascotTypes';

interface MascotContextValue extends MascotState {
  setMascot: (mood: MascotMood, message?: string | null) => void;
  setMascotVisible: (visible: boolean) => void;
  setCorner: (corner: MascotCorner) => void;
  toggleCorner: () => MascotCorner;
  startTimer: (durationSeconds?: number) => void;
  stopTimer: () => void;
  resetMascot: () => void;
}

const DEFAULT_TIMER: MascotTimerState = {
  active: false,
  secondsLeft: 0,
  totalSeconds: 40,
};

const MascotContext = createContext<MascotContextValue | undefined>(undefined);

export const MascotProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState<boolean>(false);
  const [corner, setCornerState] = useState<MascotCorner>('bottom-right');
  const [timer, setTimer] = useState<MascotTimerState>(DEFAULT_TIMER);

  // Tick the MCQ face timer once per second while active
  useEffect(() => {
    if (!timer.active || timer.secondsLeft <= 0) return;

    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.active) return prev;
        if (prev.secondsLeft <= 1) {
          return { ...prev, secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [timer.active, timer.secondsLeft > 0]);

  const setMascot = useCallback((nextMood: MascotMood, nextMessage: string | null = null) => {
    setMood(nextMood);
    setMessage(nextMessage);
  }, []);

  const setMascotVisible = useCallback((nextVisible: boolean) => {
    setVisible(nextVisible);
  }, []);

  const setCorner = useCallback((nextCorner: MascotCorner) => {
    setCornerState(nextCorner);
  }, []);

  const toggleCorner = useCallback((): MascotCorner => {
    let next: MascotCorner = 'bottom-left';
    setCornerState((prev) => {
      next = prev === 'bottom-right' ? 'bottom-left' : 'bottom-right';
      return next;
    });
    return next;
  }, []);

  const startTimer = useCallback((durationSeconds = 40) => {
    setTimer({
      active: true,
      secondsLeft: durationSeconds,
      totalSeconds: durationSeconds,
    });
  }, []);

  const stopTimer = useCallback(() => {
    setTimer(DEFAULT_TIMER);
  }, []);

  const resetMascot = useCallback(() => {
    setMood('idle');
    setMessage(null);
    setTimer(DEFAULT_TIMER);
  }, []);

  return (
    <MascotContext.Provider
      value={{
        mood,
        message,
        visible,
        corner,
        timer,
        setMascot,
        setMascotVisible,
        setCorner,
        toggleCorner,
        startTimer,
        stopTimer,
        resetMascot,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
};

export const useMascot = () => {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    throw new Error('useMascot must be used within a MascotProvider');
  }
  return ctx;
};
