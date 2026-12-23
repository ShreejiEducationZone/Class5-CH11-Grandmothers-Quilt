import React, { useEffect, useRef, useState } from 'react';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 740;

export const StageScaler: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<{ scale: number; height: number }>(() => {
    if (typeof window === 'undefined') return { scale: 1, height: STAGE_HEIGHT };
    const cw = window.innerWidth;
    const ch = Math.max(200, window.innerHeight - 92);
    const scale = Math.max(0.22, Math.min(cw / STAGE_WIDTH, ch / STAGE_HEIGHT));
    return { scale, height: Math.max(STAGE_HEIGHT, Math.floor(ch / scale)) };
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const cw = el.clientWidth || window.innerWidth;
      const ch = el.clientHeight || window.innerHeight;
      const scale = Math.max(0.22, Math.min(cw / STAGE_WIDTH, ch / STAGE_HEIGHT));
      const height = Math.max(STAGE_HEIGHT, Math.floor(ch / scale));
      setMetrics({ scale, height });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden flex items-center justify-center"
    >
      <div
        className="desktop-stage shrink-0 px-8 py-2 flex flex-col overflow-hidden"
        style={{
          width: STAGE_WIDTH,
          height: metrics.height,
          transform: `scale(${metrics.scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
};
