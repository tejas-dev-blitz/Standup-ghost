import { useEffect, useRef } from 'react';

interface BackgroundProps {
  possessed?: boolean;
  ritualActive?: boolean;
}

const EMBERS = Array.from({ length: 12 }, (_, i) => i);

export default function Background({ possessed = false, ritualActive = false }: BackgroundProps) {
  const flashRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (isTouch) return;

    const onMove = (e: MouseEvent) => {
      if (rafRef.current != null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (flashRef.current) {
          flashRef.current.style.setProperty('--fx', `${e.clientX}px`);
          flashRef.current.style.setProperty('--fy', `${e.clientY}px`);
        }
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${ritualActive ? 'ritual-active' : ''}`}
    >
      {/* base gradient */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#05070a,#0b1014_45%,#05070a)]" />

      {/* drifting fog layers (GPU: transform + opacity) */}
      <div className="fog-a absolute left-[-20%] top-[-10%] h-[60vh] w-[140%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(124,255,178,0.10),transparent_60%)] blur-3xl" />
      <div className="fog-b absolute right-[-25%] top-[20%] h-[55vh] w-[130%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(139,124,255,0.10),transparent_60%)] blur-3xl" />
      <div className="fog-c absolute bottom-[-15%] left-[10%] h-[50vh] w-[120%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(120,180,200,0.08),transparent_60%)] blur-3xl" />

      {/* grain + vignette */}
      <div className="grain absolute inset-0" />
      <div className="vignette absolute inset-0" />

      {/* flashlight follows cursor (desktop only) */}
      <div ref={flashRef} className="flashlight absolute inset-0" />

      {/* embers */}
      {EMBERS.map((i) => (
        <span
          key={i}
          className="ember"
          style={{
            left: `${(i * 8.3 + 4) % 100}%`,
            animationDuration: `${9 + (i % 5) * 2}s`,
            animationDelay: `${i * 1.4}s`,
            // CSS var consumed by keyframe
            ['--drift' as string]: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 8)}px`,
          } as React.CSSProperties}
        />
      ))}

      {/* possessed crimson edge vignette */}
      {(possessed || ritualActive) && <div className="crimson-vignette absolute inset-0" />}
    </div>
  );
}
