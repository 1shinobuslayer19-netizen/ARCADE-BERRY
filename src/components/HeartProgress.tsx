import { hasAllHeartPieces, normalizeHeartPieces } from '../game/types';

interface HeartProgressProps {
  collectedPieces: number[];
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
}

export function HeartProgress({
  collectedPieces,
  size = 'md',
  showCount = true,
}: HeartProgressProps) {
  const safePieces = normalizeHeartPieces(collectedPieces);
  const count = safePieces.length;
  const has1 = safePieces.includes(1);
  const has2 = safePieces.includes(2);
  const has3 = safePieces.includes(3);
  const has4 = safePieces.includes(4);
  const isComplete = hasAllHeartPieces(safePieces);

  // Star position along the track approaching the heart (viewBox 0 0 38 18)
  // Heart sits at x: 20..36; Star travels from x=5 (0/4) -> 10 (1/4) -> 14 (2/4) -> 18 (3/4) -> 27 (center of heart at 4/4!)
  const starX =
    count === 0 ? 5 : count === 1 ? 9.5 : count === 2 ? 13.5 : count === 3 ? 17.5 : 27;
  const starY = count === 4 ? 3.5 : 9;
  const starScale = count === 0 ? 0.85 : count === 1 ? 0.95 : count === 2 ? 1.05 : count === 3 ? 1.15 : 1.1;

  const svgWidth = size === 'sm' ? 62 : size === 'lg' ? 168 : 96;
  const svgHeight = size === 'sm' ? 30 : size === 'lg' ? 80 : 46;

  return (
    <div
      className="inline-flex items-center gap-2"
      aria-label={`Progreso del corazón y estrella mágica: ${count} de 4 piezas reunidas`}
    >
      <div className="relative inline-flex items-center">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox="0 0 38 18"
          className="pixelated shrink-0 overflow-visible"
        >
          {/* Constellation dotted path toward the Heart */}
          <line
            x1="5"
            y1="9"
            x2="26"
            y2="9"
            stroke={isComplete ? '#ffd166' : '#5e4b45'}
            strokeWidth="0.9"
            strokeDasharray="1.5 1.5"
            opacity={isComplete ? 0.95 : 0.65}
          />

          {/* Progress trail lit behind the star */}
          {count > 0 && (
            <line
              x1="4"
              y1="9"
              x2={Math.min(26, starX)}
              y2="9"
              stroke={isComplete ? '#ff99ac' : '#f5ce5b'}
              strokeWidth="1.2"
              opacity="0.85"
            />
          )}

          {/* Pixel Heart (shifted to x+20, y+1) */}
          <g transform="translate(20, 1)">
            {isComplete && (
              <circle
                cx="8"
                cy="8"
                r="9.2"
                fill="rgba(255, 133, 157, 0.25)"
                className="animate-pulse"
              />
            )}
            <path
              d="M3 2h3v1h1v1h2V3h1V2h3v1h1v1h1v4h-1v2h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3v-1H2V8H1V4h1V3h1V2z"
              fill="#261a19"
            />
            <path
              d="M3 3h3v1h1v1h1v3H2V4h1V3z"
              fill={has1 ? '#e84a5f' : '#4a3836'}
            />
            {has1 && <rect x="3" y="4" width="2" height="1" fill="#ff99ac" />}

            <path
              d="M10 3h3v1h1v4H8V5h1V4h1V3z"
              fill={has2 ? '#e84a5f' : '#4a3836'}
            />
            {has2 && <rect x="11" y="4" width="1" height="1" fill="#ff99ac" />}

            <path
              d="M2 8h6v6H7v-1H6v-1H5v-1H4v-1H3v-1H2V8z"
              fill={has3 ? '#d9384d' : '#3d2d2b'}
            />

            <path
              d="M8 8h6v2h-1v1h-1v1h-1v1h-1v1H8V8z"
              fill={has4 ? '#d9384d' : '#3d2d2b'}
            />

            <rect
              x="7"
              y="4"
              width="2"
              height="10"
              fill={isComplete ? '#ffd166' : '#261a19'}
              opacity={isComplete ? 0.55 : 0.45}
            />
            <rect
              x="2"
              y="7"
              width="12"
              height="1"
              fill={isComplete ? '#ffd166' : '#261a19'}
              opacity={isComplete ? 0.55 : 0.45}
            />
          </g>

          {/* Magical Star approaching & lighting up */}
          <g
            transform={`translate(${starX}, ${starY}) scale(${starScale})`}
            style={{ transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            {count >= 1 && (
              <circle
                cx="0"
                cy="0"
                r={count === 4 ? 5.8 : 3 + count * 0.7}
                fill={
                  count === 4
                    ? 'rgba(255, 224, 115, 0.42)'
                    : count === 3
                    ? 'rgba(255, 224, 115, 0.32)'
                    : 'rgba(245, 206, 91, 0.22)'
                }
                className={count >= 2 ? 'animate-pulse' : undefined}
              />
            )}

            {/* 8-bit Pixel Star shape */}
            <rect
              x="-1"
              y="-4"
              width="2"
              height="8"
              fill={count === 0 ? '#8c7a6b' : count >= 3 ? '#fff3b0' : '#f5ce5b'}
            />
            <rect
              x="-4"
              y="-1"
              width="8"
              height="2"
              fill={count === 0 ? '#8c7a6b' : count >= 3 ? '#fff3b0' : '#f5ce5b'}
            />
            <rect
              x="-2"
              y="-2"
              width="4"
              height="4"
              fill={count === 0 ? '#a89685' : '#ffd166'}
            />
            <rect
              x="-1"
              y="-1"
              width="2"
              height="2"
              fill={count === 0 ? '#cbbba8' : '#ffffff'}
            />

            {/* Orbiting magic sparkle pixels as star charges up */}
            {count >= 2 && (
              <rect x="-5" y="-4" width="1" height="1" fill="#56f0d6" className="animate-ping" />
            )}
            {count >= 3 && (
              <rect x="4" y="3" width="1" height="1" fill="#ff99ac" className="animate-ping" />
            )}
            {count === 4 && (
              <>
                <rect x="5" y="-4" width="1.2" height="1.2" fill="#ffe073" />
                <rect x="-5" y="4" width="1.2" height="1.2" fill="#ff99ac" />
              </>
            )}
          </g>
        </svg>
      </div>

      {showCount && (
        <span
          className={`font-pixel tabular-nums whitespace-nowrap ${
            size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-sm' : 'text-xs'
          } ${isComplete ? 'text-[#ffd166] font-bold' : 'text-[#e6d8c8]'}`}
        >
          {count}/4{size === 'sm' ? '' : ' piezas'}
        </span>
      )}
    </div>
  );
}
