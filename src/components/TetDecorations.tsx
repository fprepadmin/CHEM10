import React from 'react';

// Ultra-lightweight desktop-only petals (hidden on mobile/tablets to guarantee smooth 60fps scrolling on weak devices)
const PETALS = [
  { left: '6%', delay: '0s', duration: '16s', size: '13px', symbol: '🌸', opacity: 0.38 },
  { left: '26%', delay: '5s', duration: '19s', size: '12px', symbol: '🌼', opacity: 0.38 },
  { left: '52%', delay: '2s', duration: '18s', size: '12px', symbol: '🌸', opacity: 0.34 },
  { left: '76%', delay: '7s', duration: '17s', size: '13px', symbol: '🌼', opacity: 0.38 },
  { left: '92%', delay: '3s', duration: '20s', size: '12px', symbol: '🌸', opacity: 0.35 },
];

export const TetDecorations: React.FC = () => {
  return (
    <>
      {/* Zero-cost top festive red-gold ribbon line (all devices) */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-600 via-amber-400 to-red-600 z-50 pointer-events-none"
      />

      {/* Lightweight drifting petals: Desktop-only (lg+) so mobile & weak GPUs stay buttery smooth */}
      <div
        aria-hidden="true"
        className="hidden lg:block fixed inset-0 pointer-events-none overflow-hidden z-[5] select-none"
        style={{ contain: 'strict' }}
      >
        {PETALS.map((p, idx) => (
          <span
            key={idx}
            className="tet-petal"
            style={{
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
              fontSize: p.size,
              opacity: p.opacity,
            }}
          >
            {p.symbol}
          </span>
        ))}
      </div>
    </>
  );
};
