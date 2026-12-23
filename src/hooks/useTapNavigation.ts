import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';

export const useTapNavigation = (maxStep: number, isLastPage: boolean = false) => {
  const [step, setStep] = useState(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { nextTopic } = useAppContext();
  const tapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (bottomRef.current) {
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }
  }, [step]);

  const handleNext = () => {
    if (step >= maxStep) {
      if (!isLastPage) {
        nextTopic();
      }
    } else {
      setStep(s => Math.min(s + 1, maxStep));
    }
  };

  const handleBack = () => {
    setStep(s => Math.max(s - 1, 0));
  };

  const handleTap = (e?: React.MouseEvent) => {
    // Optional: prevent handling tap if clicking on an interactive element like button or link
    if (e && e.target instanceof Element && e.target.closest('button, a')) {
      return;
    }

    if (tapTimeout.current) {
      clearTimeout(tapTimeout.current);
      tapTimeout.current = null;
      handleBack();
    } else {
      tapTimeout.current = setTimeout(() => {
        tapTimeout.current = null;
        handleNext();
      }, 250);
    }
  };

  return { step, setStep, handleTap, bottomRef };
};

export const useDoubleTapHandler = (
  onSingleTap: () => void,
  onDoubleTap: () => void,
  delayMs = 240
) => {
  const tapTimeout = useRef<number | null>(null);
  const singleRef = useRef(onSingleTap);
  const doubleRef = useRef(onDoubleTap);
  singleRef.current = onSingleTap;
  doubleRef.current = onDoubleTap;

  useEffect(() => {
    return () => {
      if (tapTimeout.current !== null) {
        window.clearTimeout(tapTimeout.current);
      }
    };
  }, []);

  return useCallback(
    (e?: React.MouseEvent) => {
      if (
        e &&
        e.target instanceof Element &&
        e.target.closest('button, a, input, select, textarea, [role="button"], [data-no-tap]')
      ) {
        return;
      }

      if (tapTimeout.current !== null) {
        window.clearTimeout(tapTimeout.current);
        tapTimeout.current = null;
        doubleRef.current();
      } else {
        tapTimeout.current = window.setTimeout(() => {
          tapTimeout.current = null;
          singleRef.current();
        }, delayMs);
      }
    },
    [delayMs]
  );
};
