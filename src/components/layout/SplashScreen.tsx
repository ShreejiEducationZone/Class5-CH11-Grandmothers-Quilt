import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const onCompleteRef = useRef(onComplete);
  const dismissedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let exitTimer: number | undefined;

    const dismiss = () => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      setIsVisible(false);
      exitTimer = window.setTimeout(() => {
        onCompleteRef.current();
      }, 450);
    };

    const showTimer = window.setTimeout(dismiss, 1600);

    return () => {
      window.clearTimeout(showTimer);
      if (exitTimer !== undefined) window.clearTimeout(exitTimer);
    };
  }, []);

  const handleSkip = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setIsVisible(false);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 300);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.4, 0, 0.2, 1] }}
          onClick={handleSkip}
          className="fixed inset-0 z-50 flex items-center justify-center bg-blue-600 overflow-hidden cursor-pointer select-none"
        >
          <div className="flex flex-col items-center text-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
              className="text-blue-200 font-medium text-sm md:text-base mb-1"
            >
              NCERT
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: 'easeOut' }}
              className="text-blue-100 font-normal text-base md:text-lg mb-5"
            >
              Class 5 Mathematics
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.3, ease: 'easeOut' }}
              className="text-3xl md:text-5xl lg:text-6xl font-semibold text-white leading-tight"
            >
              Ch 11: Grandmother&apos;s
              <br />
              Quilt
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
