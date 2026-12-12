import { useEffect, useRef, useState } from 'react';
import { BookOpen, Compass, Heart, HelpCircle, Lock, Play, Volume2, VolumeX } from 'lucide-react';
import { getBerrySprite, getPropSprite, getSugiMascotSprite, getTileSprite } from '../game/pixelArt';
import { hasAllHeartPieces, normalizeHeartPieces, TileType } from '../game/types';
import { HeartProgress } from './HeartProgress';
import { SugiMascot } from './SugiMascot';

interface TitleScreenProps {
  mode: 'TITLE' | 'INTRO';
  collectedPieces: number[];
  muted: boolean;
  onToggleMute: () => void;
  onStartIntro: () => void;
  onOpenChapterMap: () => void;
  onStartLevel1: () => void;
  onOpenFinale?: () => void;
}

const INTRO_CHAPTERS = [
  {
    title: 'La Historia de Sugi y Berry',
    text: '«¡Hola, Berry! Soy Sugi, el creador de esta pequeña aventura.» Bajo el gran cerezo de la aldea guardé un antiguo Talismán del Corazón y una estrella mágica creada especialmente para ti.',
    accent: 'Capítulo I · El Origen',
  },
  {
    title: 'Las Cuatro Estaciones',
    text: 'Los espíritus de la bruma dividieron el corazón en cuatro fragmentos y dispersaron objetos sagrados por El Santuario, El Bosque, El Lago y El Bosque Mágico.',
    accent: 'Capítulo II · La Travesía',
  },
  {
    title: 'La Misión de Berry',
    text: 'Con tu espada, escudo, dash y bola de fuego, acompaña a Berry por los cuatro niveles. Cada pieza iluminará la estrella hasta revelar el verdadero secreto al final.',
    accent: 'Capítulo III · El Primer Paso',
  },
];

