import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Heart, Home, MailOpen, Sparkles } from 'lucide-react';
import { sound } from '../game/audio';
import {
  getBerryBlushSprite,
  getBerrySprite,
  getPropSprite,
  getSugiMascotSprite,
} from '../game/pixelArt';
import {
  ROMANTIC_LETTER_PARAGRAPHS,
  ROMANTIC_LETTER_SIGNATURE,
  ROMANTIC_LETTER_TITLE,
} from '../game/romanticLetter';
import { HeartProgress } from './HeartProgress';

type FinaleStage =
  | 'HEART_REBUILD'
  | 'ENVELOPE'
  | 'LETTER_OPEN'
  | 'PROPOSAL'
  | 'ACCEPTED';

interface RomanticFinaleProps {
  score: number;
  muted: boolean;
  onProposalAccepted: () => void;
  onOpenChapterMap: () => void;
  onReturnTitle: () => void;
}

interface BgParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  kind: 'star' | 'petal' | 'heart' | 'burst';
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

function PixelSpriteBadge({
  spriteType,
  scaleClass = 'h-16 w-16',
  dir = 'down',
  moving = false,
}: {
  spriteType: 'sugi' | 'berry' | 'berry_blush' | 'envelope';
  scaleClass?: string;
  dir?: 'left' | 'right' | 'down';
  moving?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const id = window.setInterval(
      () => setFrame((f) => (f + 1) % 2),
      moving ? 180 : 480
    );
    return () => clearInterval(id);
  }, [moving]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (spriteType === 'sugi') {
      ctx.drawImage(getSugiMascotSprite(frame), 1, 1);
    } else if (spriteType === 'berry') {
      ctx.drawImage(
        getBerrySprite(dir, frame === 0 ? 'walk0' : 'walk1'),
        0,
        0
      );
    } else if (spriteType === 'berry_blush') {
      if (moving && dir !== 'down') {
        ctx.drawImage(
          getBerrySprite(dir, frame === 0 ? 'walk0' : 'walk1'),
          0,
          0
        );
      } else {
        ctx.drawImage(getBerryBlushSprite(), 0, 0);
      }
    } else {
      ctx.drawImage(getPropSprite('closed_envelope'), 0, 3);
    }
  }, [spriteType, frame, dir, moving]);

  return (
    <canvas
      ref={ref}
      width={18}
      height={18}
      className={`${scaleClass} pixelated shrink-0`}
    />
  );
}

