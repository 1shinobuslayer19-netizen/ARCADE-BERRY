import { useEffect, useRef, useState } from 'react';
import { MessageCircleHeart, Sparkles } from 'lucide-react';
import { getSugiMascotSprite } from '../game/pixelArt';

interface SugiMascotProps {
  variant?: 'corner' | 'inline';
  label?: string;
  sublabel?: string;
  tip?: string;
  onClick?: () => void;
}

export function SugiMascot({
  variant = 'corner',
  label = 'Sugi',
  sublabel = 'Creador & Guía',
  tip,
  onClick,
}: SugiMascotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frame, setFrame] = useState(0);
  const [showTip, setShowTip] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % 3);
    }, 620);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(getSugiMascotSprite(frame), 0, 0);
  }, [frame]);

  if (variant === 'inline') {
    return (
      <div className="inline-flex items-center gap-2.5 bg-[#231a18] border-2 border-[#6e5548] px-3 py-1.5">
        <canvas
          ref={canvasRef}
          width={16}
          height={16}
          className="h-9 w-9 pixelated shrink-0"
        />
        <div className="text-left leading-tight">
          <div className="flex items-center gap-1">
            <span className="font-pixel text-xs font-bold text-[#ffe073]">{label}</span>
            <Sparkles className="h-3 w-3 text-[#f7b2c4]" />
          </div>
          <p className="font-pixel text-[11px] text-[#cbbba8]">{sublabel}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-end">
      {showTip && tip && (
        <div className="mb-2 w-64 pixel-frame p-3 text-left text-xs text-[#f5efe6] shadow-xl">
          <p className="font-pixel text-[#ffe073] mb-1 flex items-center gap-1.5">
            <MessageCircleHeart className="h-3.5 w-3.5 text-[#ff859d]" />
            Consejo de Sugi
          </p>
          <p className="leading-relaxed text-[#e6d8c8]">{tip}</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          if (onClick) onClick();
          else if (tip) setShowTip((v) => !v);
        }}
        title={tip ? 'Haz clic para ver la misión de Sugi' : `${label} · ${sublabel}`}
        className="pixel-frame px-2.5 py-1.5 flex items-center gap-2 hover:border-[#ffe073] transition-colors cursor-pointer group"
      >
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={16}
            height={16}
            className={`h-8 w-8 pixelated transition-transform ${
              frame === 1 ? '-translate-y-0.5' : ''
            }`}
          />
        </div>
        <div className="text-left leading-tight pr-1">
          <div className="flex items-center gap-1">
            <span className="font-pixel text-xs font-bold text-[#ffe073] group-hover:text-white">
              {label}
            </span>
            <Sparkles className="h-3 w-3 text-[#f7b2c4]" />
          </div>
          <span className="font-pixel text-[10px] text-[#cbbba8] block whitespace-nowrap">
            {sublabel}
          </span>
        </div>
      </button>
    </div>
  );
}