export function TitleScreen({
  mode,
  collectedPieces,
  muted,
  onToggleMute,
  onStartIntro,
  onOpenChapterMap,
  onStartLevel1,
  onOpenFinale,
}: TitleScreenProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [introStep, setIntroStep] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const safePieces = normalizeHeartPieces(collectedPieces);
  const secretUnlocked = hasAllHeartPieces(safePieces);

  // Live animated pixel-art countryside backdrop
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const petals = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 23) % 320,
      y: (i * 19) % 180,
      vx: -8 - (i % 5) * 2,
      vy: 12 + (i % 4) * 3,
      size: i % 2 === 0 ? 2 : 3,
    }));

    let last = performance.now();
    const drawScene = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      ctx.imageSmoothingEnabled = false;

      const cols = 20;
      const rows = 12;
      const waterFrame = Math.floor(t * 2) % 2;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let tile = TileType.GRASS;
          if (y === 0 || y === 1) tile = x % 3 === 0 ? TileType.TREE_SAKURA : TileType.TREE_CEDAR;
          else if (y === 8 || y === 9) tile = TileType.WATER;
          else if (y === 6) tile = TileType.DIRT_PATH;
          else if ((x + y) % 7 === 0) tile = TileType.GRASS_FLOWER;

          if ((x === 3 && y === 3) || (x === 16 && y === 3) || (x === 17 && y === 5)) {
            tile = TileType.TREE_SAKURA;
          }
          if (x >= 13 && x <= 15 && y === 3) tile = TileType.HOUSE_ROOF;
          if (x >= 13 && x <= 15 && y === 4) tile = TileType.HOUSE_WALL;
          if (x === 14 && y === 4) tile = TileType.HOUSE_DOOR;
          if (x >= 13 && x <= 15 && y === 5) tile = TileType.WOOD_FLOOR;
          if (x === 9 && (y === 8 || y === 9)) tile = TileType.WOOD_BRIDGE;
          if (x === 9 && y === 7) tile = TileType.DIRT_PATH;
          if (x === 6 && y === 5) tile = TileType.TORII;

          const variant = (x * 73856093) ^ (y * 19349663);
          ctx.drawImage(getTileSprite(tile, waterFrame, variant), x * 16, y * 16);
        }
      }

      // Cozy village ground details
      ctx.drawImage(getPropSprite('deco_sakura_petals'), 3 * 16 + 4, 4 * 16 + 3);
      ctx.drawImage(getPropSprite('deco_sakura_petals'), 16 * 16 + 2, 4 * 16 + 4);
      ctx.drawImage(getPropSprite('deco_clover'), 4 * 16 + 2, 7 * 16 + 2);
      ctx.drawImage(getPropSprite('deco_reeds'), 12 * 16 + 2, 7 * 16 + 4);
      ctx.drawImage(getPropSprite('deco_pebbles'), 7 * 16 + 2, 6 * 16 + 3);

      const lx = 11 * 16 + 8;
      const ly = 5 * 16 + 8;
      const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28 + Math.sin(t * 4) * 2);
      grad.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
      grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lx - 32, ly - 32, 64, 64);
      ctx.drawImage(getPropSprite('lantern_on'), 11 * 16 + 2, 5 * 16 + 2);

      // Berry and Sugi standing peacefully in the village scene
      const walkFrame = Math.floor(t * 2) % 2;
      const sugiFrame = Math.floor(t * 1.4) % 3;
      ctx.drawImage(getBerrySprite('down', walkFrame === 0 ? 'walk0' : 'walk1'), 8 * 16 + 4, 6 * 16 - 4);
      ctx.drawImage(getSugiMascotSprite(sugiFrame), 10 * 16, 6 * 16 - 2);

      for (const p of petals) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > 184) {
          p.y = -4;
          p.x = Math.random() * 340;
        }
        if (p.x < -4) p.x = 324;
        ctx.fillStyle = p.size === 2 ? '#f7b2c4' : '#ffe3ec';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }

      ctx.fillStyle = 'rgba(20, 14, 13, 0.48)';
      ctx.fillRect(0, 0, 320, 192);

      rafId = requestAnimationFrame(drawScene);
    };

    rafId = requestAnimationFrame(drawScene);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (mode === 'INTRO') {
    const slide = INTRO_CHAPTERS[introStep];
    const isLast = introStep === INTRO_CHAPTERS.length - 1;

    return (
      <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-4">
        <canvas
          ref={bgCanvasRef}
          width={320}
          height={192}
          className="fixed inset-0 h-full w-full object-cover pixelated"
        />

        <div className="fixed bottom-4 right-4 z-20">
          <SugiMascot variant="corner" label="Sugi" sublabel="Narrador & Creador" />
        </div>

        <div className="relative z-10 w-full max-w-2xl pixel-frame p-6 md:p-8">
          <div className="flex items-center justify-between border-b border-[#5b463a] pb-3">
            <span className="font-pixel text-sm text-[#f7b2c4]">{slide.accent}</span>
            <button
              type="button"
              onClick={onStartLevel1}
              className="text-xs font-pixel text-[#cbbba8] hover:text-white underline cursor-pointer"
            >
              Saltar Introducción
            </button>
          </div>

          <div className="my-6 flex flex-col md:flex-row items-center gap-6">
            <div className="shrink-0 flex flex-col items-center justify-center border-2 border-[#6e5548] bg-[#1e1714] p-4 w-48 h-36">
              <HeartProgress collectedPieces={collectedPieces} size="md" />
              <span className="mt-2 font-pixel text-xs text-[#ffe073]">
                {introStep + 1} / {INTRO_CHAPTERS.length} · Sugi te guía
              </span>
            </div>

            <div>
              <h2 className="font-pixel text-2xl md:text-3xl font-bold text-[#fff4e6]">
                {slide.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#e6d8c8]">{slide.text}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#5b463a]">
            <div className="flex items-center gap-2">
              {INTRO_CHAPTERS.map((c, idx) => (
                <button
                  key={c.title}
                  type="button"
                  aria-label={`Ir a ${c.title}`}
                  onClick={() => setIntroStep(idx)}
                  className={`h-2.5 w-6 transition-colors cursor-pointer ${
                    idx === introStep ? 'bg-[#e85d75]' : 'bg-[#4f3d36]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onStartLevel1();
                } else {
                  setIntroStep((s) => s + 1);
                }
              }}
              className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-5 py-2.5 text-base text-white flex items-center gap-2 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              {isLast ? 'Comenzar Nivel 1' : 'Continuar'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center p-4">
      <canvas
        ref={bgCanvasRef}
        width={320}
        height={192}
        className="fixed inset-0 h-full w-full object-cover pixelated"
      />

      {/* Audio Toggle Corner */}
      <div className="fixed top-4 right-4 z-20">
        <button
          type="button"
          onClick={onToggleMute}
          className="pixel-btn bg-[#2c221e] hover:bg-[#3d302a] px-3 py-2 text-xs text-[#f5efe6] flex items-center gap-2 cursor-pointer"
          aria-label={muted ? 'Activar música y efectos' : 'Silenciar audio'}
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#e85d75]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#f5ce5b]" />
          )}
          <span>{muted ? 'Audio Silenciado' : 'Audio Activo'}</span>
        </button>
      </div>

      {/* Permanent Animated Sugi Creator Mascot Corner */}
      <div className="fixed bottom-4 right-4 z-20">
        <SugiMascot
          variant="corner"
          label="Sugi"
          sublabel="Creador del Juego"
          tip="¡Hola, Berry! Reúne las 4 piezas del corazón junto a tu estrella mágica para descubrir mi secreto."
        />
      </div>

      <div className="relative z-10 w-full max-w-xl pixel-frame p-7 md:p-9 text-center">
        <div className="flex justify-center mb-3">
          <HeartProgress collectedPieces={collectedPieces} size="lg" />
        </div>

        <p className="font-pixel text-xs tracking-wider text-[#f7b2c4]">
          Aventura Pixel Art · Una historia de Sugi para Berry
        </p>

        <h1 className="mt-1 font-pixel text-4xl md:text-5xl font-bold text-[#fff5e6] tracking-tight">
          Sendas del Corazón
        </h1>

        <p className="mt-3 text-sm md:text-base text-[#dccbb8] max-w-md mx-auto leading-relaxed">
          Guía a <strong>Berry</strong> con su espada, escudo y magia a través de cuatro mundos distintos para reunir las piezas del corazón y guiar la estrella mágica.
        </p>

        <div className="mt-7 flex flex-col gap-3 max-w-xs mx-auto">
          <button
            type="button"
            onClick={onStartIntro}
            className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-6 py-3 text-lg text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            Comenzar Aventura
          </button>

          <button
            type="button"
            onClick={onOpenChapterMap}
            className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] px-5 py-2.5 text-sm text-[#f5efe6] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Compass className="h-4 w-4 text-[#f5ce5b]" />
            Mapa de 4 Niveles ({safePieces.length}/4)
          </button>

          {secretUnlocked && onOpenFinale ? (
            <button
              type="button"
              onClick={onOpenFinale}
              className="pixel-btn bg-[#7b2cbf] hover:bg-[#9d4edd] px-5 py-2.5 text-sm text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className="h-4 w-4 fill-current text-[#ff99ac]" />
              Revivir Final Secreto
            </button>
          ) : (
            <div className="border border-[#5b463a] bg-[#211816] px-4 py-2 text-xs font-pixel text-[#cbbba8] flex items-center justify-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#f5ce5b] shrink-0" />
              <span>Secreto Final Bloqueado ({safePieces.length}/4 piezas)</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="pixel-btn bg-[#2c221e] hover:bg-[#3a2d28] px-5 py-2 text-sm text-[#d4c4b2] flex items-center justify-center gap-2 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 text-[#f7b2c4]" />
            {showControls ? 'Ocultar Controles' : 'Controles y Mecánicas'}
          </button>
        </div>

        {showControls && (
          <div className="mt-5 border-t border-[#5b463a] pt-4 text-left grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#e3d5c5]">
            <div className="bg-[#1e1714] border border-[#4a3a33] p-3">
              <p className="font-pixel text-[#f5ce5b] mb-1">Movimiento y Dash</p>
              <p>
                <strong>WASD / Flechas</strong> para caminar y <strong>Q</strong> para hacer un dash rápido y esquivar.
              </p>
            </div>
            <div className="bg-[#1e1714] border border-[#4a3a33] p-3">
              <p className="font-pixel text-[#f7b2c4] mb-1">Espada, Escudo y Fuego</p>
              <p>
                <strong>Clic izquierdo</strong> espada, mantener <strong>E</strong> escudo y <strong>R</strong> para lanzar una bola de fuego.
              </p>
            </div>
            <div className="bg-[#1e1714] border border-[#4a3a33] p-3 sm:col-span-2 flex items-start gap-2">
              <BookOpen className="h-4 w-4 text-[#8fd998] shrink-0 mt-0.5" />
              <p>
                Pulsa <strong>F</strong> o <strong>Enter</strong> junto a personajes, carteles, faroles, portones y puertas mágicas entre niveles.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