export function RomanticFinale({
  score,
  muted,
  onProposalAccepted,
  onOpenChapterMap,
  onReturnTitle,
}: RomanticFinaleProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BgParticle[]>([]);

  const [stage, setStage] = useState<FinaleStage>('HEART_REBUILD');
  const [piecesMerged, setPiecesMerged] = useState(false);
  const [showSugiPrompt, setShowSugiPrompt] = useState(false);

  // Interactive envelope state: Berry can walk up to the envelope or interact directly
  const [berryOffsetX, setBerryOffsetX] = useState(-36);
  const [berryDir, setBerryDir] = useState<'left' | 'right' | 'down'>('down');
  const [berryWalking, setBerryWalking] = useState(false);

  // Open letter unfolding & full-paragraph reveal state
  const [letterUnfolded, setLetterUnfolded] = useState(false);
  const [revealedParagraphs, setRevealedParagraphs] = useState(0);
  const letterReadyToContinue =
    letterUnfolded && revealedParagraphs > ROMANTIC_LETTER_PARAGRAPHS.length;

  // Start gentle romantic music loop
  useEffect(() => {
    if (!muted) {
      sound.setRomanticMusic(true);
    }
    return () => {
      sound.setRomanticMusic(false);
    };
  }, [muted]);

  // Act 1 timing: 4 pieces fly inward -> merge -> petals & stars burst -> Sugi speaks
  useEffect(() => {
    if (stage !== 'HEART_REBUILD') return;
    setPiecesMerged(false);
    setShowSugiPrompt(false);

    const mergeTimer = window.setTimeout(() => {
      setPiecesMerged(true);
      sound.playHeartPieceFanfare();
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42;
        const spd = 25 + Math.random() * 55;
        particlesRef.current.push({
          x: 240,
          y: 135,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: i % 2 === 0 ? 3 : 2,
          kind: 'burst',
          color: i % 3 === 0 ? '#ffe073' : i % 3 === 1 ? '#ff859d' : '#ffffff',
          alpha: 1,
          life: 0,
          maxLife: 1.5 + Math.random() * 0.8,
        });
      }
    }, 1150);

    const sugiTimer = window.setTimeout(() => {
      setShowSugiPrompt(true);
    }, 2400);

    return () => {
      clearTimeout(mergeTimer);
      clearTimeout(sugiTimer);
    };
  }, [stage]);

  const openEnvelopeNow = useCallback((immediateText = false) => {
    sound.playEnvelopeOpen();
    setLetterUnfolded(false);
    setRevealedParagraphs(
      immediateText ? ROMANTIC_LETTER_PARAGRAPHS.length + 1 : 0
    );
    setStage('LETTER_OPEN');
  }, []);

  // Berry movement & [F]/[Enter] interaction in ENVELOPE stage
  useEffect(() => {
    if (stage !== 'ENVELOPE') return;
    setBerryOffsetX(-36);
    setBerryDir('down');
    setBerryWalking(false);

    let walkTimeout: number | undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyF' || e.code === 'Enter') {
        e.preventDefault();
        setBerryDir('right');
        setBerryOffsetX(0);
        openEnvelopeNow(false);
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setBerryDir('right');
        setBerryWalking(true);
        setBerryOffsetX((x) => Math.min(20, x + 10));
        window.clearTimeout(walkTimeout);
        walkTimeout = window.setTimeout(() => setBerryWalking(false), 180);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setBerryDir('left');
        setBerryWalking(true);
        setBerryOffsetX((x) => Math.max(-56, x - 10));
        window.clearTimeout(walkTimeout);
        walkTimeout = window.setTimeout(() => setBerryWalking(false), 180);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(walkTimeout);
    };
  }, [stage, openEnvelopeNow]);

  // Smooth unfold (small -> comfortable size) + gentle paragraph cascade without forced scrolling
  useEffect(() => {
    if (stage !== 'LETTER_OPEN') return;

    const unfoldTimer = window.setTimeout(() => {
      setLetterUnfolded(true);
    }, 55);

    return () => {
      clearTimeout(unfoldTimer);
    };
  }, [stage]);

  useEffect(() => {
    if (stage !== 'LETTER_OPEN' || !letterUnfolded) return;
    const totalSteps = ROMANTIC_LETTER_PARAGRAPHS.length + 1;
    if (revealedParagraphs >= totalSteps) return;

    const timer = window.setTimeout(
      () => {
        setRevealedParagraphs((prev) => Math.min(totalSteps, prev + 1));
      },
      revealedParagraphs === 0 ? 420 : 120
    );

    return () => clearTimeout(timer);
  }, [stage, letterUnfolded, revealedParagraphs]);

  // Romantic starry/petal/heart animated backdrop canvas
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const paletteStars = ['#fff3b0', '#ffe073', '#ffffff', '#f7b2c4'];
    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 48; i++) {
        particlesRef.current.push({
          x: Math.random() * 480,
          y: Math.random() * 270,
          vx: (Math.random() - 0.5) * 6,
          vy: -4 - Math.random() * 8,
          size: i % 4 === 0 ? 2 : 1,
          kind: i % 3 === 0 ? 'petal' : 'star',
          color: paletteStars[i % paletteStars.length],
          alpha: 0.4 + Math.random() * 0.6,
          life: Math.random() * 6,
          maxLife: 8 + Math.random() * 6,
        });
      }
    }

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      ctx.imageSmoothingEnabled = false;
      const grad = ctx.createLinearGradient(0, 0, 0, 270);
      if (stage === 'PROPOSAL' || stage === 'ACCEPTED') {
        grad.addColorStop(0, '#140b24');
        grad.addColorStop(0.55, '#251238');
        grad.addColorStop(1, '#361634');
      } else {
        grad.addColorStop(0, '#16111c');
        grad.addColorStop(0.6, '#231726');
        grad.addColorStop(1, '#2b1922');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 480, 270);

      const centerGlow = ctx.createRadialGradient(240, 130, 12, 240, 130, 185);
      centerGlow.addColorStop(
        0,
        stage === 'ACCEPTED'
          ? 'rgba(255, 117, 143, 0.30)'
          : 'rgba(255, 209, 102, 0.16)'
      );
      centerGlow.addColorStop(1, 'rgba(20, 11, 36, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, 480, 270);

      if (particlesRef.current.length < 75 && Math.random() < 0.38) {
        const isRomantic = stage === 'PROPOSAL' || stage === 'ACCEPTED';
        particlesRef.current.push({
          x: Math.random() * 480,
          y: isRomantic ? 274 : -4,
          vx: isRomantic ? (Math.random() - 0.5) * 14 : -10 - Math.random() * 12,
          vy: isRomantic ? -14 - Math.random() * 16 : 12 + Math.random() * 12,
          size: 2,
          kind: isRomantic && Math.random() < 0.5 ? 'heart' : 'petal',
          color: Math.random() < 0.5 ? '#ff859d' : '#ffe073',
          alpha: 0.85,
          life: 0,
          maxLife: 10,
        });
      }

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        if (pt.kind === 'burst') {
          pt.vx *= Math.pow(0.25, dt);
          pt.vy *= Math.pow(0.25, dt);
        }

        const fade =
          pt.kind === 'burst'
            ? Math.max(0, 1 - pt.life / pt.maxLife)
            : pt.kind === 'star'
            ? 0.4 + 0.5 * Math.abs(Math.sin(t * 2.2 + i))
            : pt.alpha;

        ctx.globalAlpha = fade;
        ctx.fillStyle = pt.color;

        if (pt.kind === 'heart') {
          const hx = Math.round(pt.x);
          const hy = Math.round(pt.y);
          ctx.fillRect(hx - 2, hy - 1, 2, 2);
          ctx.fillRect(hx + 1, hy - 1, 2, 2);
          ctx.fillRect(hx - 1, hy, 3, 2);
          ctx.fillRect(hx, hy + 2, 1, 1);
        } else {
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        }

        if (
          pt.life >= pt.maxLife ||
          pt.x < -16 ||
          pt.x > 496 ||
          pt.y < -16 ||
          pt.y > 286
        ) {
          list.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  const handleAcceptProposal = () => {
    sound.playProposalYesFanfare();
    onProposalAccepted();
    setStage('ACCEPTED');
    for (let i = 0; i < 65; i++) {
      const ang = (Math.PI * 2 * i) / 65 + Math.random() * 0.2;
      const spd = 30 + Math.random() * 90;
      particlesRef.current.push({
        x: 240,
        y: 120,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: i % 2 === 0 ? 3 : 2,
        kind: i % 3 === 0 ? 'heart' : 'burst',
        color: i % 3 === 0 ? '#ff4d6d' : i % 3 === 1 ? '#ffe073' : '#ff99ac',
        alpha: 1,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.2,
      });
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-y-auto flex items-center justify-center p-3 sm:p-6">
      <canvas
        ref={bgCanvasRef}
        width={480}
        height={270}
        className="fixed inset-0 h-full w-full object-cover pixelated pointer-events-none"
      />

      {/* ACT 1: HEART RECONSTRUCTION + STAR ARRIVAL + SUGI SECRET */}
      {stage === 'HEART_REBUILD' && (
        <div className="relative z-10 w-full max-w-2xl text-center flex flex-col items-center my-auto">
          <div className="relative h-36 w-56 flex items-center justify-center mb-2">
            <div
              className="absolute transition-all duration-1000 ease-out"
              style={{
                transform: piecesMerged
                  ? 'translate(-12px, -12px) scale(0)'
                  : 'translate(-110px, -55px) scale(1.1)',
                opacity: piecesMerged ? 0 : 1,
              }}
            >
              <div className="h-8 w-8 bg-[#e84a5f] border-2 border-[#ffd166] rotate-[-12deg]" />
            </div>
            <div
              className="absolute transition-all duration-1000 ease-out"
              style={{
                transform: piecesMerged
                  ? 'translate(12px, -12px) scale(0)'
                  : 'translate(110px, -55px) scale(1.1)',
                opacity: piecesMerged ? 0 : 1,
              }}
            >
              <div className="h-8 w-8 bg-[#ff758f] border-2 border-[#ffd166] rotate-[12deg]" />
            </div>
            <div
              className="absolute transition-all duration-1000 ease-out"
              style={{
                transform: piecesMerged
                  ? 'translate(-12px, 12px) scale(0)'
                  : 'translate(-110px, 55px) scale(1.1)',
                opacity: piecesMerged ? 0 : 1,
              }}
            >
              <div className="h-8 w-8 bg-[#d9384d] border-2 border-[#ffd166] rotate-[8deg]" />
            </div>
            <div
              className="absolute transition-all duration-1000 ease-out"
              style={{
                transform: piecesMerged
                  ? 'translate(12px, 12px) scale(0)'
                  : 'translate(110px, 55px) scale(1.1)',
                opacity: piecesMerged ? 0 : 1,
              }}
            >
              <div className="h-8 w-8 bg-[#c93c4d] border-2 border-[#ffd166] rotate-[-8deg]" />
            </div>

            <div
              className="transition-all duration-700 ease-out"
              style={{
                transform: piecesMerged ? 'scale(1.15)' : 'scale(0.65)',
                opacity: piecesMerged ? 1 : 0.35,
              }}
            >
              <HeartProgress
                collectedPieces={piecesMerged ? [1, 2, 3, 4] : []}
                size="lg"
                showCount={false}
              />
            </div>
          </div>

          <p className="font-pixel text-xs tracking-wider text-[#ffe073]">
            4 de 4 piezas reunidas · La estrella alcanzó el corazón
          </p>
          <h2 className="mt-1 font-pixel text-2xl md:text-3xl font-bold text-[#fff5e6]">
            {piecesMerged ? '¡El Corazón Está Completo!' : 'Uniendo las cuatro piezas...'}
          </h2>

          {showSugiPrompt && (
            <div className="mt-5 w-full pixel-frame p-4 md:p-5 text-left transition-opacity duration-500">
              <div className="flex items-start gap-4">
                <div className="border-2 border-[#6e5548] bg-[#1e1714] p-1.5 shrink-0">
                  <PixelSpriteBadge spriteType="sugi" scaleClass="h-14 w-14" />
                </div>
                <div className="flex-1">
                  <p className="font-pixel text-sm font-bold text-[#ffe073]">Sugi</p>
                  <p className="mt-1 text-base text-[#fff5e6] leading-snug">
                    «¡Lo conseguiste! Pero todavía hay algo que no sabes...»
                  </p>
                  <p className="mt-2 font-pixel text-sm md:text-base text-[#f7b2c4]">
                    ¿Quieres conocer el verdadero secreto de esta aventura?
                  </p>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playPickup();
                        setStage('ENVELOPE');
                      }}
                      className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-5 py-2.5 text-sm md:text-base text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 text-[#ffe073]" />
                      Sí, quiero descubrirlo
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ACT 2: ROMANTIC PIXEL SHRINE WITH CLOSED ENVELOPE FOR BERRY TO OPEN */}
      {stage === 'ENVELOPE' && (
        <div className="relative z-10 w-full max-w-xl pixel-frame p-6 sm:p-8 text-center my-auto">
          <div className="inline-flex items-center gap-2 border border-[#755b4b] bg-[#1d1417] px-3 py-1 mb-4">
            <Sparkles className="h-3.5 w-3.5 text-[#ffe073]" />
            <span className="font-pixel text-xs tracking-wide text-[#ffe073]">
              Un mensaje guardado desde el comienzo
            </span>
          </div>

          {/* Pixel-art shrine stage with Berry + glowing floating closed envelope */}
          <div className="relative mx-auto max-w-md border-2 border-[#5b463a] bg-gradient-to-b from-[#1e1424] via-[#271829] to-[#2e1e24] px-4 pt-6 pb-4 mb-5 overflow-hidden">
            <div className="flex items-end justify-center gap-6 sm:gap-10 min-h-[116px]">
              <div
                className="flex flex-col items-center transition-transform duration-150"
                style={{ transform: `translateX(${berryOffsetX}px)` }}
              >
                <PixelSpriteBadge
                  spriteType="berry_blush"
                  scaleClass="h-16 w-16 sm:h-20 sm:w-20"
                  dir={berryDir}
                  moving={berryWalking}
                />
                <span className="mt-1 font-pixel text-[11px] text-[#f7b2c4]">
                  Berry
                </span>
              </div>

              <button
                type="button"
                onClick={() => openEnvelopeNow(false)}
                aria-label="Abrir sobre cerrado"
                className="group relative flex flex-col items-center p-3 border-2 border-[#f5ce5b] bg-[#24181c] hover:bg-[#332026] transition-transform hover:scale-105 cursor-pointer shadow-[0_0_24px_rgba(245,206,91,0.28)]"
              >
                <div className="animate-bounce">
                  <PixelSpriteBadge
                    spriteType="envelope"
                    scaleClass="h-16 w-16 sm:h-20 sm:w-20"
                  />
                </div>
                <span className="mt-1 font-pixel text-xs text-[#ffe073]">
                  Sobre sellado [F]
                </span>
              </button>
            </div>

            {/* Pixel wooden ground strip */}
            <div className="mt-3 h-2 w-full bg-[#4b382e] border-t border-[#755b4b]" />
          </div>

          <h2 className="font-pixel text-2xl sm:text-3xl font-bold text-[#fff5e6]">
            Hay una carta para ti, Berry
          </h2>
          <p className="mt-2 font-pixel text-sm sm:text-base text-[#e6d8c8]">
            Acércate con [A]/[D] o haz clic sobre el sobre cerrado para abrirlo.
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => openEnvelopeNow(false)}
              className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-6 py-2.5 text-base sm:text-lg text-white flex items-center gap-2 cursor-pointer"
            >
              <MailOpen className="h-4 w-4" />
              Abrir Carta [F]
            </button>
          </div>
        </div>
      )}

      {/* ACT 3: OPEN ROMANTIC LETTER (SMOOTH UNFOLD + FULL PARAGRAPHS + PIXEL TYPOGRAPHY + NO AUTO-ADVANCE) */}
      {stage === 'LETTER_OPEN' && (
        <div
          className="relative z-10 w-full max-w-3xl my-auto transition-all duration-700 ease-out"
          style={{
            transform: letterUnfolded
              ? 'scale(1) translateY(0px)'
              : 'scale(0.24) translateY(36px)',
            opacity: letterUnfolded ? 1 : 0,
          }}
        >
          <div className="border-4 border-[#c99e67] bg-[#fbf1de] text-[#2e1e17] shadow-[0_14px_0_#38211b,0_24px_50px_rgba(0,0,0,0.65)] p-4 sm:p-7 md:p-8">
            {/* Inner pixel parchment border */}
            <div className="border-2 border-[#e3c79d] p-4 sm:p-6 bg-[#fdf7eb]">
              {/* Letter Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#e3c79d] pb-3.5 mb-4">
                <div className="flex items-center gap-2.5">
                  <Heart className="h-5 w-5 sm:h-6 sm:w-6 fill-[#c93c4d] text-[#c93c4d] shrink-0" />
                  <h2 className="font-pixel text-xl sm:text-2xl md:text-3xl font-bold text-[#8a2332]">
                    {ROMANTIC_LETTER_TITLE}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <PixelSpriteBadge
                    spriteType="sugi"
                    scaleClass="h-9 w-9 border border-[#d6b384] bg-[#2a1d19] p-0.5"
                  />
                </div>
              </div>

              {/* Full Scrollable Parchment Body (Zero auto-scroll, zero truncation, crisp pixel typography) */}
              <div className="max-h-[54vh] sm:max-h-[58vh] overflow-y-auto pr-2 sm:pr-3 space-y-4 font-pixel text-[17px] sm:text-[19px] leading-[1.65] text-[#35231b]">
                {ROMANTIC_LETTER_PARAGRAPHS.map((paragraph, idx) => {
                  const isVisible = revealedParagraphs >= idx + 1;
                  return (
                    <p
                      key={idx}
                      className="transition-all duration-500 ease-out"
                      style={{
                        opacity: isVisible ? 1 : 0,
                        transform: isVisible ? 'translateY(0)' : 'translateY(6px)',
                      }}
                    >
                      {paragraph}
                    </p>
                  );
                })}

                <p
                  className="pt-3 font-pixel text-lg sm:text-xl text-[#9c2b3c] font-bold text-right transition-all duration-500 ease-out"
                  style={{
                    opacity:
                      revealedParagraphs >= ROMANTIC_LETTER_PARAGRAPHS.length + 1
                        ? 1
                        : 0,
                    transform:
                      revealedParagraphs >= ROMANTIC_LETTER_PARAGRAPHS.length + 1
                        ? 'translateY(0)'
                        : 'translateY(6px)',
                  }}
                >
                  {ROMANTIC_LETTER_SIGNATURE}
                </p>
              </div>

              {/* Footer: waits peacefully forever until Javiera clicks Continue */}
              <div className="mt-5 pt-4 border-t-2 border-[#e3c79d] flex flex-wrap items-center justify-between gap-3">
                <span className="font-pixel text-xs sm:text-sm text-[#7c5842]">
                  {letterReadyToContinue
                    ? 'Tómate todo el tiempo que necesites para leerla.'
                    : 'Desplegando la carta...'}
                </span>

                {letterReadyToContinue && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playLantern();
                      setStage('PROPOSAL');
                    }}
                    className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-5 py-2.5 text-sm sm:text-base text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Heart className="h-4 w-4 fill-current shrink-0" />
                    Continuar · Hay algo más que quiero preguntarte...
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACT 4A: THE FINAL PROPOSAL */}
      {stage === 'PROPOSAL' && (
        <div className="relative z-10 w-full max-w-2xl text-center flex flex-col items-center px-4 my-auto">
          <div className="flex items-center justify-center gap-4 mb-3">
            <PixelSpriteBadge spriteType="berry_blush" scaleClass="h-16 w-16" />
            <Heart className="h-9 w-9 fill-[#ff4d6d] text-[#ffd166] animate-pulse" />
            <PixelSpriteBadge spriteType="sugi" scaleClass="h-16 w-16" />
          </div>

          <p className="font-pixel text-xs tracking-widest text-[#ffe073] mb-2">
            Bajo las estrellas del Bosque Mágico
          </p>

          <h1
            className="font-pixel text-3xl sm:text-4xl md:text-5xl font-bold text-[#fff5f8] leading-tight"
            style={{
              textWrap: 'balance',
              textShadow: '0 3px 16px rgba(255, 77, 109, 0.55)',
            }}
          >
            Javiera, ¿quieres ser mi novia?
          </h1>

          <p className="mt-4 font-pixel text-base sm:text-lg text-[#f7d9e3] max-w-xl leading-relaxed">
            He esperado tanto tiempo para poder preguntarte esto...
          </p>

          <div className="mt-7">
            <button
              type="button"
              onClick={handleAcceptProposal}
              className="pixel-btn bg-[#d6344d] hover:bg-[#eb4660] px-8 py-3.5 text-lg md:text-xl text-white shadow-xl cursor-pointer transition-transform hover:scale-105"
            >
              Sí, quiero ❤️
            </button>
          </div>
        </div>
      )}

      {/* ACT 4B: CELEBRATION & KEEPSAKE FINALE */}
      {stage === 'ACCEPTED' && (
        <div className="relative z-10 w-full max-w-xl pixel-frame p-6 md:p-7 text-center my-auto">
          <div className="flex items-center justify-center gap-4 mb-3">
            <PixelSpriteBadge spriteType="berry_blush" scaleClass="h-16 w-16" />
            <HeartProgress collectedPieces={[1, 2, 3, 4]} size="md" showCount={false} />
            <PixelSpriteBadge spriteType="sugi" scaleClass="h-16 w-16" />
          </div>

          <p className="font-pixel text-xs text-[#ffe073]">
            ¡Nuestra aventura apenas comienza!
          </p>
          <h2 className="mt-1 font-pixel text-3xl font-bold text-[#fff5e6]">
            ¡Dijo que sí! ❤️
          </h2>
          <p className="mt-2 font-pixel text-sm sm:text-base text-[#f5dbe3] leading-relaxed">
            Gracias por recorrer cada rincón de este mundo, Javiera. Este corazón completo y cada estrella brillan ahora por nosotros.
          </p>

          <p className="mt-3 font-pixel text-xs text-[#cbbba8] tabular-nums">
            Puntuación de la travesía: <span className="text-[#f5ce5b]">{score} pts</span>
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openEnvelopeNow(true)}
              className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-4 py-2 text-xs md:text-sm text-white flex items-center gap-1.5 cursor-pointer"
            >
              <MailOpen className="h-4 w-4" />
              Releer la Carta
            </button>
            <button
              type="button"
              onClick={onOpenChapterMap}
              className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] px-4 py-2 text-xs md:text-sm text-[#f5efe6] flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#f5ce5b]" />
              Mapa de 4 Niveles
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="pixel-btn bg-[#2c221e] hover:bg-[#3a2d28] px-4 py-2 text-xs md:text-sm text-[#cbbba8] flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              Inicio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
