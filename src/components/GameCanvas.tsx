import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Flame,
  Gamepad2,
  Heart,
  Home,
  KeyRound,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sword,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { sound } from '../game/audio';
import { AdventureEngine, GameSnapshot, VIEWPORT_H, VIEWPORT_W } from '../game/engine';
import { CAMPAIGN_LEVELS } from '../game/levels';
import { getBerrySprite, getNpcSprite, getPropSprite, getSugiMascotSprite } from '../game/pixelArt';
import {
  hasAllHeartPieces,
  isLevelUnlocked,
  ItemKind,
  normalizeHeartPieces,
  PortraitId,
  REQUIRED_HEART_PIECES,
} from '../game/types';
import { HeartProgress } from './HeartProgress';
import { RomanticFinale } from './RomanticFinale';
import { SugiMascot } from './SugiMascot';

interface GameCanvasProps {
  levelId: number;
  collectedPieces: number[];
  muted: boolean;
  onToggleMute: () => void;
  onLevelComplete: (levelId: number, score: number, omamori: number) => void;
  onProposalAccepted: () => void;
  onSelectLevel: (levelId: number) => void;
  onReturnTitle: () => void;
  onOpenChapterMap: () => void;
}

function MissionItemIcon({ kind, collected }: { kind: ItemKind; collected: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(getPropSprite(kind), 0, 0);
  }, [kind]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      className={`h-4 w-4 pixelated transition-opacity ${
        collected ? 'opacity-100 scale-110' : 'opacity-35 grayscale'
      }`}
    />
  );
}

function PixelPortrait({ portrait }: { portrait: PortraitId }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 18, 18);

    if (portrait === 'berry' || portrait === 'akane') {
      ctx.drawImage(getBerrySprite('down', 'walk0'), 0, 0);
    } else if (portrait === 'sugi') {
      ctx.drawImage(getSugiMascotSprite(0), 1, 1);
    } else if (
      portrait === 'fumiko' ||
      portrait === 'kenji' ||
      portrait === 'kitsune' ||
      portrait === 'haruto' ||
      portrait === 'mei' ||
      portrait === 'ren'
    ) {
      ctx.drawImage(getNpcSprite(portrait), 1, 1);
    } else if (portrait === 'spirit') {
      ctx.drawImage(getPropSprite('heart_piece'), 1, 3);
    } else {
      ctx.drawImage(getPropSprite('sign'), 3, 5);
    }
  }, [portrait]);

  return (
    <canvas
      ref={ref}
      width={18}
      height={18}
      className="h-12 w-12 shrink-0 pixelated border-2 border-[#6e5548] bg-[#1e1714] p-1"
    />
  );
}

export function GameCanvas({
  levelId,
  collectedPieces,
  muted,
  onToggleMute,
  onLevelComplete,
  onProposalAccepted,
  onSelectLevel,
  onReturnTitle,
  onOpenChapterMap,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<AdventureEngine | null>(null);
  const savedPieceRef = useRef(false);
  const portalHandledRef = useRef(false);
  const collectedPiecesRef = useRef<number[]>(normalizeHeartPieces(collectedPieces));

  const [paused, setPaused] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState<number | null>(null);
  const [finalComplete, setFinalComplete] = useState(false);
  const [secretLockedPieces, setSecretLockedPieces] = useState<number[] | null>(null);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    collectedPiecesRef.current = normalizeHeartPieces(collectedPieces);
  }, [collectedPieces]);
  const levelMeta = CAMPAIGN_LEVELS.find((l) => l.id === levelId) ?? CAMPAIGN_LEVELS[0];

  const [snap, setSnap] = useState<GameSnapshot>({
    levelId,
    hp: 6,
    maxHp: 6,
    inventory: {
      questTokens: 0,
      requiredTokens: 3,
      questTokenLabel: 'Reliquias',
      missionItems: levelMeta.missionCollectibles.map((c) => ({
        kind: c.kind,
        name: c.name,
        collected: false,
      })),
      hasBridgeKey: false,
      omamoriCount: 0,
      onigiriCount: 0,
      lanternsLit: 0,
      totalLanterns: 6,
      defeatedGuardian: false,
      collectedHeartPiece: false,
      portalOpen: false,
    },
    score: 0,
    isShielding: false,
    dashCooldownRatio: 0,
    fireballCooldownRatio: 0,
    fireballJustReady: false,
    dialogue: null,
    dialogueIndex: 0,
    nearbyHint: null,
    bossHp: null,
    heartPieceJustCollected: false,
    portalEntered: false,
    gameOver: false,
  });

  useEffect(() => {
    savedPieceRef.current = false;
    portalHandledRef.current = false;
    setPaused(false);
    setTransitionTarget(null);
    setFinalComplete(false);
    setSecretLockedPieces(null);

    const initialPieces = collectedPiecesRef.current;
    const engine = new AdventureEngine(
      levelId,
      (nextSnap) => {
        setSnap(nextSnap);

        if (nextSnap.heartPieceJustCollected && !savedPieceRef.current) {
          savedPieceRef.current = true;
          onLevelComplete(levelId, nextSnap.score, nextSnap.inventory.omamoriCount);
        }

        if (nextSnap.portalEntered && !portalHandledRef.current) {
          portalHandledRef.current = true;
          const updatedPieces = normalizeHeartPieces([
            ...collectedPiecesRef.current,
            levelId,
          ]);
          if (hasAllHeartPieces(updatedPieces)) {
            setFinalComplete(true);
          } else if (levelId < 4) {
            setTransitionTarget(levelId + 1);
          } else {
            setSecretLockedPieces(updatedPieces);
          }
        }
      },
      initialPieces
    );
    engineRef.current = engine;

    if (!muted) {
      sound.startMusic();
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!pausedRef.current) {
        engine.update(dt);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        engine.render(ctx);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      engine.clearKeys();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId, runId]);

  // Smooth transition screen timer before loading next level map
  useEffect(() => {
    if (transitionTarget === null) return;
    const timer = window.setTimeout(() => {
      const target = transitionTarget;
      setTransitionTarget(null);
      onSelectLevel(target);
    }, 1250);
    return () => clearTimeout(timer);
  }, [transitionTarget, onSelectLevel]);

  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Exact player controls:
  // WASD / Arrows: move
  // Left mouse click on canvas: sword attack
  // E (hold): raise & hold shield
  // Q: dash
  // R: fireball
  // F / Enter: interact / enter portal door / advance dialogue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || engine.portalEntered) return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Escape') {
        if (!engine.portalEntered && !engine.gameOver) {
          setPaused((prev) => !prev);
          engine.clearKeys();
        }
        return;
      }

      if (pausedRef.current) return;

      if (e.code === 'KeyE') {
        engine.setShielding(true);
        return;
      }

      if (e.code === 'KeyQ') {
        if (!e.repeat) engine.triggerDash();
        return;
      }

      if (e.code === 'KeyR') {
        if (!e.repeat) engine.triggerFireball();
        return;
      }

      if (e.code === 'KeyF' || e.code === 'Enter') {
        if (!e.repeat) engine.triggerInteract();
        return;
      }

      engine.setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'KeyE') {
        engine.setShielding(false);
        return;
      }

      engine.setKey(e.code, false);
    };

    const onBlur = () => {
      engineRef.current?.clearKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const currentQuestText = (() => {
    const inv = snap.inventory;
    if (inv.portalOpen)
      return levelId < 4
        ? `Entra por la Puerta al Nivel ${levelId + 1} [F]`
        : 'Entra por la Puerta Dorada [F] junto al altar';
    if (inv.defeatedGuardian) return 'Recoge la Pieza del Corazón en el Altar';
    if (inv.hasBridgeKey) return `Abre el portón y derrota a ${levelMeta.bossName}`;
    if (inv.questTokens >= inv.requiredTokens)
      return 'Entrega los 3 objetos al guía del nivel';
    const remaining = inv.missionItems.filter((m) => !m.collected).map((m) => m.name);
    return remaining.length > 0
      ? `Busca: ${remaining.join(', ')}`
      : `Reúne ${inv.questTokenLabel} (${inv.questTokens}/${inv.requiredTokens})`;
  })();

  const activeDialogue =
    snap.dialogue && snap.dialogue[snap.dialogueIndex]
      ? snap.dialogue[snap.dialogueIndex]
      : null;

  const displayPieces = normalizeHeartPieces(
    snap.inventory.collectedHeartPiece ? [...collectedPieces, levelId] : collectedPieces
  );

  const dashReady = snap.dashCooldownRatio <= 0.01;
  const fireballReady = snap.fireballCooldownRatio <= 0.01;
  const nextLevelMeta = transitionTarget
    ? CAMPAIGN_LEVELS.find((l) => l.id === transitionTarget)
    : null;

  return (
    <div className="min-h-screen w-full bg-[#191412] flex flex-col items-center justify-center p-3 md:p-5 select-none">
      {/* Top Game HUD */}
      <header className="w-full max-w-5xl pixel-frame px-4 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <HeartProgress collectedPieces={displayPieces} size="sm" />
            <div>
              <p className="font-pixel text-sm font-bold text-[#ffe8cc] leading-tight">
                Nivel {levelId} · {levelMeta.title}
              </p>
              <p className="text-xs text-[#cbbba8] truncate max-w-[260px] sm:max-w-xs">
                {currentQuestText}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1 border-l border-[#4f3d36] pl-3"
            aria-label={`Salud: ${snap.hp} de ${snap.maxHp}`}
          >
            {Array.from({ length: snap.maxHp }).map((_, i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${
                  i < snap.hp
                    ? 'fill-[#e84a5f] text-[#ff99ac]'
                    : 'fill-[#2b211e] text-[#59463f]'
                }`}
              />
            ))}
            <span className="ml-1 font-pixel text-xs text-[#e6d8c8] tabular-nums">
              {snap.hp}/{snap.maxHp}
            </span>
          </div>
        </div>

        {/* Combat Abilities & Inventory */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-pixel">
          <span
            className={`flex items-center gap-1 ${
              snap.isShielding ? 'text-[#f5ce5b]' : 'text-[#b8a593]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {snap.isShielding ? 'Escudo Activo' : 'Escudo [E]'}
          </span>

          <span
            className={`flex items-center gap-1 tabular-nums ${
              dashReady ? 'text-[#84d98c]' : 'text-[#9e8c7e]'
            }`}
          >
            <Wind className="h-3.5 w-3.5" />
            {dashReady
              ? 'Dash [Q]'
              : `Dash ${Math.ceil(snap.dashCooldownRatio * 100)}%`}
          </span>

          <span
            className={`flex items-center gap-1 tabular-nums transition-colors ${
              snap.fireballJustReady
                ? 'text-[#fff3b0]'
                : fireballReady
                ? 'text-[#ff9f1c]'
                : 'text-[#9e8c7e]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {fireballReady
              ? 'Fuego [R] Listo'
              : `Fuego ${Math.ceil((1 - snap.fireballCooldownRatio) * 100)}%`}
          </span>

          <span className="text-[#ffd7e3] flex items-center gap-1.5 tabular-nums">
            {snap.inventory.missionItems.map((m) => (
              <span key={m.kind} title={`${m.name}${m.collected ? ' (Obtenido)' : ''}`}>
                <MissionItemIcon kind={m.kind} collected={m.collected} />
              </span>
            ))}
            <span>
              {snap.inventory.questTokens}/{snap.inventory.requiredTokens}
            </span>
          </span>

          <span
            className={`flex items-center gap-1 ${
              snap.inventory.hasBridgeKey ? 'text-[#f5ce5b]' : 'text-[#7c6a5d]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {snap.inventory.hasBridgeKey ? 'Llave' : 'Sin llave'}
          </span>

          <span className="text-[#e6d8c8] tabular-nums border-l border-[#4f3d36] pl-2.5">
            Pts: {snap.score}
          </span>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              title="Controles en pantalla"
              className="pixel-btn bg-[#332723] hover:bg-[#45352f] px-2.5 py-1 text-[#e6d8c8] cursor-pointer"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Activar audio' : 'Silenciar audio'}
              className="pixel-btn bg-[#332723] hover:bg-[#45352f] px-2.5 py-1 text-[#e6d8c8] cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#e85d75]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#f5ce5b]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              title="Pausa"
              className="pixel-btn bg-[#332723] hover:bg-[#45352f] px-2.5 py-1 text-[#e6d8c8] cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Playable 16:9 Pixel Canvas Container */}
      <div className="relative w-full max-w-5xl aspect-video pixel-frame overflow-hidden bg-[#1b1614]">
        <canvas
          ref={canvasRef}
          width={VIEWPORT_W}
          height={VIEWPORT_H}
          onMouseDown={(e) => {
            if (e.button === 0 && !paused) {
              engineRef.current?.triggerAttack();
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="h-full w-full block pixelated cursor-crosshair"
        />

        {/* Boss HP Bar */}
        {snap.bossHp &&
          (snap.bossHp.hp < snap.bossHp.maxHp || snap.bossHp.inRange) &&
          !snap.portalEntered && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-[#211816]/92 border-2 border-[#a83242] px-4 py-1.5 min-w-[260px]">
            <div className="flex items-center justify-between text-xs font-pixel text-[#ffd7e3] mb-1">
              <span>
                {snap.bossHp.name}
                {snap.bossHp.phase > 1 ? ` · Fase ${snap.bossHp.phase}` : ''}
              </span>
              <span className="tabular-nums">
                {snap.bossHp.hp}/{snap.bossHp.maxHp}
              </span>
            </div>
            <div className="h-2 w-full bg-[#382528]">
              <div
                className="h-full bg-[#e63946] transition-all duration-150"
                style={{
                  width: `${Math.round((snap.bossHp.hp / snap.bossHp.maxHp) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Nearby Interact Prompt (clickable!) */}
        {snap.nearbyHint &&
          !activeDialogue &&
          !paused &&
          !snap.portalEntered &&
          !snap.gameOver && (
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 bg-[#261e1b]/95 border-2 border-[#f5ce5b] px-4 py-1.5 text-xs font-pixel text-[#fff4e6] shadow-lg cursor-pointer hover:bg-[#382b26]"
            >
              {snap.nearbyHint}
            </button>
          )}

        {/* RPG Typewriter Dialogue Overlay */}
        {activeDialogue && !snap.portalEntered && !snap.gameOver && (
          <div
            onClick={() => engineRef.current?.advanceDialogue()}
            className="absolute inset-x-3 bottom-3 z-20 pixel-frame p-3.5 md:p-4 flex items-start gap-3.5 cursor-pointer"
          >
            <PixelPortrait portrait={activeDialogue.portrait} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-sm font-bold text-[#f5ce5b]">
                  {activeDialogue.speaker}
                </span>
                <span className="font-pixel text-[11px] text-[#cbbba8]">
                  {(snap.dialogueIndex ?? 0) + 1}/{snap.dialogue?.length ?? 1}
                </span>
              </div>
              <p className="mt-1 text-sm md:text-base text-[#f5efe6] leading-snug">
                {activeDialogue.text}
              </p>
              <p className="mt-2 text-right font-pixel text-xs text-[#f7b2c4]">
                Pulsa [F], [Enter] o haz clic para continuar
              </p>
            </div>
          </div>
        )}

        {/* Permanent Corner Sugi Mascot Guide (non-intrusive; click for mission reminder) */}
        {!activeDialogue &&
          !paused &&
          !snap.portalEntered &&
          !snap.gameOver &&
          !finalComplete &&
          transitionTarget === null && (
            <div className="absolute bottom-3 right-3 z-10">
              <SugiMascot
                variant="corner"
                label="Sugi"
                sublabel={`Misión ${snap.inventory.questTokens}/3`}
                tip={`${levelMeta.missionSummary} ${
                  snap.inventory.questTokens >= 3 && !snap.inventory.hasBridgeKey
                    ? '¡Ya los tienes todos! Llévalos al guía del nivel.'
                    : ''
                }`}
              />
            </div>
          )}

        {/* Level Transition / Loading Screen */}
        {transitionTarget !== null && nextLevelMeta && (
          <div className="absolute inset-0 z-40 bg-[#120d0c] flex flex-col items-center justify-center p-6 text-center">
            <HeartProgress collectedPieces={displayPieces} size="lg" />
            <p className="mt-4 font-pixel text-xs tracking-widest text-[#56f0d6]">
              Cruzando el Portal · Cargando Nivel {nextLevelMeta.id}
            </p>
            <h2 className="mt-1 font-pixel text-3xl font-bold text-[#fff5e6]">
              {nextLevelMeta.title}
            </h2>
            <p className="mt-2 text-sm text-[#cbbba8] max-w-md">
              {nextLevelMeta.description}
            </p>
            <div className="mt-5 h-2 w-56 bg-[#2c221e] border border-[#6e5548] overflow-hidden">
              <div className="h-full w-full bg-[#56f0d6] animate-pulse" />
            </div>
          </div>
        )}

        {/* Secret Locked Modal when Level 4 is completed without all 4 distinct heart pieces */}
        {secretLockedPieces !== null && !finalComplete && (
          <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-4">
            <div className="pixel-frame w-full max-w-lg p-6 text-center">
              <div className="flex justify-center mb-3">
                <HeartProgress collectedPieces={secretLockedPieces} size="lg" />
              </div>
              <div className="inline-flex items-center gap-2 border border-[#f5ce5b] bg-[#2a1f1c] px-3 py-1 font-pixel text-xs text-[#f5ce5b]">
                <Lock className="h-3.5 w-3.5" />
                Secreto Final Bloqueado ({secretLockedPieces.length}/4 piezas)
              </div>
              <h2 className="mt-3 font-pixel text-2xl font-bold text-[#ffe8cc]">
                Aún Faltan Piezas del Corazón
              </h2>
              <p className="mt-2 text-sm text-[#e6d8c8] leading-relaxed">
                Para despertar la sorpresa final de Sugi y completar el corazón, Berry debe reunir las 4 piezas distintas de la aventura.
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {REQUIRED_HEART_PIECES.filter((id) => !secretLockedPieces.includes(id)).map(
                  (missingId) => {
                    const missingMeta = CAMPAIGN_LEVELS.find((l) => l.id === missingId);
                    const canPlay = isLevelUnlocked(missingId, secretLockedPieces);
                    return (
                      <button
                        key={missingId}
                        type="button"
                        disabled={!canPlay}
                        onClick={() => canPlay && onSelectLevel(missingId)}
                        className={`pixel-btn px-4 py-2 text-xs text-white flex items-center gap-1.5 ${
                          canPlay
                            ? 'bg-[#c93c4d] hover:bg-[#dc4c5e] cursor-pointer'
                            : 'bg-[#2c221e] text-[#9e8c7e] cursor-not-allowed opacity-75'
                        }`}
                      >
                        {canPlay ? (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {canPlay
                          ? `Ir al Nivel ${missingId}: ${missingMeta?.title}`
                          : `Nivel ${missingId} Bloqueado`}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#4a3a33] flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenChapterMap}
                  className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] px-4 py-2 text-xs text-[#f5efe6] flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-[#f5ce5b]" />
                  Mapa de 4 Niveles
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="pixel-btn bg-[#2c221e] hover:bg-[#3a2d28] px-4 py-2 text-xs text-[#cbbba8] flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5" />
                  Inicio
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Final Romantic Sequence (Strictly unlocked only with all 4 distinct heart fragments 1, 2, 3, 4) */}
        {finalComplete && hasAllHeartPieces(displayPieces) && (
          <div className="fixed inset-0 z-40 bg-[#120d16]">
            <RomanticFinale
              score={snap.score}
              muted={muted}
              onProposalAccepted={onProposalAccepted}
              onOpenChapterMap={onOpenChapterMap}
              onReturnTitle={onReturnTitle}
            />
          </div>
        )}

        {/* Pause Modal */}
        {paused && !snap.portalEntered && !snap.gameOver && (
          <div className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-4">
            <div className="pixel-frame w-full max-w-sm p-6 text-center">
              <h2 className="font-pixel text-2xl font-bold text-[#ffe8cc]">
                Juego en Pausa
              </h2>
              <p className="mt-1 text-xs text-[#cbbba8]">
                Nivel {levelId} · {levelMeta.title}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] py-2 text-sm text-white flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Continuar
                </button>
                <button
                  type="button"
                  onClick={() => setRunId((r) => r + 1)}
                  className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] py-2 text-sm text-[#f5efe6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reiniciar Nivel {levelId}
                </button>
                <button
                  type="button"
                  onClick={onOpenChapterMap}
                  className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] py-2 text-sm text-[#f5efe6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-[#f5ce5b]" />
                  Mapa de 4 Niveles
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="pixel-btn bg-[#2c221e] hover:bg-[#3a2d28] py-2 text-sm text-[#cbbba8] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Home className="h-4 w-4" />
                  Volver al Inicio
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {snap.gameOver && (
          <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
            <div className="pixel-frame w-full max-w-md p-6 text-center">
              <h2 className="font-pixel text-3xl font-bold text-[#ff859d]">
                Berry Ha Caído
              </h2>
              <p className="mt-2 text-sm text-[#dccbb8]">
                Las sombras fueron implacables esta vez. Recuerda bloquear con [E], esquivar con [Q] y lanzar bolas de fuego con [R].
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRunId((r) => r + 1)}
                  className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-5 py-2.5 text-sm text-white flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reintentar Nivel {levelId}
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="pixel-btn bg-[#3d2f29] hover:bg-[#4e3c35] px-4 py-2.5 text-sm text-[#f5efe6] flex items-center gap-2 cursor-pointer"
                >
                  <Home className="h-4 w-4" />
                  Inicio
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exact Controls Footer */}
      <div className="w-full max-w-5xl mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#b8a593]">
        <div className="flex flex-wrap items-center gap-4 font-pixel">
          <span>Mover: WASD / Flechas</span>
          <span>Espada: Clic izq.</span>
          <span>Escudo: E</span>
          <span>Dash: Q</span>
          <span>Bola de fuego: R</span>
          <span>Hablar / Puerta: F</span>
        </div>

        <button
          type="button"
          onClick={onOpenChapterMap}
          className="font-pixel text-[#f5ce5b] hover:underline cursor-pointer"
        >
          Capítulos ({displayPieces.length}/4 piezas)
        </button>
      </div>

      {showTouchPad && (
        <div className="w-full max-w-5xl mt-3 pixel-frame p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-3 gap-1.5 w-36">
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualDirection(0, -1)}
              onPointerUp={() => engineRef.current?.setVirtualDirection(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualDirection(0, 0)}
              className="pixel-btn bg-[#3d2f29] p-2.5 flex justify-center active:bg-[#5c463d]"
              aria-label="Arriba"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualDirection(-1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualDirection(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualDirection(0, 0)}
              className="pixel-btn bg-[#3d2f29] p-2.5 flex justify-center active:bg-[#5c463d]"
              aria-label="Izquierda"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualDirection(0, 1)}
              onPointerUp={() => engineRef.current?.setVirtualDirection(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualDirection(0, 0)}
              className="pixel-btn bg-[#3d2f29] p-2.5 flex justify-center active:bg-[#5c463d]"
              aria-label="Abajo"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualDirection(1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualDirection(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualDirection(0, 0)}
              className="pixel-btn bg-[#3d2f29] p-2.5 flex justify-center active:bg-[#5c463d]"
              aria-label="Derecha"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="pixel-btn bg-[#3d6b52] hover:bg-[#498062] px-3 py-2.5 text-xs text-white cursor-pointer"
            >
              Usar / Puerta [F]
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setShielding(true)}
              onPointerUp={() => engineRef.current?.setShielding(false)}
              onPointerLeave={() => engineRef.current?.setShielding(false)}
              className="pixel-btn bg-[#b8862d] hover:bg-[#cf9b3a] px-3 py-2.5 text-xs text-white flex items-center gap-1 cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              Escudo [E]
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerDash()}
              className="pixel-btn bg-[#3c5a80] hover:bg-[#4b6f9c] px-3 py-2.5 text-xs text-white flex items-center gap-1 cursor-pointer"
            >
              <Wind className="h-4 w-4" />
              Dash [Q]
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerFireball()}
              className="pixel-btn bg-[#d96b1f] hover:bg-[#eb7a2a] px-3 py-2.5 text-xs text-white flex items-center gap-1 cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              Fuego [R]
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerAttack()}
              className="pixel-btn bg-[#c93c4d] hover:bg-[#dc4c5e] px-4 py-2.5 text-xs text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Sword className="h-4 w-4" />
              Atacar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
